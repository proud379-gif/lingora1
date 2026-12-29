export type SubscriptionPlanCode =
  | "free"
  | "premium_rewards"
  | "exam_prep"
  | "ai_conversation"
  | "pro_monthly"
  | "pro_yearly";

export type CanonicalPaidPlanCode =
  | "premium_rewards"
  | "exam_prep"
  | "ai_conversation";

export interface SubscriptionEntitlements {
  effectivePlanCode: SubscriptionPlanCode;
  effectivePlanNameTh: string;
  effectivePlanNameEn: string;
  hasPremiumRewards: boolean;
  hasExamPrep: boolean;
  hasAiConversation: boolean;
  aiMonthlyQuota: number;
  aiFrameMonthlyQuota: number;
  isPaid: boolean;
}

export interface PlanDefinition {
  code: CanonicalPaidPlanCode;
  nameTh: string;
  nameEn: string;
  priceThb: number;
  intervalDays: number;
  taglineTh: string;
  badgeText: string;
  accentHex: string;
  popular?: boolean;
  featuresTh: string[];
  aiMonthlyQuota: number;
}

export const AI_CONVERSATION_MONTHLY_QUOTA = 200;

export function getAiFrameMonthlyQuota(planCode: SubscriptionPlanCode | string | null | undefined): number {
  switch (planCode) {
    case "ai_conversation":
    case "pro_monthly":
    case "pro_yearly":
      return 30;
    case "premium_rewards":
      return 10;
    default:
      return 0;
  }
}

export const PAID_PLANS: Record<CanonicalPaidPlanCode, PlanDefinition> = {
  premium_rewards: {
    code: "premium_rewards",
    nameTh: "Premium Rewards",
    nameEn: "Premium Rewards",
    priceThb: 39,
    intervalDays: 30,
    taglineTh: "ตกแต่งโปรไฟล์ให้โดดเด่นไม่ซ้ำใคร พร้อมกรอบ ป้าย และธีมเฉพาะสมาชิก",
    badgeText: "คุ้มค่าเริ่มต้น",
    accentHex: "#F59E0B",
    featuresTh: [
      "กรอบโปรไฟล์พิเศษ (Gold Crown, Aurora Violet, Neon Mint, Sakura Pink)",
      "ป้ายสมาชิก Premium แสดงหน้า Profile, Leaderboard และแถบผู้ใช้",
      "ธีมและสีโปรไฟล์พิเศษ 4 สไตล์",
      "เหรียญและของตกแต่งเฉพาะสมาชิก",
    ],
    aiMonthlyQuota: 0,
  },
  exam_prep: {
    code: "exam_prep",
    nameTh: "Exam Preparation",
    nameEn: "Exam Preparation",
    priceThb: 99,
    intervalDays: 30,
    taglineTh: "เตรียมสอบภาษา CEFR ครบ 8 ภาษา พร้อมจับเวลา เฉลยละเอียด และวิเคราะห์จุดอ่อน",
    badgeText: "สายเตรียมสอบ",
    accentHex: "#4263EB",
    featuresTh: [
      "ห้องจำลองข้อสอบภาษา 8 ภาษา (A1–C2)",
      "ระบบจับเวลาทำข้อสอบเหมือนสนามสอบจริง",
      "เฉลยพร้อมคำอธิบายอย่างละเอียดทุกข้อ",
      "วิเคราะห์คะแนนและจุดอ่อนแยกหมวดทักษะ",
      "บันทึกประวัติผลสอบย้อนหลังและเทียบพัฒนาการ",
    ],
    aiMonthlyQuota: 0,
  },
  ai_conversation: {
    code: "ai_conversation",
    nameTh: "AI Conversation",
    nameEn: "AI Conversation",
    priceThb: 199,
    intervalDays: 30,
    taglineTh: "ฝึกสนทนากับ AI หลายภาษาแบบจำลองสถานการณ์จริง พร้อมรวมทุกสิทธิ์ของแพ็กเกจอื่นทั้งหมด",
    badgeText: "ครบจบทุกสิทธิ์ · แนะนำ",
    accentHex: "#7257E8",
    popular: true,
    featuresTh: [
      "ระบบสนทนากับ AI ได้ทั้ง 8 ภาษา",
      "สถานการณ์จำลอง: สนามบิน, ร้านอาหาร, โรงเรียน, สัมภาษณ์งาน, โรงแรม, คลินิก",
      "วิเคราะห์ข้อผิดพลาดในการสนทนาแบบเรียลไทม์",
      "แนะนำประโยคและคำศัพท์ที่เหมาะสมพร้อมปุ่มฟังเสียง",
      `โควตาฝึกสนทนา ${AI_CONVERSATION_MONTHLY_QUOTA} ข้อความ/เดือน`,
      "รวมสิทธิประโยชน์ของ Premium Rewards และ Exam Preparation ทั้งหมด",
    ],
    aiMonthlyQuota: AI_CONVERSATION_MONTHLY_QUOTA,
  },
};

export const PLAN_LIST: PlanDefinition[] = [
  PAID_PLANS.premium_rewards,
  PAID_PLANS.exam_prep,
  PAID_PLANS.ai_conversation,
];

export const PLAN_PRIORITY: Record<SubscriptionPlanCode, number> = {
  free: 0,
  premium_rewards: 1,
  exam_prep: 2,
  ai_conversation: 3,
  pro_monthly: 3,
  pro_yearly: 3,
};

export function getPlanDisplayName(code: string | null | undefined): {
  th: string;
  en: string;
  priceThb: number;
} {
  switch (code) {
    case "premium_rewards":
      return { th: "Premium Rewards", en: "Premium Rewards", priceThb: 39 };
    case "exam_prep":
      return { th: "Exam Preparation", en: "Exam Preparation", priceThb: 99 };
    case "ai_conversation":
      return { th: "AI Conversation", en: "AI Conversation", priceThb: 199 };
    case "pro_monthly":
      return { th: "Lingora Pro (รายเดือน)", en: "Lingora Pro Monthly", priceThb: 199 };
    case "pro_yearly":
      return { th: "Lingora Pro (รายปี)", en: "Lingora Pro Yearly", priceThb: 199 };
    default:
      return { th: "Free", en: "Free", priceThb: 0 };
  }
}

export function entitlementsForPlans(activePlanCodes: SubscriptionPlanCode[]): SubscriptionEntitlements {
  const validCodes = activePlanCodes.filter((c) => c !== "free");
  if (validCodes.length === 0) {
    return {
      effectivePlanCode: "free",
      effectivePlanNameTh: "Free",
      effectivePlanNameEn: "Free",
      hasPremiumRewards: false,
      hasExamPrep: false,
      hasAiConversation: false,
      aiMonthlyQuota: 0,
      aiFrameMonthlyQuota: 0,
      isPaid: false,
    };
  }

  let topCode: SubscriptionPlanCode = validCodes[0];
  for (const c of validCodes) {
    if ((PLAN_PRIORITY[c] ?? 0) > (PLAN_PRIORITY[topCode] ?? 0)) {
      topCode = c;
    }
  }

  const hasAiConversation = validCodes.some(
    (c) => c === "ai_conversation" || c === "pro_monthly" || c === "pro_yearly"
  );
  const hasPremiumRewards =
    hasAiConversation || validCodes.includes("premium_rewards");
  const hasExamPrep =
    hasAiConversation || validCodes.includes("exam_prep");

  const meta = getPlanDisplayName(topCode);
  const aiFrameMonthlyQuota = hasAiConversation
    ? getAiFrameMonthlyQuota("ai_conversation")
    : hasPremiumRewards
    ? getAiFrameMonthlyQuota("premium_rewards")
    : 0;
  return {
    effectivePlanCode: topCode,
    effectivePlanNameTh: meta.th,
    effectivePlanNameEn: meta.en,
    hasPremiumRewards,
    hasExamPrep,
    hasAiConversation,
    aiMonthlyQuota: hasAiConversation ? AI_CONVERSATION_MONTHLY_QUOTA : 0,
    aiFrameMonthlyQuota,
    isPaid: true,
  };
}

// Premium Rewards Cosmetics Catalog
export interface ProfileFrameOption {
  id: string;
  labelTh: string;
  ringClass: string;
  badgeIcon: string;
  requiresPremium: boolean;
}

export interface ProfileThemeOption {
  id: string;
  labelTh: string;
  bannerGradient: string;
  accentText: string;
  borderClass: string;
  requiresPremium: boolean;
}

export interface SubscriberMedalOption {
  id: string;
  labelTh: string;
  emoji: string;
  descriptionTh: string;
  requiresPremium: boolean;
}

export const PROFILE_FRAMES: ProfileFrameOption[] = [
  {
    id: "none",
    labelTh: "มาตรฐาน (ฟรี)",
    ringClass: "border-2 border-white ring-1 ring-brand-border",
    badgeIcon: "",
    requiresPremium: false,
  },
  {
    id: "basic_sky",
    labelTh: "ขอบฟ้าสดใส (ฟรี)",
    ringClass: "border-[3px] border-white ring-2 ring-[#38BDF8] shadow-sm",
    badgeIcon: "💧",
    requiresPremium: false,
  },
  {
    id: "basic_emerald",
    labelTh: "เขียวมรกตพื้นฐาน (ฟรี)",
    ringClass: "border-[3px] border-white ring-2 ring-[#34D399] shadow-sm",
    badgeIcon: "🌿",
    requiresPremium: false,
  },
  {
    id: "gold_crown",
    labelTh: "มงกุฎทองคำ (Gold Crown)",
    ringClass:
      "border-[3px] border-white ring-[3px] ring-[#F59E0B] shadow-[0_0_16px_rgba(245,158,11,0.4)]",
    badgeIcon: "👑",
    requiresPremium: true,
  },
  {
    id: "aurora_violet",
    labelTh: "แสงเหนือม่วง (Aurora Violet)",
    ringClass:
      "border-[3px] border-white ring-[3px] ring-[#7C3AED] shadow-[0_0_16px_rgba(124,58,237,0.38)]",
    badgeIcon: "✨",
    requiresPremium: true,
  },
  {
    id: "neon_mint",
    labelTh: "เขียวมิ้นต์นีออน (Neon Mint)",
    ringClass:
      "border-[3px] border-white ring-[3px] ring-[#10B981] shadow-[0_0_16px_rgba(16,185,129,0.35)]",
    badgeIcon: "💎",
    requiresPremium: true,
  },
  {
    id: "sakura_pink",
    labelTh: "ซากุระชมพู (Sakura Blossom)",
    ringClass:
      "border-[3px] border-white ring-[3px] ring-[#EC4899] shadow-[0_0_16px_rgba(236,72,153,0.38)]",
    badgeIcon: "🌸",
    requiresPremium: true,
  },
];

export const PROFILE_THEMES: ProfileThemeOption[] = [
  {
    id: "default",
    labelTh: "คลาสสิก (ฟรี)",
    bannerGradient: "bg-white",
    accentText: "text-brand-primary",
    borderClass: "border-brand-border",
    requiresPremium: false,
  },
  {
    id: "royal_indigo",
    labelTh: "Royal Indigo Premium",
    bannerGradient: "bg-gradient-to-r from-[#EEF2FF] via-[#F3E8FF] to-[#FCE7F3]",
    accentText: "text-[#5B21B6]",
    borderClass: "border-[#C4B5FD]",
    requiresPremium: true,
  },
  {
    id: "golden_hour",
    labelTh: "Golden VIP Lounge",
    bannerGradient: "bg-gradient-to-r from-[#FFFBEB] via-[#FEF3C7] to-[#FFEDD5]",
    accentText: "text-[#B45309]",
    borderClass: "border-[#FCD34D]",
    requiresPremium: true,
  },
  {
    id: "emerald_studio",
    labelTh: "Emerald Sanctuary",
    bannerGradient: "bg-gradient-to-r from-[#ECFDF5] via-[#E0F2FE] to-[#EEF2FF]",
    accentText: "text-[#047857]",
    borderClass: "border-[#6EE7B7]",
    requiresPremium: true,
  },
  {
    id: "sakura_blossom",
    labelTh: "Sakura Horizon",
    bannerGradient: "bg-gradient-to-r from-[#FDF2F8] via-[#FCE7F3] to-[#EDE9FE]",
    accentText: "text-[#BE185D]",
    borderClass: "border-[#F9A8D4]",
    requiresPremium: true,
  },
];

export const SUBSCRIBER_MEDALS: SubscriberMedalOption[] = [
  {
    id: "none",
    labelTh: "ไม่แสดงเหรียญ",
    emoji: "",
    descriptionTh: "ใช้โปรไฟล์แบบเรียบง่าย",
    requiresPremium: false,
  },
  {
    id: "medal_vip_crown",
    labelTh: "เหรียญผู้สนับสนุน VIP",
    emoji: "🏅",
    descriptionTh: "สำหรับสมาชิก Premium Rewards & AI Conversation",
    requiresPremium: true,
  },
  {
    id: "medal_polyglot_star",
    labelTh: "ดาวจอมปราชญ์ 8 ภาษา",
    emoji: "🌟",
    descriptionTh: "สัญลักษณ์นักเรียนรู้รอบด้าน",
    requiresPremium: true,
  },
  {
    id: "medal_diamond_club",
    labelTh: "เพชรแห่ง Lingora",
    emoji: "💠",
    descriptionTh: "ของตกแต่งระดับพิเศษเฉพาะสมาชิก",
    requiresPremium: true,
  },
];

export function getFrameOption(frameId: string | null | undefined): ProfileFrameOption {
  return PROFILE_FRAMES.find((f) => f.id === frameId) || PROFILE_FRAMES[0];
}

export function getThemeOption(themeId: string | null | undefined): ProfileThemeOption {
  return PROFILE_THEMES.find((t) => t.id === themeId) || PROFILE_THEMES[0];
}

export function getMedalOption(medalId: string | null | undefined): SubscriberMedalOption {
  return SUBSCRIBER_MEDALS.find((m) => m.id === medalId) || SUBSCRIBER_MEDALS[0];
}
