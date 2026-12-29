import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/auth/session";
import { getDb } from "@/lib/db/sqlite";
import { getPlanDisplayName, PAID_PLANS, type CanonicalPaidPlanCode } from "@/lib/subscription/plans";
import { buildPromptPayPayload, getTrueMoneyConfig } from "@/lib/subscription/service";

export const dynamic = "force-dynamic";

const createOrderSchema = z.object({
  planCode: z.enum(["premium_rewards", "exam_prep", "ai_conversation"]),
  actionKind: z.enum(["subscribe", "renew", "upgrade"]).optional().default("subscribe"),
  paymentMethod: z.enum(["truemoney", "promptpay"]).optional().default("promptpay"),
});

function isSafeSlipUrl(val: string | null | undefined): boolean {
  if (val === undefined || val === null || val === "") return true;
  if (/^data:image\/(png|jpeg|jpg|webp);base64,[a-zA-Z0-9+/=]+$/i.test(val) && val.length <= 500000) {
    return true;
  }
  return false;
}

const submitProofSchema = z.object({
  orderId: z.string().min(1),
  proofNote: z.string().trim().min(3, "กรุณากรอกเลขที่อ้างอิงหรือเวลาที่โอนเงิน").max(300),
  slipUrl: z
    .string()
    .max(520000)
    .nullable()
    .optional()
    .refine((v) => isSafeSlipUrl(v), {
      message: "รองรับไฟล์สลิป JPG, JPEG, PNG หรือ WEBP เท่านั้น",
    }),
});

/**
 * Creates a real PromptPay / Bank Transfer payment order in SQLite.
 * STRICT RULE: Never unlocks the subscription here — requires Admin payment verification
 * (or Stripe paid webhook) before activating entitlements.
 */
export async function POST(req: Request) {
  try {
    const user = await requireUser();
    const body = await req.json();
    const parsed = createOrderSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "แพ็กเกจสมาชิกที่เลือกไม่ถูกต้อง" }, { status: 400 });
    }

    const plan = PAID_PLANS[parsed.data.planCode as CanonicalPaidPlanCode];
    const paymentMethod = parsed.data.paymentMethod;
    const orderId = crypto.randomUUID();
    const prefix = paymentMethod === "truemoney" ? "TM" : "LG";
    const referenceCode = `${prefix}-${Date.now().toString(36).toUpperCase()}-${crypto
      .randomBytes(2)
      .toString("hex")
      .toUpperCase()}`;

    const db = getDb();
    db.prepare(
      `INSERT INTO payment_orders (
         id, user_id, plan_code, action_kind, payment_method, amount_thb, currency, status, reference_code
       ) VALUES (?, ?, ?, ?, ?, ?, 'THB', 'pending_payment', ?)`
    ).run(orderId, user.id, plan.code, parsed.data.actionKind, paymentMethod, plan.priceThb, referenceCode);

    const trueMoney = getTrueMoneyConfig();
    const promptPayId = process.env.LINGORA_PROMPTPAY_ID || "";
    const promptPayPayload =
      paymentMethod === "promptpay" && promptPayId
        ? buildPromptPayPayload(promptPayId, plan.priceThb)
        : null;

    const order = db
      .prepare(`SELECT * FROM payment_orders WHERE id = ?`)
      .get(orderId);

    return NextResponse.json(
      {
        ok: true,
        order,
        trueMoney,
        promptPayConfigured: Boolean(promptPayId && promptPayPayload),
        promptPayAccountName:
          process.env.LINGORA_PROMPTPAY_ACCOUNT_NAME || "LINGORA CEFR STUDIO",
        promptPayIdMasked: promptPayId
          ? promptPayId.replace(/.(?=.{4})/g, "•")
          : null,
        promptPayPayload,
      },
      { status: 201, headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "กรุณาเข้าสู่ระบบก่อนทำรายการ" }, { status: 401 });
    }
    return NextResponse.json({ error: "สร้างคำสั่งซื้อไม่สำเร็จ" }, { status: 500 });
  }
}

/**
 * Submits payment transfer reference / slip for verification.
 * Moves order from `pending_payment` -> `pending_verification` (still NOT unlocked until verified).
 */
export async function PATCH(req: Request) {
  try {
    const user = await requireUser();
    const body = await req.json();
    const parsed = submitProofSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "ข้อมูลหลักฐานการชำระเงินไม่ถูกต้อง" },
        { status: 400 }
      );
    }

    const db = getDb();
    const order = db
      .prepare(`SELECT * FROM payment_orders WHERE id = ? AND user_id = ?`)
      .get(parsed.data.orderId, user.id) as
      | {
          id: string;
          status: string;
          reference_code: string;
          payment_method: string;
          plan_code: string;
          amount_thb: number;
        }
      | undefined;

    if (!order) {
      return NextResponse.json({ error: "ไม่พบคำสั่งซื้อนี้ในบัญชีของคุณ" }, { status: 404 });
    }
    if (order.status === "paid") {
      return NextResponse.json({ error: "คำสั่งซื้อนี้ได้รับการยืนยันและเปิดใช้งานแล้ว" }, { status: 400 });
    }

    db.prepare(
      `UPDATE payment_orders
       SET status = 'pending_verification',
           payment_proof_note = ?,
           payment_slip_url = COALESCE(?, payment_slip_url),
           updated_at = datetime('now')
       WHERE id = ?`
    ).run(parsed.data.proofNote, parsed.data.slipUrl ?? null, order.id);

    // Notify all active admins immediately so they can verify the transfer & unlock Premium
    const methodLabel =
      order.payment_method === "truemoney" ? "TrueMoney Wallet" : "PromptPay / โอนเงิน";
    const planLabel = getPlanDisplayName(order.plan_code).th;
    const admins = db
      .prepare(`SELECT id FROM profiles WHERE role = 'admin' AND is_suspended = 0`)
      .all() as Array<{ id: string }>;

    const insertNotif = db.prepare(
      `INSERT INTO notifications (id, user_id, kind, title, body)
       VALUES (?, ?, ?, ?, ?)`
    );
    for (const adm of admins) {
      insertNotif.run(
        crypto.randomUUID(),
        adm.id,
        "admin_payment",
        `มีรายการชำระเงินใหม่รอตรวจ (${methodLabel})`,
        `${user.full_name} (${user.email}) แจ้งชำระ ${planLabel} ฿${order.amount_thb} · Ref ${order.reference_code} · หลักฐาน: ${parsed.data.proofNote}`
      );
    }

    insertNotif.run(
      crypto.randomUUID(),
      user.id,
      "subscription",
      `ส่งหลักฐาน ${order.reference_code} เรียบร้อยแล้ว`,
      `ระบบได้รับหลักฐานชำระเงิน ${planLabel} (฿${order.amount_thb}) ผ่าน ${methodLabel} แล้ว กรุณารอแอดมินตรวจสอบเพื่อปลดล็อกพรีเมี่ยม`
    );

    const updated = db.prepare(`SELECT * FROM payment_orders WHERE id = ?`).get(order.id);
    return NextResponse.json(
      {
        ok: true,
        order: updated,
        message: "ส่งหลักฐานการชำระเงินเรียบร้อยแล้ว แอดมินได้รับการแจ้งเตือนและจะปลดล็อกพรีเมี่ยมทันทีหลังตรวจสอบยอดเงินครับ",
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }
    return NextResponse.json({ error: "Failed to submit payment proof." }, { status: 500 });
  }
}
