"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity,
  Ban,
  CalendarClock,
  Check,
  CheckCircle2,
  Clock,
  CreditCard,
  Crown,
  Eye,
  Filter,
  Loader2,
  Plus,
  RefreshCw,
  Search,
  ShieldAlert,
  Sparkles,
  Users,
  Wallet,
  X,
  XCircle,
} from "lucide-react";
import { getPlanDisplayName } from "@/lib/subscription/plans";
import { UserAvatar } from "@/components/profile/UserAvatar";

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

type SubscriberStatusCategory = "Active" | "Expired" | "Cancelled" | "Pending" | "Free";

interface AdminSubscriberRow {
  userId: string;
  fullName: string;
  email: string;
  avatarUrl: string | null;
  activeFrame: string;
  planCode: string;
  planNameTh: string;
  planNameEn: string;
  priceThb: number;
  startedAt: string | null;
  expiresAt: string | null;
  canceledAt: string | null;
  autoRenew: boolean;
  statusCategory: SubscriberStatusCategory;
  rawStatus: string;
  hasPendingOrder: boolean;
  totalPaidThb: number;
  ordersCount: number;
  grantsCount: number;
  createdAt: string;
}

interface AdminActivityLogItem {
  id: string;
  admin_user_id: string;
  admin_name: string | null;
  admin_email: string | null;
  action: string;
  target_user_id: string | null;
  target_name: string | null;
  target_email: string | null;
  entity_id: string | null;
  summary: string;
  created_at: string;
}

interface AdminSummaryStats {
  totalRevenueThb: number;
  monthlyRevenueThb: number;
  pendingOrdersCount: number;
  statusCounts: {
    active: number;
    expired: number;
    cancelled: number;
    pending: number;
    free: number;
    totalUsers: number;
  };
  planCounts: Record<string, number>;
}

interface SubscriberDetailPayload {
  user: {
    id: string;
    full_name: string;
    email: string;
    avatar_url: string | null;
    active_frame: string;
    role: string;
    active_cefr_level: string;
    total_xp: number;
    subscription_tier: string;
    created_at: string;
  };
  resolved: {
    entitlements: {
      effectivePlanCode: string;
      effectivePlanNameTh: string;
      hasPremiumRewards: boolean;
      hasExamPrep: boolean;
      hasAiConversation: boolean;
      aiMonthlyQuota: number;
      aiFrameMonthlyQuota?: number;
      isPaid: boolean;
    };
    activeGrants: AdminGrantRow[];
    allGrants: AdminGrantRow[];
    aiQuotaUsed: number;
    aiQuotaLimit: number;
  };
  orders: AdminOrderRow[];
  activityLogs: AdminActivityLogItem[];
}

interface SubscriptionPaymentsManagerProps {
  users: Array<{ id: string; full_name: string; email: string }>;
  onStatusNotice: (msg: string, type?: "success" | "error") => void;
  onUpdated: () => Promise<void>;
}

const STATUS_BADGE_STYLE: Record<SubscriberStatusCategory, string> = {
  Active: "bg-emerald-50 text-emerald-700 border-emerald-200",
  Pending: "bg-amber-50 text-amber-800 border-amber-200",
  Expired: "bg-slate-100 text-slate-700 border-slate-300",
  Cancelled: "bg-rose-50 text-rose-700 border-rose-200",
  Free: "bg-brand-bg text-brand-muted border-brand-border",
};

function formatDateTh(val: string | null | undefined): string {
  if (!val) return "—";
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("th-TH", {
    year: "2-digit",
    month: "short",
    day: "numeric",
  });
}

function formatDateTimeTh(val: string | null | undefined): string {
  if (!val) return "—";
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("th-TH", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function SubscriptionPaymentsManager({
  users,
  onStatusNotice,
  onUpdated,
}: SubscriptionPaymentsManagerProps) {
  const [orders, setOrders] = useState<AdminOrderRow[]>([]);
  const [grants, setGrants] = useState<AdminGrantRow[]>([]);
  const [subscribers, setSubscribers] = useState<AdminSubscriberRow[]>([]);
  const [activityLogs, setActivityLogs] = useState<AdminActivityLogItem[]>([]);
  const [summary, setSummary] = useState<AdminSummaryStats>({
    totalRevenueThb: 0,
    monthlyRevenueThb: 0,
    pendingOrdersCount: 0,
    statusCounts: {
      active: 0,
      expired: 0,
      cancelled: 0,
      pending: 0,
      free: 0,
      totalUsers: 0,
    },
    planCounts: {
      free: 0,
      premium_rewards: 0,
      exam_prep: 0,
      ai_conversation: 0,
      legacy_pro: 0,
    },
  });

  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);

  // Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<
    "ALL" | "Active" | "Pending" | "Expired" | "Cancelled" | "Free"
  >("ALL");
  const [planFilter, setPlanFilter] = useState<string>("ALL");

  // Direct Grant form
  const [grantUserId, setGrantUserId] = useState("");
  const [grantPlanCode, setGrantPlanCode] = useState<
    "premium_rewards" | "exam_prep" | "ai_conversation"
  >("ai_conversation");
  const [grantDays, setGrantDays] = useState(30);

  // Subscriber Detail Drawer & Slip Lightbox
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailData, setDetailData] = useState<SubscriberDetailPayload | null>(null);
  const [slipLightboxOrder, setSlipLightboxOrder] = useState<AdminOrderRow | null>(null);

  const loadData = useCallback(async () => {
    const res = await fetch("/api/admin/subscriptions", { cache: "no-store" });
    if (res.ok) {
      const json = await res.json();
      setOrders(Array.isArray(json.orders) ? json.orders : []);
      setGrants(Array.isArray(json.grants) ? json.grants : []);
      setSubscribers(Array.isArray(json.subscribers) ? json.subscribers : []);
      setActivityLogs(Array.isArray(json.activityLogs) ? json.activityLogs : []);
      if (json.summary) {
        setSummary(json.summary);
      }
    }
  }, []);

  const openSubscriberDetail = useCallback(
    async (userId: string) => {
      setDetailLoading(true);
      try {
        const res = await fetch(
          `/api/admin/subscriptions?detailUserId=${encodeURIComponent(userId)}`,
          { cache: "no-store" }
        );
        const json = await res.json();
        if (!res.ok || !json.detail) {
          onStatusNotice(json.error || "ไม่สามารถโหลดรายละเอียดสมาชิกได้", "error");
          return;
        }
        setDetailData(json.detail as SubscriberDetailPayload);
      } finally {
        setDetailLoading(false);
      }
    },
    [onStatusNotice]
  );

  useEffect(() => {
    loadData().finally(() => setLoading(false));
  }, [loadData]);

  useEffect(() => {
    if (!grantUserId && users[0]) {
      setGrantUserId(users[0].id);
    }
  }, [grantUserId, users]);

  async function runAction(
    payload: Record<string, unknown>,
    busyKey: string,
    successText: string,
    refreshDetailUserId?: string
  ) {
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
      await Promise.all([
        loadData(),
        onUpdated(),
        refreshDetailUserId ? openSubscriberDetail(refreshDetailUserId) : Promise.resolve(),
      ]);
    } finally {
      setBusyId(null);
    }
  }

  const filteredSubscribers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return subscribers.filter((sub) => {
      if (statusFilter !== "ALL") {
        if (statusFilter === "Pending") {
          if (sub.statusCategory !== "Pending" && !sub.hasPendingOrder) return false;
        } else if (sub.statusCategory !== statusFilter) {
          return false;
        }
      }
      if (planFilter !== "ALL" && sub.planCode !== planFilter) {
        return false;
      }
      if (!q) return true;
      return (
        sub.fullName.toLowerCase().includes(q) ||
        sub.email.toLowerCase().includes(q) ||
        sub.planNameTh.toLowerCase().includes(q)
      );
    });
  }, [subscribers, searchQuery, statusFilter, planFilter]);

  if (loading) {
    return (
      <div className="lingora-card p-10 flex justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-brand-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* 1. Real-Time Subscription & Revenue Overview */}
      <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="lingora-card p-5">
          <div className="flex items-center justify-between text-xs text-brand-muted">
            <span>รายได้จริงทั้งหมด (Verified)</span>
            <Wallet className="h-4 w-4 text-emerald-600" />
          </div>
          <div className="mt-1.5 font-mono text-2xl font-bold text-emerald-600">
            ฿{summary.totalRevenueThb.toLocaleString()}
          </div>
          <div className="mt-1 text-[11px] text-brand-muted">
            เดือนนี้: <strong className="text-brand-text">฿{summary.monthlyRevenueThb.toLocaleString()}</strong>
          </div>
        </div>

        <div className="lingora-card p-5">
          <div className="flex items-center justify-between text-xs text-brand-muted">
            <span>สมาชิก Active ปัจจุบัน</span>
            <Crown className="h-4 w-4 text-amber-500" />
          </div>
          <div className="mt-1.5 font-mono text-2xl font-bold text-brand-primary">
            {summary.statusCounts.active} คน
          </div>
          <div className="mt-1 text-[11px] text-brand-muted">
            จากทั้งหมด {summary.statusCounts.totalUsers} บัญชี · Free {summary.statusCounts.free}
          </div>
        </div>

        <div className="lingora-card p-5">
          <div className="flex items-center justify-between text-xs text-brand-muted">
            <span>รอตรวจสอบการชำระเงิน</span>
            <Clock className="h-4 w-4 text-amber-600" />
          </div>
          <div className="mt-1.5 font-mono text-2xl font-bold text-amber-600">
            {summary.pendingOrdersCount} รายการ
          </div>
          <div className="mt-1 text-[11px] text-brand-muted">
            Expired {summary.statusCounts.expired} · Cancelled {summary.statusCounts.cancelled}
          </div>
        </div>

        <div className="lingora-card p-5">
          <div className="flex items-center justify-between text-xs text-brand-muted">
            <span>จำนวนสมาชิกแยกแพ็กเกจ (Active)</span>
            <Users className="h-4 w-4 text-brand-secondary" />
          </div>
          <div className="mt-2 grid grid-cols-2 gap-1.5 text-[11px]">
            <span className="rounded-lg bg-amber-50 border border-amber-200 px-2 py-1 font-semibold text-amber-900">
              Rewards ฿39: {summary.planCounts.premium_rewards || 0}
            </span>
            <span className="rounded-lg bg-blue-50 border border-blue-200 px-2 py-1 font-semibold text-blue-800">
              Exam ฿99: {summary.planCounts.exam_prep || 0}
            </span>
            <span className="rounded-lg bg-violet-50 border border-violet-200 px-2 py-1 font-semibold text-violet-900">
              AI Chat ฿199: {summary.planCounts.ai_conversation || 0}
            </span>
            <span className="rounded-lg bg-brand-bg border border-brand-border px-2 py-1 font-semibold text-brand-muted">
              Free ฿0: {summary.planCounts.free || 0}
            </span>
          </div>
        </div>
      </div>

      {/* 2. Real-Time Subscribers Directory with Search & Status Filters */}
      <div className="lingora-card overflow-hidden">
        <div className="border-b border-brand-border p-4 sm:px-5 space-y-3 bg-white">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div>
              <h3 className="flex items-center gap-2 text-sm font-bold text-brand-text">
                <Crown className="h-4 w-4 text-brand-primary" />
                <span>รายชื่อสมาชิกและสถานะ Subscription ทั้งหมด ({filteredSubscribers.length})</span>
              </h3>
              <p className="text-[11px] text-brand-muted">
                ดึงข้อมูลจริงจากฐานข้อมูลแบบ Real-time · ค้นหา กรองตามสถานะ และกดดูประวัติการชำระเงินรายบุคคลได้
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative w-full sm:w-64">
                <Search className="h-3.5 w-3.5 text-brand-muted absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="ค้นหาชื่อหรืออีเมลผู้ใช้..."
                  className="lingora-input pl-8 py-1.5 text-xs"
                />
              </div>
              <select
                value={planFilter}
                onChange={(e) => setPlanFilter(e.target.value)}
                className="lingora-input w-auto py-1.5 text-xs"
              >
                <option value="ALL">ทุกแพ็กเกจ</option>
                <option value="premium_rewards">Premium Rewards (฿39)</option>
                <option value="exam_prep">Exam Preparation (฿99)</option>
                <option value="ai_conversation">AI Conversation (฿199)</option>
                <option value="free">Free (฿0)</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-brand-muted mr-1">
              <Filter className="h-3 w-3" />
              สถานะ:
            </span>
            {(
              [
                { key: "ALL", label: `ทั้งหมด (${subscribers.length})` },
                { key: "Active", label: `Active (${summary.statusCounts.active})` },
                { key: "Pending", label: `Pending (${summary.statusCounts.pending})` },
                { key: "Expired", label: `Expired (${summary.statusCounts.expired})` },
                { key: "Cancelled", label: `Cancelled (${summary.statusCounts.cancelled})` },
                { key: "Free", label: `Free (${summary.statusCounts.free})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setStatusFilter(tab.key)}
                className={`rounded-full px-3 py-1 text-[11px] font-bold transition ${
                  statusFilter === tab.key
                    ? "bg-brand-primary text-white shadow-xs"
                    : "bg-brand-bg text-brand-text hover:bg-brand-primarySoft/60"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-brand-border bg-brand-bg/60 text-[11px] uppercase text-brand-muted">
              <tr>
                <th className="px-4 py-3">ผู้ใช้</th>
                <th className="px-4 py-3">แพ็กเกจ & ราคา</th>
                <th className="px-4 py-3">วันที่สมัคร → วันหมดอายุ</th>
                <th className="px-4 py-3">สถานะ</th>
                <th className="px-4 py-3">ยอดชำระจริง</th>
                <th className="px-4 py-3 text-right">จัดการ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-brand-border">
              {filteredSubscribers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-brand-muted">
                    ไม่พบข้อมูลผู้ใช้ที่ตรงกับเงื่อนไขการค้นหา
                  </td>
                </tr>
              ) : (
                filteredSubscribers.map((sub) => (
                  <tr key={sub.userId} className="hover:bg-brand-bg/35 transition-colors">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5 min-w-[180px]">
                        <UserAvatar
                          name={sub.fullName}
                          src={sub.avatarUrl}
                          frameId={sub.activeFrame}
                          sizeClass="h-8 w-8 text-[10px]"
                        />
                        <div className="min-w-0">
                          <div className="font-bold text-brand-text truncate max-w-[180px]">
                            {sub.fullName}
                          </div>
                          <div className="text-[11px] text-brand-muted truncate max-w-[200px]">
                            {sub.email}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-bold text-brand-text">{sub.planNameTh}</div>
                      <div className="font-mono text-[11px] text-brand-muted">
                        ฿{sub.priceThb}/เดือน
                      </div>
                    </td>
                    <td className="px-4 py-3 text-[11px]">
                      <div>เริ่ม: {formatDateTh(sub.startedAt)}</div>
                      <div className="text-brand-muted">
                        หมดอายุ: {formatDateTh(sub.expiresAt)}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
                          STATUS_BADGE_STYLE[sub.statusCategory]
                        }`}
                      >
                        {sub.statusCategory}
                      </span>
                      {sub.hasPendingOrder && sub.statusCategory !== "Pending" && (
                        <div className="mt-1 text-[10px] font-semibold text-amber-700">
                          มีบิลรอตรวจ
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3 font-mono font-bold text-brand-text">
                      ฿{sub.totalPaidThb.toLocaleString()}
                      <div className="font-sans font-normal text-[10px] text-brand-muted">
                        {sub.ordersCount} บิล · {sub.grantsCount} สิทธิ์
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => void openSubscriberDetail(sub.userId)}
                        className="inline-flex items-center gap-1 rounded-lg border border-brand-border bg-white px-2.5 py-1.5 text-[11px] font-bold text-brand-primary hover:bg-brand-primarySoft/50"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        <span>ดูรายละเอียด</span>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* 3. Payment Orders Verification Queue */}
      <div className="lingora-card overflow-hidden">
        <div className="border-b border-brand-border px-5 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm font-bold text-brand-text">
            <CreditCard className="h-4 w-4 text-brand-primary" />
            <span>ประวัติการชำระเงิน & ตรวจสอบสลิป ({orders.length})</span>
          </div>
          <button
            type="button"
            onClick={() => void loadData()}
            className="inline-flex items-center gap-1 rounded-lg border border-brand-border px-2.5 py-1 text-[11px] font-semibold text-brand-muted hover:text-brand-text"
          >
            <RefreshCw className="h-3 w-3" />
            <span>รีเฟรช</span>
          </button>
        </div>

        {orders.length === 0 ? (
          <div className="p-8 text-center text-xs text-brand-muted">ยังไม่มีคำสั่งซื้อสมาชิก</div>
        ) : (
          <div className="divide-y divide-brand-border max-h-96 overflow-y-auto">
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
                          : ord.status === "rejected" || ord.status === "canceled"
                          ? "bg-rose-50 text-rose-700"
                          : "bg-amber-50 text-amber-800"
                      }`}
                    >
                      {ord.status}
                    </span>
                    <span className="text-[10px] text-brand-muted">
                      {formatDateTimeTh(ord.created_at)}
                    </span>
                    {ord.payment_method === "truemoney" && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-orange-50 border border-orange-200 px-2 py-0.5 text-[10px] font-bold text-orange-700">
                        <Wallet className="h-3 w-3" />
                        TrueMoney 065-531-8935
                      </span>
                    )}
                  </div>
                  <div className="text-brand-muted">
                    ผู้เรียน: <strong className="text-brand-text">{ord.user_name}</strong> ({ord.user_email}) ·{" "}
                    {ord.payment_method === "truemoney"
                      ? "TRUEMONEY WALLET"
                      : ord.payment_method.toUpperCase()}
                  </div>
                  {ord.payment_proof_note && (
                    <div className="text-brand-text bg-brand-bg/70 rounded-lg px-2.5 py-1 inline-block">
                      หลักฐาน: {ord.payment_proof_note}
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {ord.payment_slip_url && (
                    <button
                      type="button"
                      onClick={() => setSlipLightboxOrder(ord)}
                      className="inline-flex items-center gap-1 rounded-lg border border-brand-border bg-white px-2.5 py-1.5 text-[11px] font-semibold text-brand-primary hover:bg-brand-bg"
                    >
                      <Eye className="h-3 w-3" />
                      <span>ดูสลิป</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => void openSubscriberDetail(ord.user_id)}
                    className="rounded-lg border border-brand-border bg-white px-2.5 py-1.5 text-[11px] font-semibold text-brand-text hover:bg-brand-bg"
                  >
                    โปรไฟล์
                  </button>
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

      {/* 4. Direct Admin Grant & Grants Lifecycle Control */}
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
              <Plus className="h-3.5 w-3.5" />
              <span>อนุมัติสิทธิ์สมาชิกทันที</span>
            </button>
          </div>
        </div>

        <div className="lg:col-span-7 lingora-card overflow-hidden">
          <div className="border-b border-brand-border px-5 py-3.5 flex items-center gap-2 text-sm font-bold text-brand-text">
            <Clock className="h-4 w-4 text-brand-amber" />
            <span>ประวัติการถือครองสิทธิ์ทั้งหมด ({grants.length})</span>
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
                      เริ่ม {formatDateTh(g.started_at)} → หมดอายุ {formatDateTh(g.expires_at)} ({g.status})
                    </div>
                  </div>
                  {(g.status === "active" || g.status === "canceled_pending") && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        disabled={busyId !== null}
                        onClick={() =>
                          void runAction(
                            { action: "extend_grant", userId: g.user_id, grantId: g.id, durationDays: 30 },
                            `ext-${g.id}`,
                            `ต่ออายุสิทธิ์ให้ ${g.user_name} +30 วันแล้ว`
                          )
                        }
                        className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700 hover:bg-emerald-100"
                      >
                        <CalendarClock className="h-3 w-3" />
                        <span>+30 วัน</span>
                      </button>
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
                      <button
                        type="button"
                        disabled={busyId !== null}
                        onClick={() =>
                          void runAction(
                            { action: "cancel_grant", userId: g.user_id, grantId: g.id },
                            `cancel-${g.id}`,
                            `ยกเลิกสิทธิ์แพ็กเกจของ ${g.user_name} แล้ว`
                          )
                        }
                        className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-[11px] font-bold text-rose-700 hover:bg-rose-100"
                      >
                        <Ban className="h-3 w-3" />
                        <span>ยกเลิก</span>
                      </button>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* 5. Admin Activity Log Audit Trail */}
      <div className="lingora-card overflow-hidden">
        <div className="border-b border-brand-border px-5 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm font-bold text-brand-text">
            <Activity className="h-4 w-4 text-brand-secondary" />
            <span>บันทึกประวัติการดำเนินการของแอดมิน (Admin Activity Log · {activityLogs.length})</span>
          </div>
        </div>
        {activityLogs.length === 0 ? (
          <div className="p-6 text-center text-xs text-brand-muted">
            ยังไม่มีบันทึกการดำเนินการของแอดมิน (ระบบจะบันทึกอัตโนมัติทุกครั้งที่อนุมัติ ปฏิเสธ ต่ออายุ ยกเลิก หรือเปลี่ยนสิทธิ์)
          </div>
        ) : (
          <div className="max-h-72 overflow-y-auto divide-y divide-brand-border">
            {activityLogs.map((log) => (
              <div
                key={log.id}
                className="px-5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
              >
                <div className="space-y-0.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-md bg-brand-secondarySoft px-2 py-0.5 font-mono text-[10px] font-bold text-brand-secondary">
                      {log.action}
                    </span>
                    <span className="font-semibold text-brand-text">{log.summary}</span>
                  </div>
                  <div className="text-[11px] text-brand-muted">
                    ผู้ดำเนินการ: <strong>{log.admin_name || log.admin_email || "Admin"}</strong>
                    {log.target_email && (
                      <>
                        {" "}
                        · เป้าหมาย: <strong>{log.target_name || log.target_email}</strong> ({log.target_email})
                      </>
                    )}
                  </div>
                </div>
                <div className="font-mono text-[10px] text-brand-muted shrink-0">
                  {formatDateTimeTh(log.created_at)}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Subscriber Detail Modal */}
      {(detailLoading || detailData) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[2px]">
          <div className="w-full max-w-2xl max-h-[88vh] overflow-y-auto rounded-3xl border border-brand-border bg-white shadow-2xl">
            {detailLoading && !detailData ? (
              <div className="p-12 flex justify-center">
                <Loader2 className="h-6 w-6 animate-spin text-brand-primary" />
              </div>
            ) : (
              detailData && (
                <div className="p-5 sm:p-6 space-y-5">
                  <div className="flex items-start justify-between gap-3 border-b border-brand-border pb-4">
                    <div className="flex items-center gap-3 min-w-0">
                      <UserAvatar
                        name={detailData.user.full_name}
                        src={detailData.user.avatar_url}
                        frameId={detailData.user.active_frame}
                        sizeClass="h-12 w-12 text-sm"
                      />
                      <div className="min-w-0">
                        <h4 className="text-base font-bold text-brand-text truncate">
                          {detailData.user.full_name}
                        </h4>
                        <div className="text-xs text-brand-muted truncate">
                          {detailData.user.email}
                        </div>
                        <div className="mt-1 flex flex-wrap gap-1.5 text-[10px]">
                          <span className="rounded-full bg-brand-primarySoft px-2 py-0.5 font-bold text-brand-primary">
                            แพ็กเกจ: {detailData.resolved.entitlements.effectivePlanNameTh}
                          </span>
                          <span className="rounded-full bg-brand-bg px-2 py-0.5 font-semibold text-brand-muted">
                            CEFR {detailData.user.active_cefr_level} · {detailData.user.total_xp} XP
                          </span>
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setDetailData(null)}
                      className="rounded-xl p-1.5 text-brand-muted hover:bg-brand-bg"
                    >
                      <X className="h-5 w-5" />
                    </button>
                  </div>

                  {/* Current Entitlements */}
                  <div className="grid grid-cols-3 gap-2.5 text-xs">
                    <div className="rounded-2xl border border-brand-border p-3">
                      <div className="text-[11px] text-brand-muted">Premium & AI Frame</div>
                      <div className="mt-1 font-bold text-brand-text">
                        {detailData.resolved.entitlements.hasPremiumRewards ? "✅ เปิดใช้งาน" : "🔒 ล็อก"}
                      </div>
                    </div>
                    <div className="rounded-2xl border border-brand-border p-3">
                      <div className="text-[11px] text-brand-muted">Exam Preparation</div>
                      <div className="mt-1 font-bold text-brand-text">
                        {detailData.resolved.entitlements.hasExamPrep ? "✅ เปิดใช้งาน" : "🔒 ล็อก"}
                      </div>
                    </div>
                    <div className="rounded-2xl border border-brand-border p-3">
                      <div className="text-[11px] text-brand-muted">AI Conversation</div>
                      <div className="mt-1 font-bold text-brand-text">
                        {detailData.resolved.entitlements.hasAiConversation
                          ? `✅ ${detailData.resolved.aiQuotaUsed}/${detailData.resolved.aiQuotaLimit}`
                          : "🔒 ล็อก"}
                      </div>
                    </div>
                  </div>

                  {/* Quick Grant inside Modal */}
                  <div className="rounded-2xl border border-brand-border bg-brand-bg/50 p-3.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="inline-flex items-center gap-1.5 font-bold text-brand-text">
                      <Sparkles className="h-3.5 w-3.5 text-brand-primary" />
                      ให้สิทธิ์ด่วน +30 วัน:
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {(["premium_rewards", "exam_prep", "ai_conversation"] as const).map((code) => (
                        <button
                          key={code}
                          type="button"
                          disabled={busyId !== null}
                          onClick={() =>
                            void runAction(
                              {
                                action: "grant_plan",
                                userId: detailData.user.id,
                                planCode: code,
                                durationDays: 30,
                              },
                              `modal-grant-${code}`,
                              `ให้สิทธิ์ ${getPlanDisplayName(code).th} แก่ ${detailData.user.full_name} แล้ว`,
                              detailData.user.id
                            )
                          }
                          className="rounded-lg border border-brand-border bg-white px-2.5 py-1 text-[11px] font-bold text-brand-primary hover:bg-brand-primarySoft"
                        >
                          + {getPlanDisplayName(code).th}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Grants History */}
                  <div className="space-y-2">
                    <h5 className="text-xs font-bold text-brand-text">
                      ประวัติสิทธิ์แพ็กเกจ ({detailData.resolved.allGrants.length})
                    </h5>
                    {detailData.resolved.allGrants.length === 0 ? (
                      <div className="text-xs text-brand-muted">ยังไม่มีประวัติสิทธิ์แพ็กเกจ</div>
                    ) : (
                      <div className="space-y-2">
                        {detailData.resolved.allGrants.map((g) => (
                          <div
                            key={g.id}
                            className="rounded-xl border border-brand-border p-3 flex flex-wrap items-center justify-between gap-2 text-xs"
                          >
                            <div>
                              <div className="font-bold">
                                {getPlanDisplayName(g.plan_code).th} · ฿{g.amount_thb} ({g.status})
                              </div>
                              <div className="text-[11px] text-brand-muted">
                                {formatDateTh(g.started_at)} → {formatDateTh(g.expires_at)}
                              </div>
                            </div>
                            {(g.status === "active" || g.status === "canceled_pending") && (
                              <div className="flex flex-wrap gap-1.5">
                                <button
                                  type="button"
                                  disabled={busyId !== null}
                                  onClick={() =>
                                    void runAction(
                                      {
                                        action: "extend_grant",
                                        userId: detailData.user.id,
                                        grantId: g.id,
                                        durationDays: 30,
                                      },
                                      `m-ext-${g.id}`,
                                      "ต่ออายุสิทธิ์ +30 วันแล้ว",
                                      detailData.user.id
                                    )
                                  }
                                  className="rounded-lg bg-emerald-50 border border-emerald-200 px-2 py-1 text-[11px] font-bold text-emerald-700"
                                >
                                  +30 วัน
                                </button>
                                <button
                                  type="button"
                                  disabled={busyId !== null}
                                  onClick={() =>
                                    void runAction(
                                      {
                                        action: "cancel_grant",
                                        userId: detailData.user.id,
                                        grantId: g.id,
                                      },
                                      `m-can-${g.id}`,
                                      "ยกเลิกสิทธิ์แล้ว",
                                      detailData.user.id
                                    )
                                  }
                                  className="rounded-lg bg-rose-50 border border-rose-200 px-2 py-1 text-[11px] font-bold text-rose-700"
                                >
                                  ยกเลิก
                                </button>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Orders History */}
                  <div className="space-y-2">
                    <h5 className="text-xs font-bold text-brand-text">
                      ประวัติคำสั่งซื้อและการชำระเงิน ({detailData.orders.length})
                    </h5>
                    {detailData.orders.length === 0 ? (
                      <div className="text-xs text-brand-muted">ยังไม่มีประวัติคำสั่งซื้อ</div>
                    ) : (
                      <div className="space-y-1.5">
                        {detailData.orders.map((ord) => (
                          <div
                            key={ord.id}
                            className="rounded-xl border border-brand-border px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-[11px]"
                          >
                            <div>
                              <span className="font-mono font-bold">{ord.reference_code}</span> ·{" "}
                              {getPlanDisplayName(ord.plan_code).th} · ฿{ord.amount_thb} (
                              {ord.payment_method === "truemoney"
                                ? "TrueMoney Wallet"
                                : ord.payment_method.toUpperCase()}
                              )
                            </div>
                            <div className="flex items-center gap-2">
                              {ord.payment_slip_url && (
                                <button
                                  type="button"
                                  onClick={() => setSlipLightboxOrder(ord)}
                                  className="rounded-md border border-brand-border bg-brand-bg px-2 py-0.5 text-[10px] font-bold text-brand-primary"
                                >
                                  ดูสลิป
                                </button>
                              )}
                              <span className="font-bold">{ord.status}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )
            )}
          </div>
        </div>
      )}

      {/* Slip Inspection Lightbox Modal */}
      {slipLightboxOrder && slipLightboxOrder.payment_slip_url && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-3xl border border-brand-border bg-white p-5 shadow-2xl space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h4 className="text-sm font-bold text-brand-text">
                  สลิปการชำระเงิน · {slipLightboxOrder.reference_code}
                </h4>
                <p className="text-[11px] text-brand-muted">
                  {slipLightboxOrder.user_name || ""} · {getPlanDisplayName(slipLightboxOrder.plan_code).th} (฿
                  {slipLightboxOrder.amount_thb})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSlipLightboxOrder(null)}
                className="rounded-lg p-1 text-brand-muted hover:bg-brand-bg"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="rounded-2xl border border-brand-border bg-brand-bg/50 p-2 flex justify-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={slipLightboxOrder.payment_slip_url}
                alt={`Slip ${slipLightboxOrder.reference_code}`}
                className="max-h-[55vh] rounded-xl object-contain"
              />
            </div>
            {slipLightboxOrder.payment_proof_note && (
              <div className="rounded-xl bg-brand-bg px-3 py-2 text-xs text-brand-text">
                หมายเหตุ/อ้างอิง: <strong>{slipLightboxOrder.payment_proof_note}</strong>
              </div>
            )}
            <div className="flex items-center justify-end gap-2">
              {slipLightboxOrder.status !== "paid" && slipLightboxOrder.status !== "rejected" && (
                <button
                  type="button"
                  disabled={busyId !== null}
                  onClick={async () => {
                    const ord = slipLightboxOrder;
                    await runAction(
                      { action: "approve_order", orderId: ord.id, durationDays: 30 },
                      `lb-app-${ord.id}`,
                      `อนุมัติคำสั่งซื้อ ${ord.reference_code} และเปิดพรีเมี่ยมเรียบร้อยแล้ว`
                    );
                    setSlipLightboxOrder(null);
                  }}
                  className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-700"
                >
                  <Check className="h-3.5 w-3.5" />
                  <span>อนุมัติ & เปิดพรีเมี่ยมทันที</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setSlipLightboxOrder(null)}
                className="rounded-xl border border-brand-border px-3.5 py-2 text-xs font-semibold text-brand-text"
              >
                ปิด
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
