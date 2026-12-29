"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  Bot,
  Calendar,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Copy,
  CreditCard,
  Crown,
  Loader2,
  QrCode,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Upload,
  Wallet,
  XCircle,
} from "lucide-react";
import { AppShell } from "@/components/ui/AppShell";
import { LingoraLogo } from "@/components/ui/Logo";
import { LanguageSwitcher } from "@/components/ui/LanguageSwitcher";
import { BorderBeam } from "@/components/ui/magic";
import { Badge } from "@/components/ui/badge";
import {
  getPlanDisplayName,
  PLAN_LIST,
  type CanonicalPaidPlanCode,
  type SubscriptionEntitlements,
} from "@/lib/subscription/plans";
import type { SubscriptionRecord, UserProfile } from "@/types/lingora";

interface GrantRecord {
  id: string;
  plan_code: string;
  status: string;
  started_at: string;
  expires_at: string;
  auto_renew: number;
  amount_thb: number;
}

interface OrderRecord {
  id: string;
  plan_code: string;
  action_kind: string;
  payment_method: string;
  amount_thb: number;
  status: string;
  reference_code: string;
  payment_proof_note: string | null;
  verified_at: string | null;
  period_start: string | null;
  period_end: string | null;
  created_at: string;
}

const COMPARISON_ROWS: Array<{
  labelTh: string;
  free: string;
  premium: string;
  exam: string;
  ai: string;
}> = [
  {
    labelTh: "บทเรียน CEFR, World Map, Listening Studio, Grammar Library",
    free: "✓",
    premium: "✓",
    exam: "✓",
    ai: "✓",
  },
  {
    labelTh: "กรอบโปรไฟล์พิเศษ (4 สไตล์)",
    free: "—",
    premium: "✓",
    exam: "—",
    ai: "✓",
  },
  {
    labelTh: "ป้ายสมาชิก VIP & เหรียญตกแต่งโปรไฟล์",
    free: "—",
    premium: "✓",
    exam: "—",
    ai: "✓",
  },
  {
    labelTh: "ธีมและสีโปรไฟล์พิเศษ",
    free: "—",
    premium: "✓",
    exam: "—",
    ai: "✓",
  },
  {
    labelTh: "ห้องจำลองข้อสอบ 8 ภาษา + ระบบจับเวลา",
    free: "—",
    premium: "—",
    exam: "✓",
    ai: "✓",
  },
  {
    labelTh: "เฉลยละเอียด วิเคราะห์จุดอ่อน & ประวัติผลสอบ",
    free: "—",
    premium: "—",
    exam: "✓",
    ai: "✓",
  },
  {
    labelTh: "สนทนากับ AI 8 ภาษา & สถานการณ์จำลอง 6 แบบ",
    free: "—",
    premium: "—",
    exam: "—",
    ai: "✓ (200 ครั้ง/ด.)",
  },
  {
    labelTh: "วิเคราะห์ข้อผิดพลาดและแนะนำประโยคระหว่างคุย",
    free: "—",
    premium: "—",
    exam: "—",
    ai: "✓",
  },
];

function formatThDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("th-TH", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

async function compressSlipFile(file: File): Promise<string> {
  if (!/^image\/(jpeg|jpg|png|webp)$/i.test(file.type) && !/\.(jpe?g|png|webp)$/i.test(file.name)) {
    throw new Error("รองรับเฉพาะสลิป JPG, JPEG, PNG หรือ WEBP");
  }
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result || ""));
    r.onerror = () => reject(new Error("อ่านไฟล์ไม่สำเร็จ"));
    r.readAsDataURL(file);
  });
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error("ไม่สามารถเปิดไฟล์สลิปได้"));
    el.src = dataUrl;
  });
  const maxDim = 720;
  const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(img.width * scale));
  canvas.height = Math.max(1, Math.round(img.height * scale));
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("เบราว์เซอร์ไม่รองรับการประมวลผลรูป");
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", 0.78);
}

export default function PricingPage() {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [subscription, setSubscription] = useState<SubscriptionRecord | null>(null);
  const [entitlements, setEntitlements] = useState<SubscriptionEntitlements | null>(null);
  const [activeGrants, setActiveGrants] = useState<GrantRecord[]>([]);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [aiQuota, setAiQuota] = useState({ used: 0, limit: 0, remaining: 0 });
  const [stripeConfigured, setStripeConfigured] = useState(false);
  const [trueMoneyInfo, setTrueMoneyInfo] = useState({
    configured: true,
    phone: "0655318935",
    formattedPhone: "065-531-8935",
    accountName: "LINGORA CEFR STUDIO",
  });
  const [promptPayConfigured, setPromptPayConfigured] = useState(false);
  const [promptPayAccountName, setPromptPayAccountName] = useState("LINGORA CEFR STUDIO");

  const [checkoutError, setCheckoutError] = useState("");
  const [checkoutNotice, setCheckoutNotice] = useState("");
  const [processing, setProcessing] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  // Payment Drawer Modal for PromptPay / Bank Transfer + Slip verification
  const [activeOrderModal, setActiveOrderModal] = useState<{
    order: OrderRecord;
    promptPayPayload: string | null;
    promptPayIdMasked: string | null;
  } | null>(null);
  const [proofNote, setProofNote] = useState("");
  const [slipDataUrl, setSlipDataUrl] = useState<string | null>(null);
  const [submittingProof, setSubmittingProof] = useState(false);
  const [copiedRef, setCopiedRef] = useState(false);
  const [copiedWallet, setCopiedWallet] = useState(false);

  const loadBilling = useCallback(async () => {
    const [meRes, billRes] = await Promise.all([
      fetch("/api/auth/me", { cache: "no-store" }),
      fetch("/api/billing", { cache: "no-store" }),
    ]);
    const meJson = await meRes.json().catch(() => ({}));
    if (meJson.user) {
      setUser(meJson.user);
    }
    if (billRes.ok) {
      const b = await billRes.json();
      setSubscription(b.subscription || null);
      setEntitlements(b.entitlements || null);
      setActiveGrants(Array.isArray(b.activeGrants) ? b.activeGrants : []);
      setOrders(Array.isArray(b.orders) ? b.orders : []);
      if (b.aiQuota) setAiQuota(b.aiQuota);
      setStripeConfigured(Boolean(b.stripeConfigured));
      if (b.trueMoneyWalletPhone) {
        setTrueMoneyInfo({
          configured: Boolean(b.trueMoneyConfigured ?? true),
          phone: String(b.trueMoneyWalletPhone),
          formattedPhone: String(b.trueMoneyWalletFormatted || b.trueMoneyWalletPhone),
          accountName: String(b.trueMoneyAccountName || "LINGORA CEFR STUDIO"),
        });
      }
      setPromptPayConfigured(Boolean(b.promptPayConfigured));
      if (b.promptPayAccountName) setPromptPayAccountName(b.promptPayAccountName);
    }
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const checkoutStatus = params.get("checkout");
    const sessionId = params.get("session_id");

    loadBilling()
      .then(async () => {
        if (checkoutStatus === "success" && sessionId) {
          const verRes = await fetch(
            `/api/billing/verify?session_id=${encodeURIComponent(sessionId)}`,
            { cache: "no-store" }
          );
          const verJson = await verRes.json().catch(() => ({}));
          if (verRes.ok && verJson.paid) {
            setCheckoutNotice("ยืนยันการชำระเงินสำเร็จ! ปลดล็อกสิทธิ์สมาชิกเรียบร้อยแล้ว");
            await loadBilling();
          } else {
            setCheckoutError(
              verJson.error || "ยังไม่พบการชำระเงินที่เสร็จสมบูรณ์ ระบบจึงยังไม่ปลดล็อกสิทธิ์"
            );
          }
        } else if (checkoutStatus === "canceled") {
          setCheckoutError("ยกเลิกขั้นตอนการชำระเงินแล้ว ยังไม่มีการเรียกเก็บเงิน");
        }
      })
      .finally(() => setLoading(false));
  }, [loadBilling]);

  async function startStripeCheckout(
    planCode: CanonicalPaidPlanCode,
    actionKind: "subscribe" | "renew" | "upgrade" = "subscribe"
  ) {
    setCheckoutError("");
    setCheckoutNotice("");
    setProcessing(`stripe-${planCode}`);
    try {
      const res = await fetch("/api/billing", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ planCode, actionKind }),
      });
      const data = await res.json();
      if (!res.ok) {
        setCheckoutError(data.error || "ไม่สามารถเริ่มชำระเงินผ่าน Stripe ได้");
        return;
      }
      if (data.checkoutUrl) {
        window.location.href = data.checkoutUrl;
      }
    } finally {
      setProcessing(null);
    }
  }

  async function startManualPaymentOrder(
    planCode: CanonicalPaidPlanCode,
    paymentMethod: "truemoney" | "promptpay",
    actionKind: "subscribe" | "renew" | "upgrade" = "subscribe"
  ) {
    setCheckoutError("");
    setCheckoutNotice("");
    setProcessing(`${paymentMethod}-${planCode}`);
    try {
      const res = await fetch("/api/billing/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ planCode, actionKind, paymentMethod }),
      });
      const data = await res.json();
      if (!res.ok || !data.order) {
        setCheckoutError(data.error || "สร้างคำสั่งซื้อไม่สำเร็จ");
        return;
      }
      if (data.trueMoney?.phone) {
        setTrueMoneyInfo({
          configured: true,
          phone: String(data.trueMoney.phone),
          formattedPhone: String(data.trueMoney.formattedPhone || data.trueMoney.phone),
          accountName: String(data.trueMoney.accountName || "LINGORA CEFR STUDIO"),
        });
      }
      setProofNote("");
      setSlipDataUrl(null);
      setActiveOrderModal({
        order: data.order,
        promptPayPayload: data.promptPayPayload || null,
        promptPayIdMasked: data.promptPayIdMasked || null,
      });
      await loadBilling();
    } finally {
      setProcessing(null);
    }
  }

  async function handleSubmitPaymentProof(e: React.FormEvent) {
    e.preventDefault();
    if (!activeOrderModal) return;
    setSubmittingProof(true);
    setCheckoutError("");
    try {
      const res = await fetch("/api/billing/orders", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderId: activeOrderModal.order.id,
          proofNote,
          slipUrl: slipDataUrl,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setCheckoutError(data.error || "ส่งหลักฐานการชำระเงินไม่สำเร็จ");
        return;
      }
      setActiveOrderModal(null);
      setCheckoutNotice(
        data.message ||
          "ส่งหลักฐานการโอนเงินแล้ว! ระบบจะปลดล็อกแพ็กเกจทันทีหลังจากตรวจสอบยอดชำระสำเร็จ"
      );
      await loadBilling();
    } finally {
      setSubmittingProof(false);
    }
  }

  async function handleCancelOrResume(
    action: "cancel_renewal" | "cancel_immediate" | "resume",
    grantId?: string
  ) {
    setCheckoutError("");
    setCheckoutNotice("");
    setProcessing(`${action}-${grantId || "primary"}`);
    try {
      const res = await fetch("/api/billing/cancel", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, grantId }),
      });
      const data = await res.json();
      if (!res.ok) {
        setCheckoutError(data.error || "อัปเดตสถานะสมาชิกไม่สำเร็จ");
        return;
      }
      setCheckoutNotice(
        action === "resume"
          ? "เปิดต่ออายุสมาชิกอัตโนมัติเรียบร้อยแล้ว"
          : action === "cancel_immediate"
          ? "ยกเลิกแพ็กเกจและปรับสิทธิ์กลับตามแพ็กเกจที่เหลืออยู่เรียบร้อยแล้ว"
          : "ยกเลิกการต่ออายุอัตโนมัติแล้ว คุณยังใช้สิทธิ์ต่อได้จนถึงวันหมดอายุ"
      );
      await loadBilling();
    } finally {
      setProcessing(null);
    }
  }

  const effectivePlanCode = entitlements?.effectivePlanCode || "free";

  const content = (
    <div className="max-w-6xl mx-auto space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-2">
          <span className="font-mono text-xs font-semibold uppercase tracking-wider text-brand-primary">
            LINGORA MEMBERSHIP · 3 PREMIUM TIERS
          </span>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-brand-text">
            แพ็กเกจสมาชิก LINGORA CEFR STUDIO
          </h1>
          <p className="text-sm text-brand-muted max-w-2xl">
            เลือกอัปเกรดตามเป้าหมายของคุณ ตั้งแต่กรอบและธีมโปรไฟล์สุดพิเศษ ห้องจำลองข้อสอบ 8 ภาษา จนถึงคู่ฝึกสนทนา AI พร้อมตรวจสิทธิ์จากเซิร์ฟเวอร์จริงทุกครั้ง
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link href="/exam-prep" className="lingora-btn-secondary py-2 px-3.5 text-xs">
            <ClipboardCheck className="h-3.5 w-3.5 text-brand-primary" />
            <span>ห้องจำลองข้อสอบ</span>
          </Link>
          <Link href="/ai-conversation" className="lingora-btn-secondary py-2 px-3.5 text-xs">
            <Bot className="h-3.5 w-3.5 text-brand-secondary" />
            <span>สนทนากับ AI</span>
          </Link>
        </div>
      </div>

      {/* Notices */}
      {checkoutNotice && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-emerald-300 bg-emerald-50 p-4 text-xs sm:text-sm font-semibold text-emerald-800">
          <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
          <span>{checkoutNotice}</span>
        </div>
      )}

      {checkoutError && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-xs sm:text-sm font-semibold text-amber-900">
          <AlertCircle className="h-5 w-5 shrink-0 text-amber-600" />
          <span>{checkoutError}</span>
        </div>
      )}

      {/* Current Membership Summary & Start/Expiry Controls */}
      {user && subscription && (
        <div className="lingora-card p-5 sm:p-6 space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-brand-primarySoft text-brand-primary">
                <Crown className="h-5 w-5" />
              </div>
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-base font-bold text-brand-text">
                    แพ็กเกจปัจจุบัน: {getPlanDisplayName(effectivePlanCode).th}
                  </span>
                  <Badge
                    variant={
                      subscription.status === "active"
                        ? "mint"
                        : subscription.status === "canceled_pending"
                        ? "amber"
                        : "neutral"
                    }
                    className="text-[10px] uppercase"
                  >
                    {subscription.status === "canceled_pending"
                      ? "รอหมดอายุ (ยกเลิกต่ออายุแล้ว)"
                      : subscription.status}
                  </Badge>
                </div>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-brand-muted">
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5" />
                    เริ่มต้น: {formatThDate(subscription.started_at)}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5" />
                    วันหมดอายุ: {formatThDate(subscription.current_period_end)}
                  </span>
                  {entitlements?.hasAiConversation && (
                    <span className="font-mono font-semibold text-brand-secondary">
                      โควตา AI: เหลือ {aiQuota.remaining}/{aiQuota.limit} ข้อความ
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Renewal & Cancellation Actions */}
            {effectivePlanCode !== "free" && (
              <div className="flex flex-wrap items-center gap-2">
                {effectivePlanCode === "premium_rewards" ||
                effectivePlanCode === "exam_prep" ||
                effectivePlanCode === "ai_conversation" ? (
                  <button
                    type="button"
                    disabled={processing !== null}
                    onClick={() =>
                      startManualPaymentOrder(
                        effectivePlanCode as CanonicalPaidPlanCode,
                        "truemoney",
                        "renew"
                      )
                    }
                    className="inline-flex items-center gap-1.5 rounded-xl bg-brand-primary px-3.5 py-2 text-xs font-bold text-white hover:bg-brand-primary/90"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    <span>ต่ออายุ +30 วัน (TrueMoney)</span>
                  </button>
                ) : null}

                {subscription.status === "canceled_pending" ? (
                  <button
                    type="button"
                    disabled={processing !== null}
                    onClick={() => handleCancelOrResume("resume")}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 px-3.5 py-2 text-xs font-bold text-emerald-700 hover:bg-emerald-100"
                  >
                    <Check className="h-3.5 w-3.5" />
                    <span>เปิดต่ออายุอัตโนมัติอีกครั้ง</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={processing !== null}
                    onClick={() => handleCancelOrResume("cancel_renewal")}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-brand-border bg-white px-3.5 py-2 text-xs font-bold text-brand-text hover:bg-brand-bg"
                  >
                    <span>ยกเลิกต่ออายุ</span>
                  </button>
                )}

                <button
                  type="button"
                  disabled={processing !== null}
                  onClick={() => handleCancelOrResume("cancel_immediate")}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-bold text-rose-700 hover:bg-rose-100"
                >
                  <XCircle className="h-3.5 w-3.5" />
                  <span>ยกเลิกสิทธิ์ทันที</span>
                </button>
              </div>
            )}
          </div>

          {/* Stacked / Active Grants List */}
          {activeGrants.length > 0 && (
            <div className="border-t border-brand-border pt-3 space-y-2">
              <div className="text-[11px] font-bold uppercase tracking-wider text-brand-muted">
                รายการสิทธิ์แพ็กเกจที่ถือครอง ({activeGrants.length} รายการ — หากระดับสูงหมดอายุ ระบบจะปรับสิทธิ์กลับตามแพ็กเกจที่เหลืออัตโนมัติ)
              </div>
              <div className="flex flex-wrap gap-2">
                {activeGrants.map((g) => (
                  <div
                    key={g.id}
                    className="inline-flex items-center gap-2 rounded-xl border border-brand-border bg-brand-bg/60 px-3 py-1.5 text-xs"
                  >
                    <span className="font-bold text-brand-text">
                      {getPlanDisplayName(g.plan_code).th}
                    </span>
                    <span className="text-brand-muted">
                      หมดอายุ {formatThDate(g.expires_at)}
                    </span>
                    <span className="rounded bg-white px-1.5 py-0.5 font-mono text-[10px] text-brand-primary border border-brand-border">
                      {g.status === "canceled_pending" ? "ไม่ต่ออายุ" : "ใช้งานอยู่"}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TrueMoney Wallet Direct Payment Banner */}
      <div className="rounded-3xl border border-orange-200 bg-gradient-to-r from-[#FFF7ED] via-[#FFFBEB] to-white p-5 sm:p-6 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#FF6D00] to-[#F59E0B] text-white shadow-sm">
            <Wallet className="h-6 w-6" />
          </div>
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-orange-500 px-2.5 py-0.5 text-[10px] font-extrabold text-white">
                ช่องทางหลัก · ชำระได้จริง
              </span>
              <span className="text-sm font-extrabold text-brand-text">
                รองรับชำระเงินผ่าน TrueMoney Wallet โดยตรง
              </span>
            </div>
            <p className="text-xs text-brand-muted">
              เลือกแพ็กเกจด้านล่าง แล้วโอนเข้าเบอร์ TrueMoney Wallet{" "}
              <strong className="font-mono text-orange-700">{trueMoneyInfo.formattedPhone}</strong> ({trueMoneyInfo.accountName})
              พร้อมแนบสลิป ระบบจะแจ้งเตือนแอดมินเพื่อตรวจสอบและปลดล็อกพรีเมี่ยมให้คุณทันที
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            navigator.clipboard
              .writeText(trueMoneyInfo.phone)
              .then(() => {
                setCopiedWallet(true);
                setTimeout(() => setCopiedWallet(false), 1800);
              })
              .catch(() => {});
          }}
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-orange-300 bg-white px-4 py-2 text-xs font-bold text-orange-700 hover:bg-orange-50 transition"
        >
          <Copy className="h-3.5 w-3.5" />
          <span>
            {copiedWallet
              ? "คัดลอกเบอร์ 0655318935 แล้ว!"
              : `คัดลอกเบอร์ ${trueMoneyInfo.formattedPhone}`}
          </span>
        </button>
      </div>

      {/* 4 Cards: Free + 3 Paid Tiers */}
      <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-5">
        {/* Free Tier */}
        <div className="lingora-card p-6 flex flex-col justify-between bg-white">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-brand-muted">Free พื้นฐาน</span>
              {effectivePlanCode === "free" && user && (
                <Badge variant="neutral" className="text-[10px]">
                  กำลังใช้งาน
                </Badge>
              )}
            </div>
            <div className="flex items-baseline gap-1">
              <span className="font-mono text-3xl font-black text-brand-text">฿0</span>
              <span className="text-xs text-brand-muted">/ เดือน</span>
            </div>
            <p className="text-xs text-brand-muted">
              เรียนพื้นฐานครบ 8 ภาษา พร้อมแผนที่โลก Listening Studio และ Grammar Library
            </p>
            <ul className="space-y-2 text-xs text-brand-text pt-2">
              <li className="flex items-start gap-2">
                <Check className="h-4 w-4 shrink-0 text-emerald-500 mt-0.5" />
                <span>บทเรียน CEFR และ Adventure 8 ภาษา</span>
              </li>
              <li className="flex items-start gap-2">
                <Check className="h-4 w-4 shrink-0 text-emerald-500 mt-0.5" />
                <span>คลังคำศัพท์ 15,500+ คำ และห้องสมุดไวยากรณ์</span>
              </li>
              <li className="flex items-start gap-2">
                <Check className="h-4 w-4 shrink-0 text-emerald-500 mt-0.5" />
                <span>ระบบหัวใจ ❤️ 5 ดวง + ฟื้นฟูอัตโนมัติ</span>
              </li>
            </ul>
          </div>
          <div className="mt-6">
            <Link href={user ? "/learn" : "/register"} className="lingora-btn-secondary w-full text-xs">
              {user ? "เรียนต่อเลย" : "สมัครใช้งานฟรี"}
            </Link>
          </div>
        </div>

        {/* 3 Paid Tiers */}
        {PLAN_LIST.map((plan) => {
          const isCurrent = effectivePlanCode === plan.code;
          const isAi = plan.code === "ai_conversation";
          const isExam = plan.code === "exam_prep";

          return (
            <div
              key={plan.code}
              className={`relative overflow-hidden rounded-2xl border-2 bg-white p-6 flex flex-col justify-between ${
                plan.popular
                  ? "border-brand-secondary shadow-elevated"
                  : isCurrent
                  ? "border-brand-primary shadow-card"
                  : "border-brand-border shadow-card"
              }`}
            >
              {plan.popular && (
                <BorderBeam size={180} duration={11} colorFrom="#7257E8" colorTo="#EC4899" />
              )}

              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`text-sm font-extrabold ${
                      isAi
                        ? "text-brand-secondary"
                        : isExam
                        ? "text-brand-primary"
                        : "text-amber-600"
                    }`}
                  >
                    {plan.nameTh}
                  </span>
                  <Badge
                    variant={isAi ? "violet" : isExam ? "blue" : "amber"}
                    className="text-[10px]"
                  >
                    {isCurrent ? "แพ็กเกจของคุณ" : plan.badgeText}
                  </Badge>
                </div>

                <div className="flex items-baseline gap-1">
                  <span className="font-mono text-3xl font-black text-brand-text">
                    ฿{plan.priceThb}
                  </span>
                  <span className="text-xs text-brand-muted">บาท / เดือน</span>
                </div>

                <p className="text-xs text-brand-muted leading-relaxed">{plan.taglineTh}</p>

                <ul className="space-y-2 text-xs text-brand-text pt-1">
                  {plan.featuresTh.map((feat) => (
                    <li key={feat} className="flex items-start gap-2">
                      <Check
                        className={`h-4 w-4 shrink-0 mt-0.5 ${
                          isAi
                            ? "text-brand-secondary"
                            : isExam
                            ? "text-brand-primary"
                            : "text-amber-500"
                        }`}
                      />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-6 space-y-2">
                {user ? (
                  <>
                    <button
                      type="button"
                      disabled={processing !== null}
                      onClick={() =>
                        startManualPaymentOrder(
                          plan.code,
                          "truemoney",
                          isCurrent ? "renew" : "subscribe"
                        )
                      }
                      className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#FF6D00] to-[#F59E0B] px-4 py-2.5 text-xs font-extrabold text-white shadow-sm hover:brightness-105 disabled:opacity-60 transition"
                    >
                      {processing === `truemoney-${plan.code}` ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Smartphone className="h-3.5 w-3.5" />
                      )}
                      <span>
                        {isCurrent
                          ? `ต่ออายุ ${plan.priceThb} บาท (TrueMoney Wallet)`
                          : `จ่าย ${plan.priceThb} บาท ผ่าน TrueMoney Wallet`}
                      </span>
                    </button>

                    <button
                      type="button"
                      disabled={processing !== null}
                      onClick={() =>
                        startManualPaymentOrder(
                          plan.code,
                          "promptpay",
                          isCurrent ? "renew" : "subscribe"
                        )
                      }
                      className="lingora-btn-secondary w-full text-xs"
                    >
                      {processing === `promptpay-${plan.code}` ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <QrCode className="h-3.5 w-3.5" />
                      )}
                      <span>โอนเงิน / PromptPay + แนบสลิป</span>
                    </button>

                    <button
                      type="button"
                      disabled={processing !== null}
                      onClick={() =>
                        startStripeCheckout(
                          plan.code,
                          isCurrent ? "renew" : "subscribe"
                        )
                      }
                      className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-brand-border bg-brand-bg/50 px-3 py-2 text-[11px] font-semibold text-brand-muted hover:text-brand-text hover:bg-brand-bg"
                    >
                      {processing === `stripe-${plan.code}` ? (
                        <Loader2 className="h-3 w-3 animate-spin" />
                      ) : (
                        <CreditCard className="h-3 w-3" />
                      )}
                      <span>
                        ชำระผ่านบัตร Stripe ({stripeConfigured ? "พร้อมใช้งาน" : "ต้องตั้งค่า Stripe"})
                      </span>
                    </button>
                  </>
                ) : (
                  <Link href="/login?next=/pricing" className="lingora-btn-primary w-full text-xs">
                    เข้าสู่ระบบเพื่อสมัครแพ็กเกจ
                  </Link>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Feature Comparison Table */}
      <div className="lingora-card overflow-hidden">
        <div className="border-b border-brand-border px-5 sm:px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm font-bold text-brand-text">
            <Sparkles className="h-4 w-4 text-brand-primary" />
            <span>ตารางเปรียบเทียบสิทธิประโยชน์แต่ละแพ็กเกจ</span>
          </div>
          <span className="text-[11px] text-brand-muted hidden sm:inline">
            ตรวจสอบสิทธิ์ฝั่ง Backend แบบเรียลไทม์
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-xs">
            <thead className="bg-brand-bg/70 border-b border-brand-border">
              <tr>
                <th className="px-5 py-3 font-bold text-brand-text">สิทธิประโยชน์</th>
                <th className="px-4 py-3 font-bold text-brand-muted text-center">Free (฿0)</th>
                <th className="px-4 py-3 font-bold text-amber-600 text-center">
                  Premium Rewards (฿39)
                </th>
                <th className="px-4 py-3 font-bold text-brand-primary text-center">
                  Exam Prep (฿99)
                </th>
                <th className="px-4 py-3 font-bold text-brand-secondary text-center">
                  AI Conversation (฿199)
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-brand-border bg-white">
              {COMPARISON_ROWS.map((row) => (
                <tr key={row.labelTh} className="hover:bg-brand-bg/35">
                  <td className="px-5 py-3 font-medium text-brand-text">{row.labelTh}</td>
                  <td className="px-4 py-3 text-center text-brand-muted">{row.free}</td>
                  <td className="px-4 py-3 text-center font-bold text-amber-600">{row.premium}</td>
                  <td className="px-4 py-3 text-center font-bold text-brand-primary">{row.exam}</td>
                  <td className="px-4 py-3 text-center font-bold text-brand-secondary">{row.ai}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Payment Orders History & Status Verification */}
      {user && orders.length > 0 && (
        <div className="lingora-card overflow-hidden">
          <div className="border-b border-brand-border px-5 sm:px-6 py-4 flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-bold text-brand-text">
              <ShieldCheck className="h-4 w-4 text-brand-mint" />
              <span>ประวัติคำสั่งซื้อและการตรวจสอบการชำระเงิน</span>
            </div>
            <span className="text-[11px] text-brand-muted">
              ปลดล็อกสิทธิ์เฉพาะเมื่อสถานะเป็น “ชำระเงินสำเร็จ” เท่านั้น
            </span>
          </div>
          <div className="divide-y divide-brand-border">
            {orders.map((ord) => (
              <div
                key={ord.id}
                className="flex flex-wrap items-center justify-between gap-3 px-5 sm:px-6 py-3.5 text-xs"
              >
                <div className="space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono font-bold text-brand-text">
                      {ord.reference_code}
                    </span>
                    <span className="font-semibold text-brand-primary">
                      {getPlanDisplayName(ord.plan_code).th}
                    </span>
                    <span className="font-mono text-brand-muted">฿{ord.amount_thb}</span>
                  </div>
                  <div className="text-[11px] text-brand-muted">
                    วิธีชำระ: {ord.payment_method.toUpperCase()} · สร้างเมื่อ {formatThDate(ord.created_at)}
                    {ord.payment_proof_note ? ` · อ้างอิง: ${ord.payment_proof_note}` : ""}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {ord.status === "pending_payment" && (
                    <button
                      type="button"
                      onClick={() => {
                        setProofNote("");
                        setSlipDataUrl(null);
                        setActiveOrderModal({
                          order: ord,
                          promptPayPayload: null,
                          promptPayIdMasked: null,
                        });
                      }}
                      className="rounded-lg bg-brand-primary px-3 py-1.5 text-[11px] font-bold text-white hover:bg-brand-primary/90"
                    >
                      แจ้งชำระเงิน / แนบสลิป
                    </button>
                  )}
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                      ord.status === "paid"
                        ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                        : ord.status === "pending_verification"
                        ? "bg-blue-50 text-blue-700 border border-blue-200"
                        : ord.status === "rejected"
                        ? "bg-rose-50 text-rose-700 border border-rose-200"
                        : "bg-amber-50 text-amber-800 border border-amber-200"
                    }`}
                  >
                    {ord.status === "paid"
                      ? "✓ ชำระเงินสำเร็จ (ปลดล็อกแล้ว)"
                      : ord.status === "pending_verification"
                      ? "⏳ รอตรวจสอบยอดชำระ"
                      : ord.status === "rejected"
                      ? "✕ ไม่ผ่านการตรวจสอบ"
                      : "รอชำระเงิน"}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* PromptPay / Transfer Payment Order Modal */}
      {activeOrderModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-brand-text/45 backdrop-blur-xs">
          <form
            onSubmit={handleSubmitPaymentProof}
            className="w-full max-w-md max-h-[90vh] overflow-y-auto rounded-3xl border border-brand-border bg-white p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="text-lg font-bold text-brand-text">
                  ยืนยันการชำระเงิน ({getPlanDisplayName(activeOrderModal.order.plan_code).th})
                </h2>
                <p className="text-xs text-brand-muted">
                  ยอดชำระ{" "}
                  <strong className="text-brand-primary">
                    ฿{activeOrderModal.order.amount_thb} บาท
                  </strong>{" "}
                  · รหัสอ้างอิง{" "}
                  <span className="font-mono font-bold text-brand-text">
                    {activeOrderModal.order.reference_code}
                  </span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveOrderModal(null)}
                className="rounded-lg p-1 text-brand-muted hover:bg-brand-bg"
              >
                ✕
              </button>
            </div>

            <div className="rounded-2xl border border-brand-border bg-brand-bg/60 p-4 space-y-2.5 text-xs">
              {activeOrderModal.order.payment_method === "truemoney" ? (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-orange-500 px-2.5 py-0.5 text-[10px] font-extrabold text-white">
                      <Wallet className="h-3 w-3" />
                      TrueMoney Wallet
                    </span>
                    <span className="text-[11px] font-semibold text-brand-muted">
                      {trueMoneyInfo.accountName}
                    </span>
                  </div>
                  <div className="rounded-xl border border-orange-200 bg-white p-3 flex items-center justify-between gap-2">
                    <div>
                      <div className="text-[10px] text-brand-muted">โอนเข้าเบอร์ TrueMoney Wallet</div>
                      <div className="font-mono text-lg font-black tracking-wide text-orange-600">
                        {trueMoneyInfo.formattedPhone}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard
                          .writeText(trueMoneyInfo.phone)
                          .then(() => {
                            setCopiedWallet(true);
                            setTimeout(() => setCopiedWallet(false), 1800);
                          })
                          .catch(() => {});
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border border-orange-300 bg-orange-50 px-3 py-1.5 text-[11px] font-bold text-orange-700 hover:bg-orange-100"
                    >
                      <Copy className="h-3 w-3" />
                      <span>{copiedWallet ? "คัดลอกแล้ว!" : "คัดลอกเบอร์"}</span>
                    </button>
                  </div>
                  <ol className="list-decimal list-inside space-y-1 text-[11px] text-brand-muted leading-relaxed">
                    <li>
                      เปิดแอป <strong>TrueMoney Wallet</strong> แล้วเลือก <strong>โอนเงิน</strong> ไปที่เบอร์{" "}
                      <strong className="font-mono text-brand-text">{trueMoneyInfo.phone}</strong> จำนวน{" "}
                      <strong className="text-orange-700">฿{activeOrderModal.order.amount_thb} บาท</strong>
                    </li>
                    <li>
                      บันทึกสลิปหรือแคปหน้าจอการโอน พร้อมกรอกเวลาที่โอน / เลขอ้างอิงด้านล่าง (รหัสบิล:{" "}
                      <span className="font-mono font-bold text-brand-text">
                        {activeOrderModal.order.reference_code}
                      </span>
                      )
                    </li>
                    <li>แอดมินจะได้รับแจ้งเตือนทันทีเพื่อตรวจสอบยอดและเปิดสิทธิ์พรีเมี่ยมให้คุณ</li>
                  </ol>
                </div>
              ) : (
                <>
                  <div className="font-bold text-brand-text">
                    บัญชีรับโอน: {promptPayAccountName}
                  </div>
                  {promptPayConfigured && activeOrderModal.promptPayPayload ? (
                    <div className="space-y-2">
                      <div className="text-brand-muted">
                        PromptPay ID: {activeOrderModal.promptPayIdMasked}
                      </div>
                      <div className="rounded-xl border border-brand-border bg-white p-2.5 font-mono text-[10px] break-all text-brand-text">
                        {activeOrderModal.promptPayPayload}
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard
                            .writeText(activeOrderModal.promptPayPayload || "")
                            .then(() => {
                              setCopiedRef(true);
                              setTimeout(() => setCopiedRef(false), 1800);
                            })
                            .catch(() => {});
                        }}
                        className="inline-flex items-center gap-1 rounded-lg border border-brand-border bg-white px-2.5 py-1 text-[11px] font-bold text-brand-primary"
                      >
                        <Copy className="h-3 w-3" />
                        <span>{copiedRef ? "คัดลอกรหัส PromptPay แล้ว!" : "คัดลอกรหัส PromptPay Payload"}</span>
                      </button>
                    </div>
                  ) : (
                    <p className="text-brand-muted leading-relaxed">
                      โอนเงินและระบุรหัสอ้างอิง{" "}
                      <strong className="font-mono text-brand-text">
                        {activeOrderModal.order.reference_code}
                      </strong>{" "}
                      แล้วแนบหลักฐานด้านล่าง (หรือชำระผ่าน TrueMoney Wallet เบอร์ {trueMoneyInfo.formattedPhone})
                    </p>
                  )}
                </>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-brand-text mb-1">
                เลขที่อ้างอิงสลิป / วันเวลาที่โอน <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                minLength={3}
                value={proofNote}
                onChange={(e) => setProofNote(e.target.value)}
                placeholder={
                  activeOrderModal.order.payment_method === "truemoney"
                    ? "เช่น โอน TrueMoney 20:30 น. ยอด 199 บาท เบอร์ผู้โอน 08x..."
                    : "เช่น โอน KBank 12:30 น. Ref 994182"
                }
                className="lingora-input text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-brand-text mb-1">
                แนบรูปสลิป (แนะนำ · JPG, PNG, WEBP)
              </label>
              <label className="flex items-center justify-center gap-2 rounded-xl border-2 border-dashed border-brand-border bg-brand-bg/40 px-4 py-3 text-xs font-semibold text-brand-primary cursor-pointer hover:bg-brand-bg">
                <Upload className="h-4 w-4" />
                <span>{slipDataUrl ? "แนบรูปสลิปเรียบร้อยแล้ว ✓ (คลิกเพื่อเปลี่ยน)" : "เลือกรูปสลิปจากอุปกรณ์"}</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
                  className="hidden"
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    if (!f) return;
                    try {
                      const compressed = await compressSlipFile(f);
                      setSlipDataUrl(compressed);
                    } catch (err) {
                      setCheckoutError(
                        err instanceof Error ? err.message : "แนบสลิปไม่สำเร็จ"
                      );
                    }
                  }}
                />
              </label>
              {slipDataUrl && (
                <div className="mt-2 rounded-xl border border-brand-border bg-brand-bg/40 p-2 flex justify-center">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={slipDataUrl}
                    alt="Payment slip preview"
                    className="max-h-40 rounded-lg object-contain"
                  />
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setActiveOrderModal(null)}
                className="rounded-xl border border-brand-border px-4 py-2 text-xs font-semibold text-brand-text"
              >
                ปิดหน้าต่าง
              </button>
              <button
                type="submit"
                disabled={submittingProof}
                className="lingora-btn-primary px-5 py-2 text-xs"
              >
                {submittingProof && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                <span>ส่งตรวจสอบการชำระเงิน</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );

  if (loading) {
    return (
      <div className="min-h-[100dvh] bg-brand-bg flex items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-brand-primary" />
      </div>
    );
  }

  if (user) {
    return <AppShell user={user}>{content}</AppShell>;
  }

  return (
    <div className="min-h-[100dvh] bg-brand-bg">
      <header className="border-b border-brand-border bg-white">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <LingoraLogo href="/" />
          <div className="flex items-center gap-3">
            <LanguageSwitcher />
            <Link href="/login" className="lingora-btn-secondary">
              เข้าสู่ระบบ
            </Link>
            <Link href="/register" className="lingora-btn-primary">
              สมัครสมาชิก
            </Link>
          </div>
        </div>
      </header>
      <main className="px-4 py-10 sm:px-6 lg:px-8">{content}</main>
    </div>
  );
}
