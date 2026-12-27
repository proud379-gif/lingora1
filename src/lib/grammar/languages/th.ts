import type { GrammarTopic } from "../types";

export const GRAMMAR_TH_TOPICS: GrammarTopic[] = [
  {
    id: "gr-th-a1-classifiers",
    languageCode: "th",
    level: "A1",
    category: "particles_articles",
    order: 1,
    title: "Thai Classifiers (ลักษณะนาม)",
    titleTh: "การใช้ลักษณะนามพื้นฐานภาษาไทย",
    summaryTh: "เรียงลำดับ คำนาม + จำนวน + ลักษณะนาม ให้เป็นธรรมชาติและถูกต้อง",
    summaryEn: "Mastering Thailand's noun + number + classifier structure.",
    explanationTh:
      "ภาษาไทยเรียงคำเมื่อระบุจำนวนเป็น **[คำนาม] + [ตัวเลข] + [ลักษณะนาม]** และใช้คำชี้เฉพาะอย่าง นี้ / นั้น / ไหน ต่อท้ายลักษณะนาม เช่น กาแฟสองแก้ว, แมวตัวนี้",
    explanationEn:
      "Thai places numbers and classifiers after the noun: Noun + Number + Classifier. Demonstratives (นี้/นั้น) also follow the classifier.",
    structure: "[คำนาม] + [จำนวน] + [ลักษณะนาม] (+ นี้/นั้น)",
    usageRulesTh: [
      "คน (บุคคล) · ตัว (สัตว์/เสื้อผ้า/เก้าอี้) · เล่ม (หนังสือ) · คัน (รถ/ร่ม) · แก้ว/ขวด (เครื่องดื่ม)",
      "ถ้าจำนวนเป็น 'หนึ่ง' มักวางไว้หลังลักษณะนามในภาษาพูด (กาแฟแก้วหนึ่ง)",
    ],
    usageRulesEn: [
      "Memorize core pairs: คน (people), ตัว (animals/shirts), เล่ม (books), คัน (vehicles/umbrellas).",
      "'One' often follows the classifier in casual Thai.",
    ],
    examples: [
      { target: "ฉันมีหนังสือสามเล่ม", reading: "ฉัน-มี-หนัง-สือ-สาม-เล่ม", meaningTh: "ฉันมีหนังสือสามเล่ม", meaningEn: "I have three books." },
      { target: "ขอกาแฟเย็นสองแก้วครับ", reading: "ขอ-กา-แฟ-เย็น-สอง-แก้ว-ครับ", meaningTh: "ขอกาแฟเย็นสองแก้วครับ", meaningEn: "Two iced coffees, please." },
      { target: "แมวตัวนี้น่ารักมาก", reading: "แมว-ตัว-นี้-น่า-รัก-มาก", meaningTh: "แมวตัวนี้น่ารักมาก", meaningEn: "This cat is very cute." },
    ],
    commonMistakes: [
      { wrong: "สามหนังสือ", right: "หนังสือสามเล่ม", reasonTh: "ต้องเรียงคำนามขึ้นก่อนตามด้วยตัวเลขและลักษณะนาม", reasonEn: "Always put Noun + Number + Classifier." },
      { wrong: "รถสองตัว", right: "รถสองคัน", reasonTh: "รถใช้ลักษณะนามว่า 'คัน' ไม่ใช่ 'ตัว'", reasonEn: "Vehicles use the classifier คัน." },
    ],
    exercises: [
      { id: "gr-th-a1-1", kind: "mcq", promptTh: "เลือกลักษณะนามของ 'ร่ม': ฉันซื้อร่มสอง___", promptEn: "Choose the classifier for umbrella:", options: ["เล่ม", "คัน", "ตัว", "ใบ"], correctAnswer: "คัน", hintTh: "ใช้เดียวกับรถยนต์และจักรยาน", explanationTh: "ร่มใช้ลักษณะนาม 'คัน'", explanationEn: "Umbrellas use คัน." },
      { id: "gr-th-a1-2", kind: "mcq", promptTh: "ข้อใดเรียงลำดับได้ถูกต้องตามหลักภาษาไทย", promptEn: "Choose the natural Thai word order:", options: ["สองกาแฟแก้ว", "กาแฟแก้วสอง", "กาแฟสองแก้ว", "แก้วสองกาแฟ"], correctAnswer: "กาแฟสองแก้ว", hintTh: "คำนาม + ตัวเลข + ลักษณะนาม", explanationTh: "กาแฟ (นาม) + สอง (จำนวน) + แก้ว (ลักษณะนาม)", explanationEn: "Noun + Number + Classifier." },
      { id: "gr-th-a1-3", kind: "fill", promptTh: "เติมลักษณะนามของ 'หนังสือ': ยืมหนังสือสี่___", promptEn: "Fill the classifier for book:", correctAnswer: "เล่ม", hintTh: "ของที่มีหน้ากระดาษเย็บเป็นชุด", explanationTh: "หนังสือใช้ลักษณะนาม 'เล่ม'", explanationEn: "Books take เล่ม." },
    ],
    xpReward: 25,
  },
  {
    id: "gr-th-a2-aspect-markers",
    languageCode: "th",
    level: "A2",
    category: "tenses_aspect",
    order: 2,
    title: "Aspect Words: กำลัง / แล้ว / เคย / จะ",
    titleTh: "คำบอกกาลเวลา: กำลัง, จะ, แล้ว และ เคย",
    summaryTh: "บอกอดีต ปัจจุบัน อนาคต และประสบการณ์โดยไม่ต้องผันคำกริยา",
    summaryEn: "Expressing continuous, future, completed, and experiential meaning effortlessly.",
    explanationTh:
      "ภาษาไทยไม่ผันกริยา แต่เติมคำบอกเวลาแทน: **กำลัง...อยู่** (กำลังทำ) · **จะ** (อนาคต) · **แล้ว** (เสร็จสิ้น/เปลี่ยนสถานะ) · **เคย** (มีประสบการณ์ในอดีต)",
    explanationEn:
      "Thai keeps verbs invariable and adds markers: กำลัง...อยู่ (ongoing), จะ (future), แล้ว (completed/already), and เคย (experienced before).",
    structure: "กำลัง + V (+ อยู่)  |  จะ + V  |  V + แล้ว  |  เคย + V",
    usageRulesTh: [
      "ปฏิเสธของ เคย คือ ไม่เคย · ปฏิเสธของ แล้ว คือ ยังไม่...",
      "กำลัง วางหน้ากริยา และนิยมปิดด้วย อยู่ เมื่อเน้นความต่อเนื่อง",
    ],
    usageRulesEn: [
      "Negate เคย with ไม่เคย and แล้ว with ยังไม่.",
      "Place กำลัง before the verb and optional อยู่ at the end.",
    ],
    examples: [
      { target: "เขากำลังประชุมอยู่", reading: "เขา-กำ-ลัง-ประ-ชุม-อยู่", meaningTh: "เขากำลังประชุมอยู่", meaningEn: "He is currently in a meeting." },
      { target: "ฉันเคยไปเชียงใหม่สามครั้ง", reading: "ฉัน-เคย-ไป-เชียง-ใหม่-สาม-ครั้ง", meaningTh: "ฉันเคยไปเชียงใหม่สามครั้ง", meaningEn: "I have been to Chiang Mai three times." },
      { target: "พรุ่งนี้เราจะออกเดินทางแต่เช้า", reading: "พรุ่ง-นี้-เรา-จะ-ออก-เดิน-ทาง-แต่-เช้า", meaningTh: "พรุ่งนี้เราจะออกเดินทางแต่เช้า", meaningEn: "We will depart early tomorrow." },
    ],
    commonMistakes: [
      { wrong: "ฉันไม่ไปแล้ว (เมื่อหมายถึงยังไม่เคยไป)", right: "ฉันยังไม่เคยไป", reasonTh: "ไม่...แล้ว หมายถึง 'เลิกทำแล้ว' ส่วน 'ยังไม่เคย' ใช้ ยังไม่เคย", reasonEn: "ไม่...แล้ว means 'no longer'; use ยังไม่เคย for 'not yet ever'." },
      { wrong: "ฉันแล้วกินข้าว", right: "ฉันกินข้าวแล้ว", reasonTh: "คำว่า แล้ว ต้องวางไว้ท้ายกริยาหรือกรรม", reasonEn: "Place แล้ว after the verb phrase." },
    ],
    exercises: [
      { id: "gr-th-a2-1", kind: "mcq", promptTh: "ต้องการบอกว่า 'ฉันยังไม่เคยลองอาหารนี้' ควรใช้คำใด", promptEn: "Choose the right phrase for 'have never tried':", options: ["ไม่เคยลอง", "กำลังลอง", "ลองแล้ว", "จะลอง"], correctAnswer: "ไม่เคยลอง", hintTh: "ปฏิเสธประสบการณ์ในอดีต", explanationTh: "ไม่เคย + กริยา = ยังไม่เคยทำ", explanationEn: "ไม่เคย expresses lack of experience." },
      { id: "gr-th-a2-2", kind: "mcq", promptTh: "ตำแหน่งใดวางคำว่า 'แล้ว' ได้ถูกต้อง", promptEn: "Where does แล้ว go?", options: ["แล้วฉันทำงานเสร็จ", "ฉันแล้วทำงานเสร็จ", "ฉันทำงานเสร็จแล้ว", "ฉันกำลังแล้วทำงาน"], correctAnswer: "ฉันทำงานเสร็จแล้ว", hintTh: "วางท้ายประโยคหรือหลังส่วนกรรม/ผล", explanationTh: "ทำงานเสร็จแล้ว = ทำเสร็จเรียบร้อย", explanationEn: "แล้ว comes at the end of the clause." },
      { id: "gr-th-a2-3", kind: "fill", promptTh: "เติมคำบอกอนาคต: เย็นนี้ฉัน___ไปออกกำลังกาย", promptEn: "Fill future marker:", correctAnswer: "จะ", hintTh: "หนึ่งพยางค์วางหน้ากริยา", explanationTh: "ใช้ 'จะ' เพื่อบอกแผนการในอนาคต", explanationEn: "จะ marks future intention." },
    ],
    xpReward: 30,
  },
  {
    id: "gr-th-b1-passive-thuuk",
    languageCode: "th",
    level: "B1",
    category: "clauses_connectors",
    order: 3,
    title: "Passive: ถูก vs. ได้รับ",
    titleTh: "ความแตกต่างระหว่าง ถูก และ ได้รับ (กรรมวาจกไทย)",
    summaryTh: "แยกน้ำเสียงเชิงลบ/กลางของ 'ถูก' ออกจากเชิงบวกของ 'ได้รับ'",
    summaryEn: "Using ถูก for negative/neutral passive events vs. ได้รับ for positive ones.",
    explanationTh:
      "ภาษาไทยมีรูปกรรมวาจกที่แฝงน้ำเสียงชัดเจน: **ถูก** ใช้กับเหตุการณ์เชิงลบหรือกลาง (ถูกตำหนิ, ถูกชน, ถูกยกเลิก) ส่วน **ได้รับ** ใช้กับเรื่องดีหรือเกียรติยศ (ได้รับรางวัล, ได้รับคำชม, ได้รับเลือก)",
    explanationEn:
      "Thai passive markers carry polarity: ถูก typically conveys adverse or neutral events, whereas ได้รับ conveys favorable or honored outcomes.",
    structure: "เชิงลบ/กลาง: S + ถูก (+ ผู้ทำ) + V  |  เชิงบวก: S + ได้รับ (+ คำนามเชิงบวก)",
    usageRulesTh: [
      "หลีกเลี่ยงการใช้ 'ถูก' กับเรื่องน่ายินดี เช่น 'ถูกรางวัล' (ยกเว้นสำนวนถูกลอตเตอรี่)",
      "ในงานเขียนทางการ นิยมใช้ 'ได้รับ' หรือ 'ได้รับการ...' เพื่อความสุภาพ",
    ],
    usageRulesEn: [
      "Reserve ถูก for adverse events (exception: idiom ถูกลอตเตอรี่).",
      "Use ได้รับ / ได้รับการ for formal positive recognition.",
    ],
    examples: [
      { target: "เที่ยวบินถูกเลื่อนเนื่องจากฝนตกหนัก", reading: "เที่ยว-บิน-ถูก-เลื่อน-เนื่อง-จาก-ฝน-ตก-หนัก", meaningTh: "เที่ยวบินถูกเลื่อนเนื่องจากฝนตกหนัก", meaningEn: "Adverse passive using ถูก." },
      { target: "เธอได้รับรางวัลพนักงานดีเด่น", reading: "เธอ-ได้-รับ-ราง-วัล-พะ-นัก-งาน-ดี-เด่น", meaningTh: "เธอได้รับรางวัลพนักงานดีเด่น", meaningEn: "Positive passive using ได้รับ." },
      { target: "ข้อเสนอนี้ได้รับการอนุมัติแล้ว", reading: "ข้อ-สะ-เหนอ-นี้-ได้-รับ-การ-อะ-นุ-มัด-แล้ว", meaningTh: "ข้อเสนอนี้ได้รับการอนุมัติแล้ว", meaningEn: "Formal approval using ได้รับการ." },
    ],
    commonMistakes: [
      { wrong: "เขาถูกชมจากหัวหน้า", right: "เขาได้รับคำชมจากหัวหน้า", reasonTh: "คำชมเป็นเรื่องดี ควรใช้ ได้รับคำชม", reasonEn: "Use ได้รับคำชม for praise." },
      { wrong: "ฉันได้รับปรับเงิน", right: "ฉันถูกปรับเงิน", reasonTh: "การถูกปรับเป็นเรื่องเชิงลบ จึงควรใช้ ถูก", reasonEn: "Use ถูก for penalties." },
    ],
    exercises: [
      { id: "gr-th-b1-1", kind: "mcq", promptTh: "ข้อเสนอของทีม___อนุมัติจากผู้บริหาร", promptEn: "Choose the formal positive passive:", options: ["ถูก", "ได้รับการ", "โดน", "ไม่ถูก"], correctAnswer: "ได้รับการ", hintTh: "การอนุมัติเป็นผลเชิงบวกและเป็นทางการ", explanationTh: "ได้รับการ + อนุมัติ ใช้กับเรื่องทางการเชิงบวก", explanationEn: "ได้รับการ suits formal positive events." },
      { id: "gr-th-b1-2", kind: "mcq", promptTh: "ข้อใดใช้คำว่า 'ถูก' ได้เหมาะสมที่สุด", promptEn: "Select the most natural sentence using ถูก:", options: ["เขาถูกคำชม", "เขาถูกเลื่อนตำแหน่งเป็นรางวัล", "รถถูกชนเมื่อเช้า", "เธอถูกทุนการศึกษา"], correctAnswer: "รถถูกชนเมื่อเช้า", hintTh: "เหตุการณ์เชิงลบ", explanationTh: "รถถูกชน เป็นเหตุการณ์ไม่พึงประสงค์", explanationEn: "被/ถูก fits adverse events like collisions." },
      { id: "gr-th-b1-3", kind: "fill", promptTh: "เติมคำเชื่อมกรรมวาจกเชิงบวก: นักเรียนคนนั้น___ทุนไปเรียนต่อ", promptEn: "Fill the positive marker (2 syllables):", correctAnswer: "ได้รับ", hintTh: "ใช้กับเรื่องน่ายินดีและเกียรติยศ", explanationTh: "ได้รับทุน = received a scholarship", explanationEn: "Use ได้รับ for positive outcomes." },
    ],
    xpReward: 35,
  },
  {
    id: "gr-th-b2-connectors",
    languageCode: "th",
    level: "B2",
    category: "clauses_connectors",
    order: 4,
    title: "Formal Connectors (เนื่องจาก / แม้ว่า / ดังนั้น)",
    titleTh: "คำเชื่อมทางการและการคุมระดับภาษาไทย",
    summaryTh: "เชื่อมเหตุ ผล และความขัดแย้งอย่างเป็นระบบในการเขียนรายงาน",
    summaryEn: "Connecting causes, concessions, and conclusions cleanly in formal Thai prose.",
    explanationTh:
      "ภาษาเขียนระดับ B2 ต้องเลือกคำเชื่อมให้ตรงหน้าที่และระดับภาษา: **เนื่องจาก...จึง...** (เหตุ–ผลทางการ), **แม้ว่า...แต่ก็...** (ขัดแย้ง), **อย่างไรก็ตาม** (เปิดประโยคใหม่เพื่อหักมุม)",
    explanationEn:
      "Maintain formal register with paired connectors: เนื่องจาก...จึง... (because...therefore), แม้ว่า...แต่ก็... (although...yet), and อย่างไรก็ตาม (however).",
    structure: "เนื่องจาก + [เหตุ], + S + จึง + [ผล]  |  แม้ว่า + A, + แต่ก็ + B",
    usageRulesTh: [
      "ไม่ควรใช้คำเชื่อมซ้อนความหมายเกินจำเป็น (เช่น ✗ เพราะว่า...เนื่องจาก...)",
      "ในภาษาเขียนควรใช้ 'จึง' หรือ 'ดังนั้น' แทน 'เลย' ที่เป็นภาษาพูด",
    ],
    usageRulesEn: [
      "Avoid doubling synonymous connectors in one clause.",
      "Replace spoken เลย with formal จึง/ดังนั้น in reports.",
    ],
    examples: [
      { target: "เนื่องจากเวลาจำกัด ทีมจึงปรับลำดับความสำคัญใหม่", reading: "เนื่อง-จาก-เว-ลา-จำ-กัด ทีม-จึง-ปรับ-ลำ-ดับ-ความ-สำ-คัญ-ใหม่", meaningTh: "เนื่องจากเวลาจำกัด ทีมจึงปรับลำดับความสำคัญใหม่", meaningEn: "Formal cause–effect pair." },
      { target: "แม้ว่าโครงการจะท้าทาย แต่ก็สำเร็จตามเป้าหมาย", reading: "แม้-ว่า-โครง-การ-จะ-ท้า-ทาย แต่-ก็-สำ-เร็จ-ตาม-เป้า-หมาย", meaningTh: "แม้ว่าโครงการจะท้าทาย แต่ก็สำเร็จตามเป้าหมาย", meaningEn: "Concessive pair." },
      { target: "อย่างไรก็ตาม เรายังต้องเฝ้าระวังความเสี่ยงด้านต้นทุน", reading: "อย่าง-ไร-ก็-ตาม เรา-ยัง-ต้อง-เฝ้า-ระ-วัง-ความ-เสี่ยง-ด้าน-ต้น-ทุน", meaningTh: "อย่างไรก็ตาม เรายังต้องเฝ้าระวังความเสี่ยงด้านต้นทุน", meaningEn: "Formal discourse pivot." },
    ],
    commonMistakes: [
      { wrong: "เนื่องจากฝนตกเลยน้ำท่วม", right: "เนื่องจากฝนตกหนัก จึงเกิดน้ำท่วม", reasonTh: "ไม่ควรผสมคำทางการ (เนื่องจาก) กับภาษาพูด (เลย)", reasonEn: "Match formal เนื่องจาก with จึง." },
      { wrong: "เพราะว่าเนื่องจากเขามาสาย", right: "เนื่องจากเขามาสาย", reasonTh: "ใช้คำเชื่อมบอกเหตุผลเพียงคำเดียว", reasonEn: "Eliminate redundant causal connectors." },
    ],
    exercises: [
      { id: "gr-th-b2-1", kind: "mcq", promptTh: "เลือกคำเชื่อมคู่กับ 'เนื่องจาก' ในภาษาเขียน", promptEn: "Choose the matching formal result word:", options: ["เลย", "จึง", "แต่", "หรือ"], correctAnswer: "จึง", hintTh: "เนื่องจาก...___...", explanationTh: "คู่มาตรฐานภาษาเขียนคือ เนื่องจาก...จึง...", explanationEn: "Pair เนื่องจาก with จึง." },
      { id: "gr-th-b2-2", kind: "mcq", promptTh: "ข้อใดเหมาะเปิดประโยคเพื่อนำเสนอข้อโต้แย้งอย่างสุภาพ", promptEn: "Select the formal contrasting transition:", options: ["แต่ว่านะ", "อย่างไรก็ตาม", "ก็เลย", "งั้น"], correctAnswer: "อย่างไรก็ตาม", hintTh: "ภาษาเขียนทางการ", explanationTh: "อย่างไรก็ตาม แปลว่า However", explanationEn: "อย่างไรก็ตาม fits formal transitions." },
      { id: "gr-th-b2-3", kind: "fill", promptTh: "เติมคำเชื่อมขัดแย้ง: ___งานจะยากมาก แต่ทุกคนก็ช่วยกันจนเสร็จ", promptEn: "Fill concessive word (2 syllables):", correctAnswer: "แม้ว่า", hintTh: "คู่กับ 'แต่ก็'", explanationTh: "แม้ว่า...แต่ก็...", explanationEn: "แม้ว่า means 'although'." },
    ],
    xpReward: 40,
  },
  {
    id: "gr-th-c1-register-levels",
    languageCode: "th",
    level: "C1",
    category: "modals_politeness",
    order: 5,
    title: "Language Registers (ภาษาพูด / กึ่งทางการ / ทางการ)",
    titleTh: "ระดับภาษาไทย 3 ระดับสำหรับงานเขียนและการนำเสนอ",
    summaryTh: "เลือกใช้ถ้อยคำให้เหมาะกับบริบท เช่น กิน → รับประทาน, พูด → กล่าว/ชี้แจง",
    summaryEn: "Switching accurately between colloquial, semi-formal, and formal Thai vocabulary.",
    explanationTh:
      "ผู้พูดภาษาไทยระดับ C1 สามารถปรับระดับคำให้เหมาะกับผู้ฟังและเอกสารได้อย่างแม่นยำ เช่น ภาษาพูด (กิน, ให้, เยอะ, แค่) → กึ่งทางการ/ทางการ (รับประทาน, มอบให้/อำนวย, จำนวนมาก, เพียง)",
    explanationEn:
      "Mastery in Thai depends on consistent register: swapping casual verbs and quantifiers for formal equivalents across business, academic, and official contexts.",
    structure: "กิน → รับประทาน  |  เยอะ → จำนวนมาก  |  แค่ → เพียง  |  บอกว่า → แจ้ง/ชี้แจงว่า",
    usageRulesTh: [
      "รักษาโทนภาษาเดียวกันทั้งย่อหน้า ห้ามปนคำพูดกับคำทางการในประโยคเดียว",
      "ลดคำลงท้ายไม่เป็นทางการอย่าง 'นะ', 'แหละ', 'จ้า' ในเอกสารรายงาน",
    ],
    usageRulesEn: [
      "Maintain uniform register throughout a paragraph.",
      "Remove conversational particles in formal reports.",
    ],
    examples: [
      { target: "ทางบริษัทขอชี้แจงรายละเอียดเพิ่มเติมดังนี้", reading: "ทาง-บอ-ริ-สัด-ขอ-ชี้-แจง-ราย-ละ-เอียด-เพิ่ม-เติม-ดัง-นี้", meaningTh: "ทางบริษัทขอชี้แจงรายละเอียดเพิ่มเติมดังนี้", meaningEn: "Formal corporate notification." },
      { target: "มีผู้เข้าร่วมการประชุมจำนวนมาก", reading: "มี-ผู้-เข้า-ร่วม-การ-ประ-ชุม-จำ-นวน-มาก", meaningTh: "มีผู้เข้าร่วมการประชุมจำนวนมาก", meaningEn: "Formal quantifier จำนวนมาก." },
      { target: "ขอขอบคุณที่ให้ความร่วมมือเป็นอย่างดียิ่ง", reading: "ขอ-ขอบ-คุณ-ที่-ให้-ความ-ร่วม-มือ-เป็น-อย่าง-ดี-ยิ่ง", meaningTh: "ขอขอบคุณที่ให้ความร่วมมือเป็นอย่างดียิ่ง", meaningEn: "Polite formal closing." },
    ],
    commonMistakes: [
      { wrong: "ทางคณะกรรมการขอแจ้งว่ามีคนมาเยอะมากเลยนะ", right: "ทางคณะกรรมการขอแจ้งว่ามีผู้เข้าร่วมจำนวนมาก", reasonTh: "ปนคำทางการ (คณะกรรมการ/ขอแจ้ง) กับภาษาพูด (เยอะมากเลยนะ)", reasonEn: "Avoid mixing formal openers with colloquial endings." },
      { wrong: "มีงบแค่หนึ่งแสนบาทในรายงานทางการ", right: "มีงบประมาณเพียงหนึ่งแสนบาท", reasonTh: "ใช้ 'งบประมาณเพียง' แทน 'งบแค่'", reasonEn: "Use งบประมาณเพียง in formal reports." },
    ],
    exercises: [
      { id: "gr-th-c1-1", kind: "mcq", promptTh: "คำทางการที่เหมาะสมที่สุดแทน 'เยอะ' ในรายงานคือข้อใด", promptEn: "Formal equivalent of เยอะ:", options: ["มากมายก่ายกอง", "จำนวนมาก", "เพียบ", "โคตรเยอะ"], correctAnswer: "จำนวนมาก", hintTh: "เป็นกลางและสุภาพ", explanationTh: "จำนวนมาก เหมาะที่สุดสำหรับรายงานทางการ", explanationEn: "จำนวนมาก is standard formal Thai." },
      { id: "gr-th-c1-2", kind: "mcq", promptTh: "ข้อใดรักษาโทนภาษาทางการได้สม่ำเสมอทั้งประโยค", promptEn: "Select the uniformly formal sentence:", options: ["ขอเชิญมารับประทานอาหารกันนะ", "ขอเรียนเชิญทุกท่านรับประทานอาหารกลางวัน", "เรียนเชิญกินข้าวด้วยกันครับ", "เชิญหม่ำข้าวกลางวันอย่างเป็นทางการ"], correctAnswer: "ขอเรียนเชิญทุกท่านรับประทานอาหารกลางวัน", hintTh: "ทุกคำอยู่ในระดับทางการ", explanationTh: "ใช้คำว่า เรียนเชิญ, ทุกท่าน, รับประทาน เข้าชุดกัน", explanationEn: "All vocabulary choices align formally." },
      { id: "gr-th-c1-3", kind: "fill", promptTh: "เติมคำทางการแทนคำว่า 'แค่': ใช้เวลา___สามวันในการตรวจสอบ", promptEn: "Formal equivalent of แค่ (1 syllable):", correctAnswer: "เพียง", hintTh: "เริ่มด้วย พ", explanationTh: "ใช้ 'เพียง' แทน 'แค่'", explanationEn: "เพียง replaces casual แค่." },
    ],
    xpReward: 45,
  },
  {
    id: "gr-th-c2-concision",
    languageCode: "th",
    level: "C2",
    category: "discourse_style",
    order: 6,
    title: "Concision & Idiomatic Precision (ตัดคำฟุ่มเฟือย)",
    titleTh: "ความกระชับสละสลวยและการหลีกเลี่ยงสำนวนแปลตรง",
    summaryTh: "ขัดเกลาประโยคไทยให้คมชัด ไม่เยิ่นเย้อ และเป็นธรรมชาติระดับบรรณาธิการ",
    summaryEn: "Eliminating translationese, redundancy, and clunky noun-heavy phrases.",
    explanationTh:
      "งานเขียนภาษาไทยระดับ C2 หลีกเลี่ยงสำนวนแปลตรงจากอังกฤษ (เช่น 'ทำการ + กริยา' โดยไม่จำเป็น, 'ในส่วนของ...') และตัดคำซ้อนความหมาย เพื่อให้ประโยคสั้น คม และอ่านลื่นแบบนักเขียนมืออาชีพ",
    explanationEn:
      "Editorial-level Thai trims unnecessary nominalizations (ทำการ, ในส่วนของ, มีความ + Adj) and direct English calques so sentences remain crisp and idiomatic.",
    structure: "ทำการตรวจสอบ → ตรวจสอบ  |  มีความสำคัญ → สำคัญ  |  ในส่วนของ A → สำหรับ A / ส่วน A",
    usageRulesTh: [
      "เปลี่ยน 'ทำการ + V' เป็นกริยาตรง ๆ เว้นแต่ต้องการเน้นความเป็นทางการสูงสุด",
      "ลดคำเชื่อมเกริ่นเยิ่นเย้ออย่าง 'อย่างไรก็ตามแต่' → 'อย่างไรก็ตาม'",
    ],
    usageRulesEn: [
      "Replace filler phrases like มีความ + adjective with concise verbs/adjectives.",
      "Eliminate doubled transitions like อย่างไรก็ตามแต่.",
    ],
    examples: [
      { target: "คณะทำงานตรวจสอบเอกสารเสร็จสิ้นแล้ว", reading: "คะ-นะ-ทำ-งาน-ตรวจ-สอบ-เอก-กะ-สาน-เสร็จ-สิ้น-แล้ว", meaningTh: "คณะทำงานตรวจสอบเอกสารเสร็จสิ้นแล้ว (กระชับกว่า 'ทำการตรวจสอบ')", meaningEn: "Concise direct verb." },
      { target: "มาตรการนี้จำเป็นอย่างยิ่งต่อความยั่งยืน", reading: "มาด-ตระ-กาน-นี้-จำ-เป็น-อย่าง-ยิ่ง-ต่อ-ความ-ยั่ง-ยืน", meaningTh: "มาตรการนี้จำเป็นอย่างยิ่งต่อความยั่งยืน", meaningEn: "Direct adjective instead of มีความจำเป็น." },
      { target: "หากมีข้อสงสัย โปรดติดต่อฝ่ายบริการลูกค้า", reading: "หาก-มี-ข้อ-สง-สัย โปรด-ติด-ต่อ-ฝ่าย-บอ-ริ-กาน-ลูก-ค้า", meaningTh: "หากมีข้อสงสัย โปรดติดต่อฝ่ายบริการลูกค้า", meaningEn: "Clean editorial call to action." },
    ],
    commonMistakes: [
      { wrong: "ทีมได้ทำการดำเนินการแก้ไขปัญหาแล้ว", right: "ทีมแก้ไขปัญหาเรียบร้อยแล้ว", reasonTh: "ซ้อน 'ทำการ' และ 'ดำเนินการ' จนเยิ่นเย้อมาก", reasonEn: "Avoid stacked nominal fillers." },
      { wrong: "มันเป็นสิ่งที่มีความสำคัญมาก", right: "เรื่องนี้สำคัญมาก", reasonTh: "ลดสำนวนแปลตรง 'It is something that has importance'", reasonEn: "Trim English calque phrasing." },
    ],
    exercises: [
      { id: "gr-th-c2-1", kind: "mcq", promptTh: "ประโยคใดกระชับและสละสลวยที่สุดตามหลักบรรณาธิการไทย", promptEn: "Select the most concise, natural Thai sentence:", options: ["ทีมได้ทำการประชุมเพื่อทำการตัดสินใจแล้ว", "ทีมประชุมเพื่อตัดสินใจแล้ว", "ทีมได้มีการประชุมในส่วนของการตัดสินใจ", "มันเป็นการประชุมที่มีความสำคัญของการตัดสินใจ"], correctAnswer: "ทีมประชุมเพื่อตัดสินใจแล้ว", hintTh: "ตัดคำฟุ่มเฟือย 'ทำการ'", explanationTh: "ใช้กริยาตรง ๆ ทำให้ชัดเจนและอ่านลื่น", explanationEn: "Direct verbs yield crisp editorial Thai." },
      { id: "gr-th-c2-2", kind: "mcq", promptTh: "ควรแก้ไข 'อย่างไรก็ตามแต่ เรายังต้องระวัง' เป็นอย่างไร", promptEn: "Fix the redundant transition:", options: ["อย่างไรก็ตามแต่ทว่า เรายังต้องระวัง", "อย่างไรก็ตาม เรายังต้องระวัง", "แต่ว่าอย่างไรก็ตาม เรายังต้องระวัง", "อย่างไรแต่ เรายังต้องระวัง"], correctAnswer: "อย่างไรก็ตาม เรายังต้องระวัง", hintTh: "ตัดคำซ้ำ 'แต่'", explanationTh: "อย่างไรก็ตาม แสดงความขัดแย้งครบถ้วนในตัวเองแล้ว", explanationEn: "Drop redundant แต่." },
      { id: "gr-th-c2-3", kind: "fill", promptTh: "ย่อคำว่า 'ทำการประเมิน' ให้เหลือกริยาตรง ๆ กระชับที่สุด", promptEn: "Shorten 'ทำการประเมิน' to one concise verb:", correctAnswer: "ประเมิน", hintTh: "ตัดคำว่า ทำการ ออก", explanationTh: "ใช้ 'ประเมิน' โดยตรงจะกระชับและเป็นธรรมชาติ", explanationEn: "Drop filler ทำการ." },
    ],
    xpReward: 50,
  },
];
