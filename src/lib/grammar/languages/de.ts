import type { GrammarTopic } from "../types";

export const GRAMMAR_DE_TOPICS: GrammarTopic[] = [
  {
    id: "gr-de-a1-v2-word-order",
    languageCode: "de",
    level: "A1",
    category: "sentence_basics",
    order: 1,
    title: "V2 Word Order & Verb Conjugation",
    titleTh: "กฎกริยาตำแหน่งที่ 2 (V2) และการผันกริยา",
    summaryTh: "รากฐานการเรียงประโยคเยอรมันที่กริยาผันต้องอยู่ตำแหน่งที่ 2 เสมอ",
    summaryEn: "The golden German rule placing the conjugated verb in position 2.",
    explanationTh:
      "ในประโยคบอกเล่าภาษาเยอรมัน **กริยาที่ผันแล้วต้องอยู่ตำแหน่งที่ 2 เสมอ** ไม่ว่าจะขึ้นต้นด้วยประธาน เวลา หรือสถานที่ หากขึ้นต้นด้วยเวลา ประธานจะสลับไปอยู่หลังกริยาทันที",
    explanationEn:
      "In German main declarative clauses, the conjugated verb always occupies Position 2. If you start with time or place, the subject moves immediately after the verb.",
    structure: "[Pos 1: S หรือ เวลา] + [Pos 2: V ผัน] + [ส่วนที่เหลือ]",
    usageRulesTh: [
      "ห้ามนำเวลาคั่นกลางระหว่างประธานกับกริยา (✗ Ich heute lerne → ✓ Heute lerne ich / Ich lerne heute)",
      "ผันท้ายกริยาหลัก: ich -e · du -st · er/sie/es -t · wir/sie/Sie -en",
    ],
    usageRulesEn: [
      "Never push the verb into Position 3.",
      "Standard endings: ich -e, du -st, er/sie/es -t, wir/sie/Sie -en.",
    ],
    examples: [
      { target: "Ich lerne heute Deutsch.", reading: "อิค แอร์-เนอะ ฮอย-เทอะ ด็อยทช์", meaningTh: "วันนี้ฉันเรียนภาษาเยอรมัน", meaningEn: "Subject in Position 1, verb in Position 2." },
      { target: "Heute lerne ich Deutsch.", reading: "ฮอย-เทอะ แลร์-เนอะ อิค ด็อยทช์", meaningTh: "วันนี้ฉันเรียนภาษาเยอรมัน (เน้นเวลา)", meaningEn: "Time fronted, subject moves after verb." },
      { target: "Morgen fahren wir nach Berlin.", reading: "มอร์-เกิน ฟา-เริน เวียร์ นาค แบร์-ลีน", meaningTh: "พรุ่งนี้พวกเราจะเดินทางไปเบอร์ลิน", meaningEn: "Classic V2 inversion." },
    ],
    commonMistakes: [
      { wrong: "Heute ich lerne Deutsch.", right: "Heute lerne ich Deutsch.", reasonTh: "กริยา lerne หลุดไปตำแหน่งที่ 3 ต้องอยู่ตำแหน่งที่ 2", reasonEn: "Keep the verb in Position 2." },
      { wrong: "Ich heute trinke Kaffee.", right: "Ich trinke heute Kaffee.", reasonTh: "ต้องวาง trinke ไว้ติดหลัง Ich (ตำแหน่งที่ 2)", reasonEn: "Do not insert time before the finite verb." },
    ],
    exercises: [
      { id: "gr-de-a1-1", kind: "mcq", promptTh: "เรียงประโยคถูกต้อง: Morgen ___ nach München.", promptEn: "Select the correct V2 clause:", options: ["ich fahre", "fahre ich", "ich fahren", "fahren ich"], correctAnswer: "fahre ich", hintTh: "Morgen คือตำแหน่งที่ 1 → กริยาต้องอยู่ตำแหน่งที่ 2", explanationTh: "Morgen + fahre + ich", explanationEn: "Inversion puts 'fahre' in Position 2." },
      { id: "gr-de-a1-2", kind: "mcq", promptTh: "รูปผันที่ถูกต้องสำหรับ er: Er ___ in Hamburg. (wohnen)", promptEn: "Conjugate wohnen for 'er':", options: ["wohne", "wohnst", "wohnt", "wohnen"], correctAnswer: "wohnt", hintTh: "er/sie/es ลงท้ายด้วย -t", explanationTh: "er wohnt", explanationEn: "Third-person singular takes -t." },
      { id: "gr-de-a1-3", kind: "fill", promptTh: "เติมกริยาตำแหน่งที่ 2: Am Montag ___ wir eine Prüfung. (haben)", promptEn: "Fill haben (wir): Am Montag ___ wir eine Prüfung.", correctAnswer: "haben", hintTh: "wir + รูปเดิม", explanationTh: "wir ใช้ haben", explanationEn: "Use haben for wir in Position 2." },
    ],
    xpReward: 25,
  },
  {
    id: "gr-de-a2-cases-akk-dat",
    languageCode: "de",
    level: "A2",
    category: "particles_articles",
    order: 2,
    title: "Nominativ, Akkusativ & Dativ Basics",
    titleTh: "การก Nominativ, Akkusativ และ Dativ",
    summaryTh: "เปลี่ยนคำนำหน้านามตามหน้าที่กรรมตรง กรรมรอง และบุพบทสำคัญ",
    summaryEn: "Declining definite and indefinite articles across German's core three cases.",
    explanationTh:
      "**Nominativ** = ประธาน · **Akkusativ** = กรรมตรง (เปลี่ยนเฉพาะเพศชาย der → den, ein → einen) · **Dativ** = กรรมรอง/ผู้รับ (der/das → dem, die → der, พหูพจน์ → den + -n)",
    explanationEn:
      "Akkusativ changes only masculine articles (der→den, ein→einen). Dativ shifts masculine/neuter to dem/einem, feminine to der/einer, and plural to den (+ -n on noun).",
    structure: "ชาย: der → den → dem  |  หญิง: die → die → der  |  กลาง: das → das → dem",
    usageRulesTh: [
      "บุพบท Dativ ประจำ: aus, bei, mit, nach, seit, von, zu",
      "บุพบท Akkusativ ประจำ: für, ohne, gegen, durch, um",
    ],
    usageRulesEn: [
      "Always Dativ: aus, bei, mit, nach, seit, von, zu.",
      "Always Akkusativ: für, ohne, gegen, durch, um.",
    ],
    examples: [
      { target: "Ich kaufe den Apfel.", reading: "อิค เคา-เฟอะ เด็น อัป-เฟิล", meaningTh: "ฉันซื้อแอปเปิลลูกนั้น", meaningEn: "Masculine direct object in Akkusativ." },
      { target: "Ich helfe dem Mann.", reading: "อิค เฮ็ล-เฟอะ เด็ม มัน", meaningTh: "ฉันช่วยเหลือผู้ชายคนนั้น", meaningEn: "helfen always governs Dativ." },
      { target: "Wir fahren mit dem Zug.", reading: "เวียร์ ฟา-เริน มิท เด็ม ซูค", meaningTh: "พวกเราเดินทางด้วยรถไฟ", meaningEn: "mit + Dativ (Zug is masculine)." },
    ],
    commonMistakes: [
      { wrong: "Ich sehe der Hund.", right: "Ich sehe den Hund.", reasonTh: "Hund เป็นกรรมตรงเพศชาย ต้องใช้ den", reasonEn: "Use den for masculine Akkusativ." },
      { wrong: "Ich fahre mit der Zug.", right: "Ich fahre mit dem Zug.", reasonTh: "mit บังคับ Dativ → der เปลี่ยนเป็น dem", reasonEn: "mit requires Dativ (dem Zug)." },
    ],
    exercises: [
      { id: "gr-de-a2-1", kind: "mcq", promptTh: "Das Geschenk ist für ___ Vater. (der Vater)", promptEn: "Choose Akkusativ masculine after für:", options: ["der", "den", "dem", "des"], correctAnswer: "den", hintTh: "für บังคับ Akkusativ", explanationTh: "der → den ใน Akkusativ", explanationEn: "für governs Akkusativ: den Vater." },
      { id: "gr-de-a2-2", kind: "mcq", promptTh: "Sie spricht mit ___ Lehrerin. (die Lehrerin)", promptEn: "Choose Dativ feminine after mit:", options: ["die", "den", "dem", "der"], correctAnswer: "der", hintTh: "mit บังคับ Dativ เพศหญิง", explanationTh: "die → der ใน Dativ", explanationEn: "Feminine Dativ article is der." },
      { id: "gr-de-a2-3", kind: "fill", promptTh: "เติมคำนำหน้านาม (Dativ ชาย): Ich danke ___ Freund.", promptEn: "Fill masculine Dativ definite article (dem):", correctAnswer: "dem", hintTh: "danken ใช้ Dativ", explanationTh: "danken + dem Freund", explanationEn: "danken requires Dativ 'dem'." },
    ],
    xpReward: 30,
  },
  {
    id: "gr-de-b1-nebensatz",
    languageCode: "de",
    level: "B1",
    category: "clauses_connectors",
    order: 3,
    title: "Subordinate Clauses (weil, dass, obwohl)",
    titleTh: "อนุประโยคเยอรมันกับคำเชื่อม weil, dass, obwohl",
    summaryTh: "ย้ายกริยาผันไปท้ายสุดของอนุประโยคพร้อมการใช้เครื่องหมาย comma",
    summaryEn: "Sending the conjugated verb to the end after subordinating conjunctions.",
    explanationTh:
      "หลังคำเชื่อมอนุประโยค (weil เพราะว่า, dass ว่า, obwohl แม้ว่า, wenn ถ้า/เมื่อ) ต้องคั่นด้วยเครื่องหมายจุลภาค (comma) เสมอ และ**ย้ายกริยาที่ผันแล้วไปไว้ตำแหน่งสุดท้ายของอนุประโยค**",
    explanationEn:
      "Subordinating conjunctions like weil, dass, obwohl, and wenn require a comma and kick the conjugated verb to the very end of the clause.",
    structure: "Hauptsatz, + weil/dass/obwohl + S + ... + [V ผันท้ายประโยค]",
    usageRulesTh: [
      "หากขึ้นต้นด้วยอนุประโยค กริยาของประโยคหลักจะตามมาทันทีหลัง comma (Verb-Verb rule)",
      "เปรียบเทียบ: denn ไม่ย้ายกริยา แต่ weil ย้ายกริยาไปท้าย",
    ],
    usageRulesEn: [
      "When starting with the subordinate clause, place the main verb right after the comma.",
      "denn keeps V2 order; weil pushes the verb to the end.",
    ],
    examples: [
      { target: "Ich bleibe zu Hause, weil es stark regnet.", reading: "อิค ไบล-เบอะ ซู เฮา-เซอะ ไวล์ เอส ชทาร์ค เร็ค-เนิท", meaningTh: "ฉันอยู่บ้านเพราะฝนตกหนัก", meaningEn: "weil pushes regnet to the end." },
      { target: "Ich glaube, dass er recht hat.", reading: "อิค เกลา-เบอะ ดัส แอร์ เร็คท์ ฮัท", meaningTh: "ฉันคิดว่าเขาพูดถูก", meaningEn: "dass sends hat to the end." },
      { target: "Obwohl ich müde bin, lerne ich weiter.", reading: "อ็อบ-โวล อิค มือ-เดอะ บิน แลร์-เนอะ อิค ไว-เทอร์", meaningTh: "แม้จะเหนื่อย ฉันก็ยังเรียนต่อ", meaningEn: "Verb-comma-Verb transition." },
    ],
    commonMistakes: [
      { wrong: "Ich komme nicht, weil ich habe keine Zeit.", right: "Ich komme nicht, weil ich keine Zeit habe.", reasonTh: "weil ต้องส่งกริยา habe ไปท้ายสุด", reasonEn: "Send 'habe' to the end after weil." },
      { wrong: "Obwohl es regnet, ich gehe spazieren.", right: "Obwohl es regnet, gehe ich spazieren.", reasonTh: "ประโยคหลักหลัง comma ต้องขึ้นด้วยกริยา (gehe ich)", reasonEn: "Place main verb immediately after the comma." },
    ],
    exercises: [
      { id: "gr-de-b1-1", kind: "mcq", promptTh: "Sie lernt Deutsch, weil sie in Wien ___.", promptEn: "Place the verb in a weil-clause:", options: ["arbeitet", "arbeiten", "sie arbeitet", "hat arbeit"], correctAnswer: "arbeitet", hintTh: "sie → ลงท้ายด้วย -t ท้ายประโยค", explanationTh: "กริยาผัน arbeitet อยู่ท้ายประโยค", explanationEn: "Verb arbeitet closes the weil-clause." },
      { id: "gr-de-b1-2", kind: "mcq", promptTh: "เลือกประโยคที่เรียงถูกหลัก Verb-comma-Verb", promptEn: "Choose the correct fronted subordinate sentence:", options: ["Weil es kalt ist, ich bleibe hier.", "Weil es kalt ist, bleibe ich hier.", "Weil ist es kalt, bleibe ich hier.", "Weil kalt es ist, ich hier bleibe."], correctAnswer: "Weil es kalt ist, bleibe ich hier.", hintTh: "กริยาอยู่ติดกันข้าม comma", explanationTh: "..., bleibe ich hier.", explanationEn: "Put main verb 'bleibe' right after the comma." },
      { id: "gr-de-b1-3", kind: "fill", promptTh: "เติมคำเชื่อม 'แม้ว่า': ___ er wenig Zeit hat, hilft er uns.", promptEn: "Fill German 'although': ___ er wenig Zeit hat...", correctAnswer: "Obwohl", hintTh: "ขึ้นต้นด้วยตัวพิมพ์ใหญ่", explanationTh: "Obwohl = แม้ว่า", explanationEn: "Obwohl introduces concession." },
    ],
    xpReward: 35,
  },
  {
    id: "gr-de-b2-konjunktiv2",
    languageCode: "de",
    level: "B2",
    category: "conditionals_mood",
    order: 4,
    title: "Konjunktiv II (Wishes & Politeness)",
    titleTh: "Konjunktiv II สำหรับความสุภาพและสมมติฐาน",
    summaryTh: "ขอร้องอย่างสุภาพด้วย könnte/würde/hätte และพูดประโยคเงื่อนไขถ้า...คง...",
    summaryEn: "Polite requests, wishes, and hypothetical situations using würde, hätte, wäre, könnte.",
    explanationTh:
      "Konjunktiv II ใช้ 2 วัตถุประสงค์หลัก: 1) ขอร้องอย่างสุภาพ (Könnten Sie...?, Ich hätte gern...) 2) พูดเรื่องสมมติที่ตรงข้ามความจริง (Wenn ich Zeit hätte, würde ich reisen.)",
    explanationEn:
      "Konjunktiv II expresses polite requests (Könnten Sie...?) and unreal/hypothetical statements (Wenn ich..., würde ich...). Use hätte/wäre/könnte directly rather than würde + sein/haben.",
    structure: "Wenn + S + ... + hätte/wäre/würde, + S + würde + ... + V-inf",
    usageRulesTh: [
      "ไม่ใช้ würde + haben / sein แต่ใช้ hätte / wäre โดยตรง",
      "Ich hätte gern... ใช้สั่งอาหารหรือแจ้งความประสงค์ได้สุภาพมาก",
    ],
    usageRulesEn: [
      "Prefer hätte/wäre/könnte over würde haben/sein.",
      "Ich hätte gern... is the standard polite café/restaurant request.",
    ],
    examples: [
      { target: "Ich hätte gern einen Kaffee, bitte.", reading: "อิค แฮ็ท-เทอะ แกร์น ไอ-เนิน คา-เฟ บิท-เทอะ", meaningTh: "ขอกาแฟหนึ่งแก้วนะครับ/คะ", meaningEn: "Polite Konjunktiv II request." },
      { target: "Wenn ich mehr Zeit hätte, würde ich mehr lesen.", reading: "เว็น อิค แมร์ ไซท์ แฮ็ท-เทอะ เวอร์-เดอะ อิค แมร์ เล-เซิน", meaningTh: "ถ้าฉันมีเวลามากกว่านี้ ฉันคงอ่านหนังสือมากขึ้น", meaningEn: "Hypothetical present." },
      { target: "Könnten Sie das bitte wiederholen?", reading: "เคิน-เทิน ซี ดัส บิท-เทอะ วี-เดอร์-โฮ-เลิน", meaningTh: "ช่วยพูดซ้ำอีกทีได้ไหมครับ/คะ", meaningEn: "Very polite request." },
    ],
    commonMistakes: [
      { wrong: "Wenn ich Zeit haben würde...", right: "Wenn ich Zeit hätte...", reasonTh: "ใช้ hätte โดยตรงเป็นธรรมชาติกว่า", reasonEn: "Use hätte directly instead of würde haben." },
      { wrong: "Wenn ich wäre du...", right: "Wenn ich du wäre...", reasonTh: "ใน wenn-clause กริยาผัน wäre ต้องอยู่ท้ายสุด", reasonEn: "Send wäre to the end of the wenn-clause." },
    ],
    exercises: [
      { id: "gr-de-b2-1", kind: "mcq", promptTh: "Wenn ich reich ___, würde ich die Welt bereisen.", promptEn: "Select Konjunktiv II of sein (ich):", options: ["bin", "war", "wäre", "würde sein"], correctAnswer: "wäre", hintTh: "รูปสมมติของ sein", explanationTh: "ich wäre = หากฉันเป็น...", explanationEn: "Use wäre directly for sein." },
      { id: "gr-de-b2-2", kind: "mcq", promptTh: "ข้อใดเป็นการสั่งอาหารที่สุภาพที่สุด", promptEn: "Choose the most polite restaurant request:", options: ["Ich will Kaffee.", "Ich hätte gern einen Kaffee.", "Gib mir Kaffee.", "Ich habe gern Kaffee."], correctAnswer: "Ich hätte gern einen Kaffee.", hintTh: "ใช้ hätte gern", explanationTh: "Ich hätte gern... สุภาพและเป็นธรรมชาติที่สุด", explanationEn: "hätte gern is polite Konjunktiv II." },
      { id: "gr-de-b2-3", kind: "fill", promptTh: "เติม Konjunktiv II ของ haben (ich): Wenn ich Zeit ___, käme ich mit.", promptEn: "Fill Konjunktiv II of haben (ich):", correctAnswer: "hätte", hintTh: "มี umlaut ä", explanationTh: "haben → hätte", explanationEn: "Konjunktiv II of haben is hätte." },
    ],
    xpReward: 40,
  },
  {
    id: "gr-de-c1-konjunktiv1",
    languageCode: "de",
    level: "C1",
    category: "discourse_style",
    order: 5,
    title: "Konjunktiv I (Reported News Speech)",
    titleTh: "Konjunktiv I ในการรายงานข่าวและการอ้างอิง",
    summaryTh: "รายงานคำพูดของผู้อื่นอย่างเป็นกลางในข่าวและบทความวิชาการเยอรมัน",
    summaryEn: "Neutral indirect speech used in journalism and academic reporting.",
    explanationTh:
      "ข่าวและบทความเยอรมันใช้ Konjunktiv I (เช่น sei, habe, könne, werde) เพื่อรายงานคำพูดของบุคคลที่สามโดยแสดงความเป็นกลางว่าผู้เขียนไม่ได้ยืนยันเองว่าเป็นความจริงทั้งหมด",
    explanationEn:
      "German journalism uses Konjunktiv I (er sei, sie habe, es werde) to report statements neutrally without endorsing their truth.",
    structure: "er/sie/es: sein → sei  |  haben → habe  |  können → könne  |  kommen → komme",
    usageRulesTh: [
      "ถ้ารูป Konjunktiv I เหมือนกับปัจจุบันปกติ (เช่น sie haben) ให้เปลี่ยนไปใช้ Konjunktiv II แทน (sie hätten)",
      "พบได้มากในข่าวเศรษฐกิจ กฎหมาย และบทสัมภาษณ์ทางการ",
    ],
    usageRulesEn: [
      "Fall back to Konjunktiv II when Konjunktiv I matches the indicative form.",
      "Standard across German news broadcasts and papers.",
    ],
    examples: [
      { target: "Die Ministerin sagte, die Lage sei stabil.", reading: "ดี มี-นิส-เทอ-ริน ซาค-เทอะ ดี ลา-เกอะ ไซ ชตา-บีล", meaningTh: "รัฐมนตรีกล่าวว่าสถานการณ์อยู่ในภาวะมั่นคง", meaningEn: "Neutral reporting with sei." },
      { target: "Der Bericht betont, der Markt habe sich erholt.", reading: "แดร์ เบอ-ริคท์ เบอ-โทนท์ แดร์ มาร์คท์ ฮา-เบอะ ซิค แอร์-โฮลท์", meaningTh: "รายงานเน้นย้ำว่าตลาดได้ฟื้นตัวแล้ว", meaningEn: "Reported perfect with habe." },
      { target: "Er erklärte, er könne nicht teilnehmen.", reading: "แอร์ แอร์-แคลร์-เทอะ แอร์ เคอ-เนอะ นิคท์ ไทล์-เน-เมิน", meaningTh: "เขาชี้แจงว่าเขาไม่สามารถเข้าร่วมได้", meaningEn: "Reported modal könne." },
    ],
    commonMistakes: [
      { wrong: "Er sagte, er ist krank (ในภาษาข่าวทางการ).", right: "Er sagte, er sei krank.", reasonTh: "ภาษาข่าวทางการใช้ Konjunktiv I (sei)", reasonEn: "Use sei for formal reported speech." },
      { wrong: "Sie sagten, sie haben keine Zeit (กำกวมกับ Indikativ).", right: "Sie sagten, sie hätten keine Zeit.", reasonTh: "เมื่อรูปตรงกับปัจจุบันปกติ ให้สลับเป็น hätten", reasonEn: "Switch to Konjunktiv II when ambiguous." },
    ],
    exercises: [
      { id: "gr-de-c1-1", kind: "mcq", promptTh: "Der Sprecher erklärte, der Vertrag ___ unterschrieben. (sein)", promptEn: "Choose Konjunktiv I of sein:", options: ["ist", "sei", "war", "sind"], correctAnswer: "sei", hintTh: "รูปรายงานข่าวของ sein", explanationTh: "er/sie/es → sei", explanationEn: "Konjunktiv I of sein is sei." },
      { id: "gr-de-c1-2", kind: "mcq", promptTh: "หากรูป Konjunktiv I เหมือนกับปัจจุบันปกติ (เช่น sie kommen) ควรใช้รูปใดแทน", promptEn: "When Konjunktiv I matches indicative, switch to:", options: ["Indikativ", "Imperativ", "Konjunktiv II", "Futur"], correctAnswer: "Konjunktiv II", hintTh: "เลี่ยงความกำกวมทางไวยากรณ์", explanationTh: "ใช้ Konjunktiv II (เช่น sie kämen)", explanationEn: "Fall back to Konjunktiv II." },
      { id: "gr-de-c1-3", kind: "fill", promptTh: "เติม Konjunktiv I ของ haben (er): Er meinte, er ___ genug Erfahrung.", promptEn: "Fill Konjunktiv I of haben (er):", correctAnswer: "habe", hintTh: "ราก hab + e", explanationTh: "er habe (ไม่ใช่ hat)", explanationEn: "Konjunktiv I of haben is habe." },
    ],
    xpReward: 45,
  },
  {
    id: "gr-de-c2-nominalstil",
    languageCode: "de",
    level: "C2",
    category: "discourse_style",
    order: 6,
    title: "Nominalstil & Erweiterte Partizipialattribute",
    titleTh: "รูปแบบคำนามเชิงวิชาการ (Nominalstil) และวลีขยายซับซ้อน",
    summaryTh: "บีบอัดอนุประโยคยาวให้กระชับ ทรงพลังแบบเอกสารราชการและวิชาการเยอรมัน",
    summaryEn: "Compressing complex clauses into nominalized phrases and extended participial modifiers.",
    explanationTh:
      "ภาษาเยอรมันระดับ C2 นิยมเปลี่ยนอนุประโยคกริยาเป็นคำนาม (Nominalstil) คู่กับบุพบทอย่าง **aufgrund / infolge / zwecks** และใช้วลี Partizip ซ้อนหน้าคำนามเพื่อความกระชับขั้นสูง",
    explanationEn:
      "Advanced German favors nominalization paired with Genitiv prepositions (aufgrund, infolge, trotz, zwecks) and extended participial modifiers placed before the noun.",
    structure: "aufgrund / infolge / trotz + Genitiv  |  die [in Berlin getroffene] Entscheidung",
    usageRulesTh: [
      "บุพบท Genitiv สำคัญ: aufgrund (เนื่องจาก), infolge (อันเป็นผลจาก), zwecks (เพื่อวัตถุประสงค์)",
      "ขยาย Partizip ต้องใส่ส่วนเติมเต็มทั้งหมดไว้ระหว่าง Artikel กับคำนาม",
    ],
    usageRulesEn: [
      "Pair aufgrund, infolge, and trotz with Genitiv nouns.",
      "Wrap the entire participial phrase between the article and its head noun.",
    ],
    examples: [
      { target: "Aufgrund der steigenden Nachfrage wurde die Produktion erhöht.", reading: "เอาฟ์-กรุนท์ แดร์ ชไต-เกิน-เดิน นาค-ฟรา-เกอะ วูร์-เดอะ ดี โพร-ดุค-ซิ-โอน แอร์-เฮิท", meaningTh: "เนื่องจากอุปสงค์ที่เพิ่มขึ้น จึงได้ขยายการผลิต", meaningEn: "Nominalstil with Genitiv." },
      { target: "Die gestern vorgestellte Studie liefert klare Ergebnisse.", reading: "ดี เกส-เทิร์น ฟอร์-เกอ-ชเท็ล-เทอะ ชตู-ดี-เออะ ลี-เฟิร์ท คลา-เรอะ แอร์-เกบ-นิส-เซอะ", meaningTh: "งานวิจัยที่นำเสนอเมื่อวานให้ผลลัพธ์ที่ชัดเจน", meaningEn: "Extended participial modifier." },
      { target: "Zwecks besserer Transparenz veröffentlichen wir den Bericht.", reading: "ซเว็คส์ เบส-เซอ-เรอร์ ทรันส์-พา-เรนซ์ แฟร์-เอิฟ-เฟินท์-ลิ-เชิน เวียร์ เด็น เบอ-ริคท์", meaningTh: "เพื่อความโปร่งใสยิ่งขึ้น เราจึงเผยแพร่รายงานนี้", meaningEn: "Formal administrative Genitiv." },
    ],
    commonMistakes: [
      { wrong: "Aufgrund der steigende Nachfrage.", right: "Aufgrund der steigenden Nachfrage.", reasonTh: "คำคุณศัพท์หลัง der (Genitiv หญิง) ต้องเติม -en", reasonEn: "Adjective declension in Genitiv feminine takes -en." },
      { wrong: "Die vorgestellte gestern Studie.", right: "Die gestern vorgestellte Studie.", reasonTh: "ต้องวางส่วนขยายเวลา (gestern) ไว้หน้า Partizip", reasonEn: "Keep modifiers before the participle." },
    ],
    exercises: [
      { id: "gr-de-c2-1", kind: "mcq", promptTh: "เลือกโครงสร้างบุพบท Genitiv ที่ถูกต้อง", promptEn: "Select the accurate Genitiv nominal phrase:", options: ["wegen der hohe Preis", "aufgrund des hohen Preises", "infolge dem hohen Preis", "trotz den hohe Preis"], correctAnswer: "aufgrund des hohen Preises", hintTh: "ชาย Genitiv: des + -en + -es", explanationTh: "aufgrund des hohen Preises ถูกต้องครบการก", explanationEn: "Genitiv masculine uses des ...-en ...-es." },
      { id: "gr-de-c2-2", kind: "mcq", promptTh: "เรียงคำขยายแบบ extended participle ที่ถูกต้อง", promptEn: "Choose the properly ordered participial phrase:", options: ["das geschriebene schnell Buch", "das schnell geschriebene Buch", "das Buch schnell geschriebene", "schnell das geschriebene Buch"], correctAnswer: "das schnell geschriebene Buch", hintTh: "Artikel + ส่วนขยาย + Partizip + Nomen", explanationTh: "วาง schnell หน้า geschriebene", explanationEn: "Place adverb before participle between article and noun." },
      { id: "gr-de-c2-3", kind: "fill", promptTh: "เติมคำลงท้าย Partizip: die neu ___ Regel (entwickeln)", promptEn: "Complete the feminine nominative participle of entwickeln:", correctAnswer: "entwickelte", hintTh: "entwickelt + e", explanationTh: "die neu entwickelte Regel", explanationEn: "Feminine definite nominative takes -e." },
    ],
    xpReward: 50,
  },
];
