"use client";

import { useCallback, useEffect, useState } from "react";
import { Check, CheckCircle2, Clock, CreditCard, Loader2, ShieldAlert, XCircle } from "lucide-react";
import { getPlanDisplayName } from "@/lib/subscription/plans";

interface AdminOrderRow {
  id: string;
  user_id: string;
  user_name: string;
  user_email: string;
  plan_code: string;
  action_kind: string;
  payment_method: string;
  amount_thb: number;
  status: string;
  reference_code: string;
  payment_proof_note: string | null;
  payment_slip_url: string | null;
  created_at: string;
}

interface AdminGrantRow {
  id: string;
  user_id: string;
  user_name: string;
  user_email: string;
  plan_code: string;
  status: string;
  started_at: string;
  expires_at: string;
  auto_renew: number;
  amount_thb: number;
}

interface SubscriptionPaymentsManagerProps {
  users: Array<{ id: string; full_name: string; email: string }>;
  onStatusNotice: (msg: string, type?: "success" | "error") => void;
  onUpdated: () => Promise<void>;
}

export function SubscriptionPaymentsManager({
  users,
  onStatusNotice,
  onUpdated,
}: SubscriptionPaymentsManagerProps) {
  const [orders, setOrders] = useState<AdminOrderRow[]>([]);
  const [grants, setGrants] = useState<AdminGrantRow[]>([]);
  const [paidRevenue, setPaidRevenue] = useState(0);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);

  const [grantUserId, setGrantUserId] = useState("");
  const [grantPlanCode, setGrantPlanCode] = useState<
    "premium_rewards" | "exam_prep" | "ai_conversation"
  >("ai_conversation");
  const [grantDays, setGrantDays] = useState(30);

  const loadData = useCallback(async () => {
    const res = await fetch("/api/admin/subscriptions", { cache: "no-store" });
    if (res.ok) {
      const json = await res.json();
      setOrders(Array.isArray(json.orders) ? json.orders : []);
      setGrants(Array.isArray(json.grants) ? json.grants : []);
      setPaidRevenue(Number(json.paidRevenue || 0));
    }
  }, []);

  useEffect(() => {
    loadData().finally(() => setLoading(false));
  }, [loadData]);

  useEffect(() => {
    if (!grantUserId && users[0]) {
      setGrantUserId(users[0].id);
    }
  }, [grantUserId, users]);

  async function runAction(payload: Record<string, unknown>, busyKey: string, successText: string) {
    setBusyId(busyKey);
    try {
      const res = await fetch("/api/admin/subscriptions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) {
        onStatusNotice(json.error || "ดำเนินการไม่สำเร็จ", "error");
        return;
      }
      onStatusNotice(successText, "success");
      await Promise.all([loadData(), onUpdated()]);
    } finally {
      setBusyId(null);
    }
  }

  if (loading) {
    return (
      <div className="lingora-card p-10 flex justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-brand-primary" />
      </div>
    );
  }

  const pendingOrdersCount = orders.filter(
    (o) => o.status === "pending_verification" || o.status === "pending_payment"
  ).length;

  return (
    <div className="space-y-6">
      <div className="grid sm:grid-cols-3 gap-4">
        <div className="lingora-card p-5">
          <div className="text-xs text-brand-muted">ยอดรอตรวจสอบการชำระเงิน</div>
          <div className="mt-1 font-mono text-2xl font-bold text-amber-600">
            {pendingOrdersCount} รายการ
          </div>
        </div>
        <div className="lingora-card p-5">
          <div className="text-xs text-brand-muted">รายได้สมาชิกที่ยืนยันแล้ว</div>
          <div className="mt-1 font-mono text-2xl font-bold text-emerald-600">
            ฿{paidRevenue.toLocaleString()}
          </div>
        </div>
        <div className="lingora-card p-5">
          <div className="text-xs text-brand-muted">สิทธิ์สมาชิกทั้งหมดในระบบ</div>
          <div className="mt-1 font-mono text-2xl font-bold text-brand-primary">
            {grants.filter((g) => g.status === "active" || g.status === "canceled_pending").length} ใช้งานอยู่
          </div>
        </div>
      </div>

      {/* Payment Orders Verification Table */}
      <div className="lingora-card overflow-hidden">
        <div className="border-b border-brand-border px-5 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm font-bold text-brand-text">
            <CreditCard className="h-4 w-4 text-brand-primary" />
            <span>รายการชำระเงิน & ตรวจสอบสลิป ({orders.length})</span>
          </div>
        </div>

        {orders.length === 0 ? (
          <div className="p-8 text-center text-xs text-brand-muted">ยังไม่มีคำสั่งซื้อสมาชิก</div>
        ) : (
          <div className="divide-y divide-brand-border">
            {orders.map((ord) => (
              <div
                key={ord.id}
                className="p-4 sm:px-5 flex flex-col md:flex-row md:items-center justify-between gap-4 text-xs"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono font-bold text-brand-text">
                      {ord.reference_code}
                    </span>
                    <span className="font-bold text-brand-primary">
                      {getPlanDisplayName(ord.plan_code).th} (฿{ord.amount_thb})
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        ord.status === "paid"
                          ? "bg-emerald-50 text-emerald-700"
                          : ord.status === "pending_verification"
                          ? "bg-blue-50 text-blue-700"
                          : ord.status === "rejected"
                          ? "bg-rose-50 text-rose-700"
                          : "bg-amber-50 text-amber-800"
                      }`}
                    >
                      {ord.status}
                    </span>
                  </div>
                  <div className="text-brand-muted">
                    ผู้เรียน: <strong className="text-brand-text">{ord.user_name}</strong> ({ord.user_email}) ·{" "}
                    {ord.payment_method.toUpperCase()}
                  </div>
                  {ord.payment_proof_note && (
                    <div className="text-brand-text bg-brand-bg/70 rounded-lg px-2.5 py-1 inline-block">
                      หลักฐาน: {ord.payment_proof_note}
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {ord.payment_slip_url && (
                    <a
                      href={ord.payment_slip_url}
                      target="_blank"
                      rel="noreferrer"
                      className="rounded-lg border border-brand-border bg-white px-2.5 py-1.5 text-[11px] font-semibold text-brand-primary hover:bg-brand-bg"
                    >
                      ดูสลิป
                    </a>
                  )}
                  {ord.status !== "paid" && ord.status !== "rejected" && (
                    <>
                      <button
                        type="button"
                        disabled={busyId !== null}
                        onClick={() =>
                          void runAction(
                            { action: "approve_order", orderId: ord.id, durationDays: 30 },
                            `approve-${ord.id}`,
                            `อนุมัติและปลดล็อกแพ็กเกจ ${getPlanDisplayName(ord.plan_code).th} ให้ ${ord.user_name} แล้ว`
                          )
                        }
                        className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-emerald-700"
                      >
                        <Check className="h-3.5 w-3.5" />
                        <span>อนุมัติ & ปลดล็อก</span>
                      </button>
                      <button
                        type="button"
                        disabled={busyId !== null}
                        onClick={() =>
                          void runAction(
                            { action: "reject_order", orderId: ord.id },
                            `reject-${ord.id}`,
                            `ปฏิเสธคำสั่งซื้อ ${ord.reference_code} แล้ว`
                          )
                        }
                        className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-[11px] font-bold text-rose-700 hover:bg-rose-100"
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        <span>ปฏิเสธ</span>
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Direct Admin Grant & Active Grants Expiry Control */}
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 lingora-card p-5 space-y-4">
          <div className="flex items-center gap-2 text-sm font-bold text-brand-text">
            <CheckCircle2 className="h-4 w-4 text-brand-secondary" />
            <span>เปิดสิทธิ์แพ็กเกจให้ผู้เรียนโดยตรง</span>
          </div>
          <div className="space-y-3 text-xs">
            <div>
              <label className="block font-semibold mb-1">เลือกบัญชีผู้เรียน</label>
              <select
                value={grantUserId}
                onChange={(e) => setGrantUserId(e.target.value)}
                className="lingora-input text-xs"
              >
                {users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.full_name} ({u.email})
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block font-semibold mb-1">แพ็กเกจ</label>
                <select
                  value={grantPlanCode}
                  onChange={(e) =>
                    setGrantPlanCode(
                      e.target.value as "premium_rewards" | "exam_prep" | "ai_conversation"
                    )
                  }
                  className="lingora-input text-xs"
                >
                  <option value="premium_rewards">Premium Rewards (฿39)</option>
                  <option value="exam_prep">Exam Prep (฿99)</option>
                  <option value="ai_conversation">AI Conversation (฿199)</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold mb-1">จำนวนวัน</label>
                <input
                  type="number"
                  min={1}
                  max={365}
                  value={grantDays}
                  onChange={(e) => setGrantDays(Number(e.target.value))}
                  className="lingora-input text-xs"
                />
              </div>
            </div>
            <button
              type="button"
              disabled={!grantUserId || busyId !== null}
              onClick={() =>
                void runAction(
                  {
                    action: "grant_plan",
                    userId: grantUserId,
                    planCode: grantPlanCode,
                    durationDays: grantDays,
                  },
                  "grant-direct",
                  "เปิดใช้งานแพ็กเกจสมาชิกให้ผู้เรียนแล้ว"
                )
              }
              className="lingora-btn-primary w-full py-2 text-xs"
            >
              อนุมัติสิทธิ์สมาชิกทันที
            </button>
          </div>
        </div>

        <div className="lg:col-span-7 lingora-card overflow-hidden">
          <div className="border-b border-brand-border px-5 py-3.5 flex items-center gap-2 text-sm font-bold text-brand-text">
            <Clock className="h-4 w-4 text-brand-amber" />
            <span>รายการสิทธิ์สมาชิกและวันหมดอายุ ({grants.length})</span>
          </div>
          <div className="max-h-72 overflow-y-auto divide-y divide-brand-border">
            {grants.length === 0 ? (
              <div className="p-6 text-center text-xs text-brand-muted">
                ยังไม่มีประวัติการถือครองแพ็กเกจ
              </div>
            ) : (
              grants.map((g) => (
                <div
                  key={g.id}
                  className="px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs"
                >
                  <div>
                    <div className="font-bold text-brand-text">
                      {g.user_name} · {getPlanDisplayName(g.plan_code).th}
                    </div>
                    <div className="text-[11px] text-brand-muted">
                      เริ่ม {new Date(g.started_at).toLocaleDateString("th-TH")} → หมดอายุ{" "}
                      {new Date(g.expires_at).toLocaleDateString("th-TH")} ({g.status})
                    </div>
                  </div>
                  {(g.status === "active" || g.status === "canceled_pending") && (
                    <button
                      type="button"
                      disabled={busyId !== null}
                      onClick={() =>
                        void runAction(
                          { action: "expire_grant", userId: g.user_id, grantId: g.id },
                          `exp-${g.id}`,
                          `ปรับสถานะหมดอายุและลดสิทธิ์ตามแพ็กเกจที่เหลือของ ${g.user_name} แล้ว`
                        )
                      }
                      className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1 text-[11px] font-bold text-amber-800 hover:bg-amber-100"
                    >
                      <ShieldAlert className="h-3 w-3" />
                      <span>ปรับหมดอายุ</span>
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
