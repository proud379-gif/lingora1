export type UnitTheme = "lime" | "sky" | "pink" | "gold" | "violet";

export interface AdventureVocabItem {
  id: string;
  emoji: string;
  term: string;
  phonetic: string;
  meaningTh: string;
  meaningEn: string;
  exampleTarget: string;
  exampleTh: string;
  exampleEn: string;
  tokens: string[];
}

export interface AdventureStage {
  id: string;
  stageNumber: number;
  emoji: string;
  titleTh: string;
  titleEn: string;
  subtitleTh: string;
  xpReward: number;
  linkedLessonId: string;
  vocab: AdventureVocabItem[];
}

export interface AdventureUnit {
  id: string;
  unitNumber: number;
  emoji: string;
  theme: UnitTheme;
  titleTh: string;
  titleEn: string;
  descTh: string;
  descEn: string;
  stages: AdventureStage[];
}

export interface AdventureLanguageTrack {
  id: string;
  code: string;
  flag: string;
  nameTh: string;
  nameEn: string;
  nativeName: string;
  speechLocale: string;
  accentHex: string;
  units: AdventureUnit[];
  isCustomized?: boolean;
  updatedAt?: string;
}

export type VocabSeedRow = [
  emoji: string,
  term: string,
  phonetic: string,
  meaningTh: string,
  meaningEn: string,
  exampleTarget: string,
  exampleTh: string,
  exampleEn: string,
  tokens: string[],
];

export interface RawStageSeed {
  stageKey: string;
  emoji: string;
  titleTh: string;
  titleEn: string;
  subtitleTh: string;
  xpReward: number;
  linkedLessonNum: number;
  rows: VocabSeedRow[];
}

export interface RawUnitSeed {
  unitNumber: number;
  emoji: string;
  theme: UnitTheme;
  titleTh: string;
  titleEn: string;
  descTh: string;
  descEn: string;
  stages: RawStageSeed[];
}

export interface LanguageTrackSeed {
  id: string;
  code: string;
  flag: string;
  nameTh: string;
  nameEn: string;
  nativeName: string;
  speechLocale: string;
  accentHex: string;
  // Unit 1-7 stage rows in order:
  // u1: [s1, s2, s3], u2: [s1, s2, s3], u3: [s1, s2, s3],
  // u4: [s1, s2, s3], u5: [s1, s2], u6: [s1, s2], u7: [s1, s2]
  units: {
    u1: [VocabSeedRow[], VocabSeedRow[], VocabSeedRow[]];
    u2: [VocabSeedRow[], VocabSeedRow[], VocabSeedRow[]];
    u3: [VocabSeedRow[], VocabSeedRow[], VocabSeedRow[]];
    u4: [VocabSeedRow[], VocabSeedRow[], VocabSeedRow[]];
    u5: [VocabSeedRow[], VocabSeedRow[]];
    u6: [VocabSeedRow[], VocabSeedRow[]];
    u7: [VocabSeedRow[], VocabSeedRow[]];
  };
}

export function buildStageVocab(prefix: string, rows: VocabSeedRow[]): AdventureVocabItem[] {
  return rows.map((row, idx) => ({
    id: `${prefix}-v${idx + 1}`,
    emoji: row[0],
    term: row[1],
    phonetic: row[2],
    meaningTh: row[3],
    meaningEn: row[4],
    exampleTarget: row[5],
    exampleTh: row[6],
    exampleEn: row[7],
    tokens: row[8],
  }));
}

export function buildRichLanguageTrack(seed: LanguageTrackSeed): AdventureLanguageTrack {
  const c = seed.code;
  const { u1, u2, u3, u4, u5, u6, u7 } = seed.units;

  const units: AdventureUnit[] = [
    {
      id: `adv-${c}-u1`,
      unitNumber: 1,
      emoji: "👋",
      theme: "lime",
      titleTh: "Unit 1: การทักทายและมารยาท",
      titleEn: "Unit 1: Greetings & Politeness",
      descTh: "เริ่มต้นทักทาย ขอบคุณ ขอโทษ และแนะนำตัวได้อย่างเป็นมิตรในทุกสถานการณ์",
      descEn: "Greet warmly, thank politely, excuse yourself, and introduce yourself.",
      stages: [
        {
          id: `adv-${c}-u1-s1`,
          stageNumber: 1,
          emoji: "☀️",
          titleTh: "คำทักทายพื้นฐาน",
          titleEn: "Essential Greetings",
          subtitleTh: "คำทักทายเช้า กลางวัน เย็น และการบอกลา",
          xpReward: 15,
          linkedLessonId: `lesson-${c}-1`,
          vocab: buildStageVocab(`adv-${c}-u1-s1`, u1[0]),
        },
        {
          id: `adv-${c}-u1-s2`,
          stageNumber: 2,
          emoji: "🙏",
          titleTh: "ขอบคุณและขอโทษอย่างสุภาพ",
          titleEn: "Thank You & Polite Phrases",
          subtitleTh: "ประโยคแสดงความขอบคุณ ขอโทษ และขออนุญาต",
          xpReward: 20,
          linkedLessonId: `lesson-${c}-1`,
          vocab: buildStageVocab(`adv-${c}-u1-s2`, u1[1]),
        },
        {
          id: `adv-${c}-u1-s3`,
          stageNumber: 3,
          emoji: "🤝",
          titleTh: "แนะนำตัวและถามสารทุกข์สุกดิบ",
          titleEn: "Introductions & Small Talk",
          subtitleTh: "บอกชื่อ สัญชาติ ยินดีที่ได้รู้จัก และถามว่าเป็นอย่างไรบ้าง",
          xpReward: 25,
          linkedLessonId: `lesson-${c}-2`,
          vocab: buildStageVocab(`adv-${c}-u1-s3`, u1[2]),
        },
      ],
    },
    {
      id: `adv-${c}-u2`,
      unitNumber: 2,
      emoji: "🗓️",
      theme: "sky",
      titleTh: "Unit 2: ตัวเลข เวลา และวัน-เดือน",
      titleEn: "Unit 2: Numbers, Time & Dates",
      descTh: "นับเลข 1–10 หลักสิบ-ร้อย บอกเวลา วันในสัปดาห์ และเดือนต่างๆ",
      descEn: "Count numbers, tell the time, and use days and months accurately.",
      stages: [
        {
          id: `adv-${c}-u2-s1`,
          stageNumber: 4,
          emoji: "1️⃣",
          titleTh: "ตัวเลข 1 ถึง 5 และจำนวนน้อย",
          titleEn: "Numbers 1 to 5",
          subtitleTh: "จำเสียงอ่านตัวเลขพื้นฐานและการนับจำนวน",
          xpReward: 20,
          linkedLessonId: `lesson-${c}-2`,
          vocab: buildStageVocab(`adv-${c}-u2-s1`, u2[0]),
        },
        {
          id: `adv-${c}-u2-s2`,
          stageNumber: 5,
          emoji: "🔟",
          titleTh: "ตัวเลข 6 ถึง 10 และหลักสิบ-ร้อย",
          titleEn: "Numbers 6 to 10 & Tens",
          subtitleTh: "ต่อยอดการนับเลขสำหรับการซื้อของและนัดหมาย",
          xpReward: 20,
          linkedLessonId: `lesson-${c}-3`,
          vocab: buildStageVocab(`adv-${c}-u2-s2`, u2[1]),
        },
        {
          id: `adv-${c}-u2-s3`,
          stageNumber: 6,
          emoji: "⏰",
          titleTh: "เวลา วันในสัปดาห์ และเดือน",
          titleEn: "Time, Days & Calendar",
          subtitleTh: "ถามกี่โมง วันนี้ พรุ่งนี้ วันหยุด และเดือนต่างๆ",
          xpReward: 25,
          linkedLessonId: `lesson-${c}-3`,
          vocab: buildStageVocab(`adv-${c}-u2-s3`, u2[2]),
        },
      ],
    },
    {
      id: `adv-${c}-u3`,
      unitNumber: 3,
      emoji: "🍜",
      theme: "pink",
      titleTh: "Unit 3: อาหาร เครื่องดื่ม และสั่งอาหาร",
      titleEn: "Unit 3: Food, Drinks & Ordering",
      descTh: "สั่งเครื่องดื่ม เลือกรสชาติ เมนูอาหารโปรด และเช็กบิลได้อย่างมั่นใจ",
      descEn: "Order drinks, describe taste preferences, and pay politely.",
      stages: [
        {
          id: `adv-${c}-u3-s1`,
          stageNumber: 7,
          emoji: "☕",
          titleTh: "เครื่องดื่มและคาเฟ่ยอดฮิต",
          titleEn: "Drinks & Café Orders",
          subtitleTh: "น้ำเปล่า ชา กาแฟ น้ำผลไม้ ร้อน/เย็น และระดับความหวาน",
          xpReward: 20,
          linkedLessonId: `lesson-${c}-4`,
          vocab: buildStageVocab(`adv-${c}-u3-s1`, u3[0]),
        },
        {
          id: `adv-${c}-u3-s2`,
          stageNumber: 8,
          emoji: "🍱",
          titleTh: "เมนูอาหารและรสชาติ",
          titleEn: "Dishes & Taste Descriptions",
          subtitleTh: "ข้าว ก๋วยเตี๋ยว สลัด อร่อย หวาน เค็ม และไม่เผ็ด",
          xpReward: 25,
          linkedLessonId: `lesson-${c}-4`,
          vocab: buildStageVocab(`adv-${c}-u3-s2`, u3[1]),
        },
        {
          id: `adv-${c}-u3-s3`,
          stageNumber: 9,
          emoji: "🧾",
          titleTh: "จองโต๊ะ สั่งอาหาร และเช็กบิล",
          titleEn: "Ordering & Paying the Bill",
          subtitleTh: "ขอเมนู แนะนำเมนูเด็ด ขอช้อนส้อม และเก็บเงิน",
          xpReward: 30,
          linkedLessonId: `lesson-${c}-5`,
          vocab: buildStageVocab(`adv-${c}-u3-s3`, u3[2]),
        },
      ],
    },
    {
      id: `adv-${c}-u4`,
      unitNumber: 4,
      emoji: "🗺️",
      theme: "gold",
      titleTh: "Unit 4: การเดินทาง ทิศทาง และสถานที่",
      titleEn: "Unit 4: Travel, Directions & Places",
      descTh: "ถามทาง ขึ้นรถไฟ แท็กซี่ สนามบิน โรงแรม และหาสถานที่สำคัญในเมือง",
      descEn: "Ask directions, ride transit, navigate airports, and locate city spots.",
      stages: [
        {
          id: `adv-${c}-u4-s1`,
          stageNumber: 10,
          emoji: "🧭",
          titleTh: "ซ้าย ขวา ตรงไป และถามทาง",
          titleEn: "Left, Right, Straight & Asking",
          subtitleTh: "บอกทิศทาง ใกล้ ไกล อยู่ที่ไหน และมุมถนน",
          xpReward: 25,
          linkedLessonId: `lesson-${c}-3`,
          vocab: buildStageVocab(`adv-${c}-u4-s1`, u4[0]),
        },
        {
          id: `adv-${c}-u4-s2`,
          stageNumber: 11,
          emoji: "🚆",
          titleTh: "ยานพาหนะและการซื้อตั๋ว",
          titleEn: "Transit & Tickets",
          subtitleTh: "รถไฟ รถบัส แท็กซี่ สนามบิน และชานชาลา",
          xpReward: 25,
          linkedLessonId: `lesson-${c}-4`,
          vocab: buildStageVocab(`adv-${c}-u4-s2`, u4[1]),
        },
        {
          id: `adv-${c}-u4-s3`,
          stageNumber: 12,
          emoji: "🏨",
          titleTh: "สถานที่สำคัญและเช็กอินโรงแรม",
          titleEn: "City Places & Hotel Check-In",
          subtitleTh: "โรงแรม โรงพยาบาล ร้านขายยา ธนาคาร และห้องน้ำ",
          xpReward: 30,
          linkedLessonId: `lesson-${c}-5`,
          vocab: buildStageVocab(`adv-${c}-u4-s3`, u4[2]),
        },
      ],
    },
    {
      id: `adv-${c}-u5`,
      unitNumber: 5,
      emoji: "🛍️",
      theme: "violet",
      titleTh: "Unit 5: การช้อปปิ้ง ราคา และต่อรอง",
      titleEn: "Unit 5: Shopping, Prices & Bargaining",
      descTh: "ถามราคา เลือกสี-ไซส์ ลองสินค้า และต่อรองราคาหรือขอลดอย่างเป็นธรรมชาติ",
      descEn: "Ask prices, pick colors and sizes, try items on, and negotiate.",
      stages: [
        {
          id: `adv-${c}-u5-s1`,
          stageNumber: 13,
          emoji: "👕",
          titleTh: "เลือกสี ขนาด และลองสินค้า",
          titleEn: "Sizes, Colors & Trying On",
          subtitleTh: "ใหญ่ เล็ก พอดี ขอลองใส่ และมีสีอื่นไหม",
          xpReward: 25,
          linkedLessonId: `lesson-${c}-4`,
          vocab: buildStageVocab(`adv-${c}-u5-s1`, u5[0]),
        },
        {
          id: `adv-${c}-u5-s2`,
          stageNumber: 14,
          emoji: "💳",
          titleTh: "ถามราคา ต่อรอง และจ่ายเงิน",
          titleEn: "Prices, Discounts & Checkout",
          subtitleTh: "แพง ถูก ลดได้ไหม เงินสด บัตรเครดิต และใบเสร็จ",
          xpReward: 30,
          linkedLessonId: `lesson-${c}-5`,
          vocab: buildStageVocab(`adv-${c}-u5-s2`, u5[1]),
        },
      ],
    },
    {
      id: `adv-${c}-u6`,
      unitNumber: 6,
      emoji: "💛",
      theme: "lime",
      titleTh: "Unit 6: อารมณ์ ความรู้สึก และคำถามยอดฮิต",
      titleEn: "Unit 6: Emotions & Essential Questions",
      descTh: "บอกความรู้สึก ดีใจ เหนื่อย ตื่นเต้น พร้อมคำถามที่ใช้บ่อยในทุกวัน",
      descEn: "Express feelings naturally and ask essential everyday questions.",
      stages: [
        {
          id: `adv-${c}-u6-s1`,
          stageNumber: 15,
          emoji: "😊",
          titleTh: "ความรู้สึกและสภาพร่างกาย",
          titleEn: "Feelings & Everyday States",
          subtitleTh: "มีความสุข เหนื่อย หิว ง่วง กังวล และตื่นเต้น",
          xpReward: 25,
          linkedLessonId: `lesson-${c}-5`,
          vocab: buildStageVocab(`adv-${c}-u6-s1`, u6[0]),
        },
        {
          id: `adv-${c}-u6-s2`,
          stageNumber: 16,
          emoji: "❓",
          titleTh: "คำถามยอดฮิต ใคร อะไร ที่ไหน เมื่อไร",
          titleEn: "Essential Everyday Questions",
          subtitleTh: "คืออะไร ทำไม เกิดอะไรขึ้น ช่วยได้ไหม และพูดช้าลงหน่อย",
          xpReward: 30,
          linkedLessonId: `lesson-${c}-5`,
          vocab: buildStageVocab(`adv-${c}-u6-s2`, u6[1]),
        },
      ],
    },
    {
      id: `adv-${c}-u7`,
      unitNumber: 7,
      emoji: "💬",
      theme: "sky",
      titleTh: "Unit 7: บทสนทนาสั้น ๆ ในชีวิตจริง",
      titleEn: "Unit 7: Real-Life Short Conversations",
      descTh: "ฝึกโต้ตอบในสถานการณ์จริง นัดเพื่อน งานอดิเรก ขอความช่วยเหลือ และท่องเที่ยว",
      descEn: "Hold natural short conversations for plans, hobbies, and help.",
      stages: [
        {
          id: `adv-${c}-u7-s1`,
          stageNumber: 17,
          emoji: "🎉",
          titleTh: "ชวนเพื่อน งานอดิเรก และสุดสัปดาห์",
          titleEn: "Making Plans & Hobbies",
          subtitleTh: "ว่างไหม ชอบทำอะไร ไปดูหนัง ดื่มกาแฟ และเจอกันกี่โมง",
          xpReward: 30,
          linkedLessonId: `lesson-${c}-6`,
          vocab: buildStageVocab(`adv-${c}-u7-s1`, u7[0]),
        },
        {
          id: `adv-${c}-u7-s2`,
          stageNumber: 18,
          emoji: "🆘",
          titleTh: "สื่อสารเมื่อท่องเที่ยวและขอความช่วยเหลือ",
          titleEn: "Travel Help & Everyday Problem-Solving",
          subtitleTh: "ช่วยถ่ายรูปให้หน่อย ขอ Wi-Fi หลงทาง และขอบคุณมากจริงๆ",
          xpReward: 35,
          linkedLessonId: `lesson-${c}-6`,
          vocab: buildStageVocab(`adv-${c}-u7-s2`, u7[1]),
        },
      ],
    },
  ];

  return {
    id: seed.id,
    code: seed.code,
    flag: seed.flag,
    nameTh: seed.nameTh,
    nameEn: seed.nameEn,
    nativeName: seed.nativeName,
    speechLocale: seed.speechLocale,
    accentHex: seed.accentHex,
    units,
  };
}
