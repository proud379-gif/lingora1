import type { GrammarTopic } from "../types";

export const GRAMMAR_FR_TOPICS: GrammarTopic[] = [
  {
    id: "gr-fr-a1-articles-gender",
    languageCode: "fr",
    level: "A1",
    category: "particles_articles",
    order: 1,
    title: "Articles & Gender (le / la / un / une)",
    titleTh: "คำนำหน้านามและเพศในภาษาฝรั่งเศส",
    summaryTh: "จำแนกเพศชาย เพศหญิง และพหูพจน์พร้อมการลดรูป l' หน้าเสียงสระ",
    summaryEn: "Using masculine, feminine, plural, and elided articles accurately.",
    explanationTh:
      "คำนามภาษาฝรั่งเศสทุกคำมีเพศ: เพศชายใช้ le / un · เพศหญิงใช้ la / une · พหูพจน์ใช้ les / des และหากคำนามเอกพจน์ขึ้นต้นด้วยเสียงสระหรือ h ไม่ออกเสียง ให้ลดรูป le/la เป็น l'",
    explanationEn:
      "Every French noun has grammatical gender: masculine (le/un), feminine (la/une), plural (les/des). Elide le/la to l' before a vowel or silent h.",
    structure: "ชาย: le / un  |  หญิง: la / une  |  พหูพจน์: les / des  |  เสียงสระ: l'",
    usageRulesTh: [
      "ต้องท่องคำนามพร้อมคำนำหน้านามเสมอ (เช่น un livre, une table)",
      "le école → l'école · la amie → l'amie",
    ],
    usageRulesEn: [
      "Always memorize nouns together with their article.",
      "Elide le/la to l' before vowel sounds.",
    ],
    examples: [
      { target: "Le livre est sur la table.", reading: "เลอ ลีฟร์ แอ ซูร์ ลา ตาเบิล", meaningTh: "หนังสืออยู่บนโต๊ะ", meaningEn: "Masculine le and feminine la." },
      { target: "J'aime l'architecture française.", reading: "แชม ลาร์-ชี-แต็ก-ตูร์ ฟรอง-แซซ", meaningTh: "ฉันชอบสถาปัตยกรรมฝรั่งเศส", meaningEn: "Elision l' before a vowel." },
      { target: "Ce sont des étudiants.", reading: "เซอ ซง เด เซ-ตู-ดิ-ยอง", meaningTh: "พวกเขาคือนักศึกษา", meaningEn: "Plural indefinite article des." },
    ],
    commonMistakes: [
      { wrong: "La livre est bonne.", right: "Le livre est bon.", reasonTh: "livre (หนังสือ) เป็นเพศชาย ใช้ le และ bon", reasonEn: "livre (book) is masculine." },
      { wrong: "Le école est grande.", right: "L'école est grande.", reasonTh: "école ขึ้นต้นด้วยสระ ต้องลดรูปเป็น l'", reasonEn: "Use elision l' before vowel-initial nouns." },
    ],
    exercises: [
      { id: "gr-fr-a1-1", kind: "mcq", promptTh: "เลือกคำนำหน้านาม: ___ hôtel est près de la gare.", promptEn: "Choose the right article before hôtel:", options: ["Le", "La", "L'", "Les"], correctAnswer: "L'", hintTh: "hôtel ขึ้นต้นด้วย h ไม่ออกเสียง", explanationTh: "ลดรูป le เป็น l' → L'hôtel", explanationEn: "Elide to L' before silent h." },
      { id: "gr-fr-a1-2", kind: "mcq", promptTh: "J'ai acheté ___ pomme rouge. (แอปเปิลหนึ่งลูก — เพศหญิง)", promptEn: "Choose the feminine indefinite article:", options: ["un", "une", "le", "des"], correctAnswer: "une", hintTh: "pomme เป็นเพศหญิง", explanationTh: "เพศหญิงไม่เจาะจงใช้ une", explanationEn: "Feminine singular indefinite article is une." },
      { id: "gr-fr-a1-3", kind: "fill", promptTh: "เติมคำนำหน้านามชี้เฉพาะพหูพจน์: ___ fleurs sont belles.", promptEn: "Fill the plural definite article: ___ fleurs sont belles.", correctAnswer: "Les", hintTh: "ขึ้นต้นประโยคตัวพิมพ์ใหญ่", explanationTh: "พหูพจน์ชี้เฉพาะใช้ Les", explanationEn: "Plural definite article is Les." },
    ],
    xpReward: 25,
  },
  {
    id: "gr-fr-a2-passe-compose",
    languageCode: "fr",
    level: "A2",
    category: "tenses_aspect",
    order: 2,
    title: "Passé Composé (avoir vs. être)",
    titleTh: "อดีตกาล Passé Composé กับ avoir และ être",
    summaryTh: "เล่าเหตุการณ์ที่จบแล้วในอดีต พร้อมกริยาเคลื่อนที่ที่ใช้ être และต้องสอดคล้องเพศ/พจน์",
    summaryEn: "Forming completed past events and choosing between avoir and être.",
    explanationTh:
      "Passé Composé สร้างจาก กริยาช่วย (avoir/être ผันตามปัจจุบัน) + กริยาช่องอดีต (participe passé) กริยาส่วนใหญ่ใช้ avoir ส่วนกริยาเคลื่อนที่ 16 ตัว (เช่น aller, venir, partir, arriver) และกริยาสะท้อนตัวใช้ être",
    explanationEn:
      "Passé Composé combines present-tense avoir/être with the past participle. Most verbs take avoir; motion/change-of-state verbs and reflexive verbs take être and agree in gender/number with the subject.",
    structure: "S + avoir/être (Present) + Participe Passé (+ e/s ถ้าใช้ être)",
    usageRulesTh: [
      "เมื่อใช้ être ต้องผันท้ายกริยาให้ตรงเพศ/พจน์ประธาน (เช่น Elle est allée)",
      "คำช่วย avoir ปกติไม่เปลี่ยนรูปตามประธาน (Elle a mangé)",
    ],
    usageRulesEn: [
      "Agree the past participle with the subject after être.",
      "With avoir, the past participle does not agree with the subject.",
    ],
    examples: [
      { target: "J'ai visité Lyon hier.", reading: "เช วี-ซี-เต ลียง อี-แยร์", meaningTh: "เมื่อวานฉันไปเที่ยวลียงมา", meaningEn: "Regular avoir + -é participle." },
      { target: "Elle est arrivée à l'heure.", reading: "แอล แอ-ตา-รี-เว อา เลอร์", meaningTh: "เธอมาถึงตรงเวลา", meaningEn: "Feminine agreement with être." },
      { target: "Nous sommes partis tôt.", reading: "นู ซอม ปาร์-ตี โต", meaningTh: "พวกเราออกเดินทางแต่เช้า", meaningEn: "Plural agreement with être." },
    ],
    commonMistakes: [
      { wrong: "J'ai allé à Paris.", right: "Je suis allé à Paris.", reasonTh: "aller เป็นกริยาเคลื่อนที่ ต้องใช้ être", reasonEn: "aller takes être, not avoir." },
      { wrong: "Elle est allé.", right: "Elle est allée.", reasonTh: "ประธานหญิงต้องเติม -e ที่ท้าย allée", reasonEn: "Add -e for feminine subjects with être." },
    ],
    exercises: [
      { id: "gr-fr-a2-1", kind: "mcq", promptTh: "เลือกประโยคที่ถูกต้อง (ฉันเป็นผู้หญิงและไปที่ปารีส)", promptEn: "Select the correct feminine sentence:", options: ["J'ai allée à Paris.", "Je suis allée à Paris.", "Je suis allé à Paris.", "Je vais allée à Paris."], correctAnswer: "Je suis allée à Paris.", hintTh: "aller ใช้ être + ประธานหญิงเติม -e", explanationTh: "Je suis allée ถูกต้องทั้งกริยาช่วยและเพศ", explanationEn: "Use être and add -e for feminine agreement." },
      { id: "gr-fr-a2-2", kind: "mcq", promptTh: "Nous ___ mangé au restaurant.", promptEn: "Choose the auxiliary for manger:", options: ["sommes", "avons", "allons", "êtes"], correctAnswer: "avons", hintTh: "manger ใช้ avoir", explanationTh: "manger ผันคู่กับ avoir → avons mangé", explanationEn: "manger takes avoir." },
      { id: "gr-fr-a2-3", kind: "fill", promptTh: "เติมคำช่วยของ venir (อดีต): Il ___ venu ce matin.", promptEn: "Fill the auxiliary for venir: Il ___ venu ce matin.", correctAnswer: "est", hintTh: "venir เป็นกริยาเคลื่อนที่ใช้ être", explanationTh: "Il + est venu", explanationEn: "Use 'est' for Il with être verbs." },
    ],
    xpReward: 30,
  },
  {
    id: "gr-fr-b1-imparfait",
    languageCode: "fr",
    level: "B1",
    category: "tenses_aspect",
    order: 3,
    title: "Imparfait vs. Passé Composé",
    titleTh: "การเล่าเรื่องอดีต: Imparfait เทียบกับ Passé Composé",
    summaryTh: "แยกระหว่างฉากหลัง/นิสัยในอดีตกับเหตุการณ์ที่เกิดขึ้นจบแล้ว",
    summaryEn: "Setting background scenes and habits (Imparfait) vs. foreground events (Passé Composé).",
    explanationTh:
      "Imparfait ใช้บรรยายฉากหลัง สภาพอากาศ อายุ อารมณ์ หรือกิจวัตรที่ทำเป็นประจำในอดีต ส่วน Passé Composé ใช้เล่าเหตุการณ์เฉพาะครั้งที่เกิดขึ้นและจบสมบูรณ์ (มักเข้ามาแทรกฉากหลัง)",
    explanationEn:
      "Use Imparfait for ongoing states, weather, descriptions, and repeated past habits. Use Passé Composé for specific completed events that advance the story.",
    structure: "Imparfait: ราก nous ปัจจุบัน + -ais/-ais/-ait/-ions/-iez/-aient",
    usageRulesTh: [
      "ข้อยกเว้นรากเดียวของ Imparfait คือ être → ét- (j'étais, il était)",
      "มักใช้คู่กันกับคำว่า quand (ขณะที่...ก็...)",
    ],
    usageRulesEn: [
      "Only irregular Imparfait stem: être → ét-.",
      "Combine both tenses naturally in narratives.",
    ],
    examples: [
      { target: "Il pleuvait quand je suis sorti.", reading: "อิล เปลอ-แว กอง เชอ ซุย ซอร์-ตี", meaningTh: "ฝนกำลังตกอยู่ตอนที่ฉันเดินออกไป", meaningEn: "Weather background + sudden event." },
      { target: "Quand j'étais enfant, je lisais beaucoup.", reading: "กอง เช-แต ออง-ฟอง เชอ ลี-แซ โบ-กู", meaningTh: "ตอนเป็นเด็ก ฉันอ่านหนังสือเยอะมาก", meaningEn: "Repeated childhood habit." },
      { target: "Elle dormait déjà lorsque tu as appelé.", reading: "แอล ดอร์-แม เด-ชา ลอร์สก์ ตู อา ซาป-เปอ-เล", meaningTh: "เธอนอนหลับไปแล้วตอนที่เธอโทรมา", meaningEn: "Ongoing state interrupted by a call." },
    ],
    commonMistakes: [
      { wrong: "Quand j'ai été jeune, j'ai aimé le foot.", right: "Quand j'étais jeune, j'aimais le foot.", reasonTh: "อายุและความชอบทั่วไปในอดีตใช้ Imparfait", reasonEn: "Use Imparfait for past age and habitual likes." },
      { wrong: "Hier, je lisais un email et je répondais une fois.", right: "Hier, j'ai lu un e-mail et j'ai répondu.", reasonTh: "เหตุการณ์ที่ทำจบครั้งเดียวเมื่อวานใช้ Passé Composé", reasonEn: "Use Passé Composé for single completed events." },
    ],
    exercises: [
      { id: "gr-fr-b1-1", kind: "mcq", promptTh: "Quand il ___ petit, il habitait à Nice.", promptEn: "Choose Imparfait of être for 'il':", options: ["est", "était", "a été", "sera"], correctAnswer: "était", hintTh: "ราก Imparfait ของ être คือ ét-", explanationTh: "บรรยายสภาพตอนเด็กใช้ Imparfait → était", explanationEn: "Use était for ongoing childhood state." },
      { id: "gr-fr-b1-2", kind: "mcq", promptTh: "Je ___ quand le téléphone a sonné.", promptEn: "Ongoing action interrupted by a call:", options: ["mange", "ai mangé", "mangeais", "mangerai"], correctAnswer: "mangeais", hintTh: "กำลังกินอยู่ (Imparfait)", explanationTh: "mangeais = กำลังกินอยู่ตอนนั้น", explanationEn: "Imparfait expresses the ongoing action." },
      { id: "gr-fr-b1-3", kind: "fill", promptTh: "เติม Imparfait ของ être (ประธาน je): Quand j'___ à l'école...", promptEn: "Fill Imparfait of être (je): Quand j'___ à l'école...", correctAnswer: "étais", hintTh: "ét + ais", explanationTh: "je + étais", explanationEn: "The Imparfait form for je is étais." },
    ],
    xpReward: 35,
  },
  {
    id: "gr-fr-b2-subjonctif",
    languageCode: "fr",
    level: "B2",
    category: "conditionals_mood",
    order: 4,
    title: "Le Subjonctif Présent",
    titleTh: "มาลาสมมติ (Le Subjonctif Présent)",
    summaryTh: "แสดงความจำเป็น ความหวัง อารมณ์ และความสงสัยหลังโครงสร้าง il faut que / bien que",
    summaryEn: "Expressing necessity, emotion, doubt, and concession after trigger phrases.",
    explanationTh:
      "Subjonctif เป็นมาลาสำคัญในภาษาฝรั่งเศส ใช้หลังคำเชื่อมแสดงความจำเป็น (il faut que), ความรู้สึก (je suis content que), ความต้องการ (je veux que), หรือความขัดแย้ง (bien que)",
    explanationEn:
      "Trigger the subjunctive after expressions of necessity (il faut que), desire (vouloir que), emotion, doubt, and concessive conjunctions like bien que.",
    structure: "Il faut que / Bien que + S + V (Subjonctif: -e, -es, -e, -ions, -iez, -ent)",
    usageRulesTh: [
      "กริยาอปกติที่ต้องจำ: être → sois, avoir → aie, faire → fasse, aller → aille",
      "ถ้าประธานเดียวกันทั้งสองฝั่งให้ใช้ Infinitive แทน (Il faut partir)",
    ],
    usageRulesEn: [
      "Key irregulars: être (sois), avoir (aie), faire (fasse), aller (aille).",
      "Use infinitive instead of subjunctive when there is only one subject.",
    ],
    examples: [
      { target: "Il faut que tu sois patient.", reading: "อิล โฟ เกอ ตู ซัว ปา-ซี-ยอง", meaningTh: "เธอจำเป็นต้องใจเย็น ๆ นะ", meaningEn: "Irregular subjunctive of être." },
      { target: "Bien qu'il pleuve, nous sortons.", reading: "แบียง กิล เปลิฟ นู ซอร์-ตง", meaningTh: "แม้ว่าฝนจะตก พวกเราก็จะออกไปข้างนอก", meaningEn: "Concession bien que + subjunctive." },
      { target: "Je veux que vous fassiez attention.", reading: "เชอ เวอ เกอ วู ฟา-ซี-เย อา-ตอง-ซี-ยง", meaningTh: "ฉันอยากให้พวกคุณระมัดระวัง", meaningEn: "Desire trigger with faire." },
    ],
    commonMistakes: [
      { wrong: "Il faut que tu es prêt.", right: "Il faut que tu sois prêt.", reasonTh: "หลัง il faut que ต้องใช้ Subjonctif (sois)", reasonEn: "Use subjunctive sois after il faut que." },
      { wrong: "Bien qu'il est tard.", right: "Bien qu'il soit tard.", reasonTh: "bien que บังคับใช้ Subjonctif เสมอ", reasonEn: "bien que always triggers the subjunctive." },
    ],
    exercises: [
      { id: "gr-fr-b2-1", kind: "mcq", promptTh: "Il faut que nous ___ à l'heure. (être)", promptEn: "Select the subjunctive of être for nous:", options: ["sommes", "soyons", "étions", "serons"], correctAnswer: "soyons", hintTh: "รูป nous ของ Subjonctif กริยา être", explanationTh: "être (nous) ใน Subjonctif คือ soyons", explanationEn: "The nous subjunctive of être is soyons." },
      { id: "gr-fr-b2-2", kind: "mcq", promptTh: "Bien qu'elle ___ fatiguée, elle continue.", promptEn: "Choose the subjunctive form after Bien que:", options: ["est", "soit", "était", "sera"], correctAnswer: "soit", hintTh: "รูป elle ของ être ใน Subjonctif", explanationTh: "bien que บังคับใช้ soit", explanationEn: "bien que takes subjunctive soit." },
      { id: "gr-fr-b2-3", kind: "fill", promptTh: "เติม Subjonctif ของ aller (je): Il faut que j'___ au bureau.", promptEn: "Fill subjunctive of aller (je):", correctAnswer: "aille", hintTh: "a-i-l-l-e", explanationTh: "aller (je) → aille", explanationEn: "Subjunctive of aller for je is aille." },
    ],
    xpReward: 40,
  },
  {
    id: "gr-fr-c1-dont-pronoun",
    languageCode: "fr",
    level: "C1",
    category: "clauses_connectors",
    order: 5,
    title: "Relative Pronouns: dont & lequel",
    titleTh: "สรรพนามเชื่อม dont และ lequel ระดับสูง",
    summaryTh: "เชื่อมอนุประโยคที่ต้องอาศัยบุพบท de, avec, pour, sur อย่างสละสลวย",
    summaryEn: "Handling prepositional relative clauses cleanly using dont and lequel.",
    explanationTh:
      "dont ใช้แทนคำนามที่มีบุพบท de อยู่ข้างหน้า (parler de, avoir besoin de, être fier de) ส่วน lequel / laquelle / lesquels / lesquelles ใช้ตามหลังบุพบทอื่น ๆ เช่น pour, avec, sur, dans",
    explanationEn:
      "Use dont whenever the verb or adjective requires 'de'. Use agreed forms of lequel after other prepositions (avec lequel, pour laquelle, sur lesquels).",
    structure: "N + dont + S + V (แทน de + N)  |  N + [บุพบท] + lequel/laquelle/lesquels",
    usageRulesTh: [
      "หลัง dont ห้ามเติม de ซ้ำอีก",
      "lequel ต้องผันตามเพศและพจน์ของคำนามข้างหน้า",
    ],
    usageRulesEn: [
      "Never leave a redundant 'de' in a clause already introduced by dont.",
      "Match lequel to the noun's gender and number.",
    ],
    examples: [
      { target: "Voici le projet dont je t'ai parlé.", reading: "วัว-ซี เลอ โปร-เช ดง เชอ เต ปาร์-เล", meaningTh: "นี่คือโปรเจกต์ที่ฉันเคยเล่าให้เธอฟัง", meaningEn: "parler de → dont." },
      { target: "C'est la raison pour laquelle nous avons changé d'avis.", reading: "แซ ลา แร-ซง ปูร์ ลา-แกล นู ซา-วง ชอง-เช ดา-วี", meaningTh: "นี่คือเหตุผลที่พวกเราเปลี่ยนใจ", meaningEn: "Feminine pour laquelle." },
      { target: "L'auteur dont le roman a gagné est français.", reading: "โล-เตอร์ ดง เลอ โร-มอง อา กา-เญ แอ ฟรอง-แซ", meaningTh: "นักเขียนเจ้าของนวนิยายที่ชนะรางวัลเป็นชาวฝรั่งเศส", meaningEn: "Possessive dont + definite article." },
    ],
    commonMistakes: [
      { wrong: "Le film que j'ai parlé.", right: "Le film dont j'ai parlé.", reasonTh: "parler de ใช้ dont ไม่ใช่ que", reasonEn: "parler de requires dont." },
      { wrong: "La clé avec qui j'ouvre la porte.", right: "La clé avec laquelle j'ouvre la porte.", reasonTh: "สิ่งของ (clé) หลัง avec ใช้ laquelle ไม่ใช่ qui", reasonEn: "Use laquelle for feminine things after prepositions." },
    ],
    exercises: [
      { id: "gr-fr-c1-1", kind: "mcq", promptTh: "C'est l'outil ___ j'ai besoin. (avoir besoin de)", promptEn: "Select the relative pronoun for 'avoir besoin de':", options: ["que", "qui", "dont", "où"], correctAnswer: "dont", hintTh: "avoir besoin de มีบุพบท de", explanationTh: "โครงสร้างที่ต้องใช้ de จะแทนด้วย dont", explanationEn: "Use dont whenever 'de' is required." },
      { id: "gr-fr-c1-2", kind: "mcq", promptTh: "La réunion à ___ nous participons commence à 10h.", promptEn: "Choose the agreed pronoun for feminine réunion:", options: ["lequel", "laquelle", "lesquels", "dont"], correctAnswer: "laquelle", hintTh: "réunion เป็นเพศหญิงเอกพจน์", explanationTh: "à + laquelle", explanationEn: "Match feminine singular 'laquelle'." },
      { id: "gr-fr-c1-3", kind: "fill", promptTh: "เติมสรรพนามเชื่อมแทน de: Le livre ___ je suis fier est publié.", promptEn: "Fill the relative pronoun (être fier de):", correctAnswer: "dont", hintTh: "être fier de → ___", explanationTh: "ใช้ dont แทน de ce livre", explanationEn: "Use dont with être fier de." },
    ],
    xpReward: 45,
  },
  {
    id: "gr-fr-c2-inversion-literary",
    languageCode: "fr",
    level: "C2",
    category: "discourse_style",
    order: 6,
    title: "Inversion après Adverbes & Concordance",
    titleTh: "การสลับรูปกริยาหลังคำเชื่อมระดับวรรณศิลป์ C2",
    summaryTh: "ยกระดับงานเขียนด้วย à peine, ainsi, sans doute และการคุมน้ำเสียงการทูต",
    summaryEn: "Mastering stylistic inversion after à peine, aussi, ainsi, and literary nuance.",
    explanationTh:
      "ในภาษาเขียนระดับ C2 เมื่อวางคำอย่าง à peine (แทบจะทันทีที่), ainsi (ดังนั้น), aussi (เหตุนี้เอง), sans doute (เป็นไปได้อย่างยิ่ง) ไว้ต้นประโยค มักสลับตำแหน่งกริยากับประธานพร้อมขีดกลางเพื่อความประณีตทางภาษา",
    explanationEn:
      "In formal/literary French, placing à peine, ainsi, aussi ('therefore'), or sans doute sentence-initially triggers stylish subject-verb inversion.",
    structure: "À peine / Ainsi / Aussi + V-Pronom (เช่น À peine eut-il fini...)",
    usageRulesTh: [
      "aussi ที่ต้นประโยค + inversion แปลว่า 'ดังนั้นจึง' ไม่ได้แปลว่า 'ด้วย'",
      "เติม -t- คั่นระหว่างสระเพื่อความลื่นไหลในการออกเสียง (a-t-il)",
    ],
    usageRulesEn: [
      "Initial 'aussi' with inversion means 'therefore', not 'also'.",
      "Insert euphonic -t- between vowels (parle-t-il).",
    ],
    examples: [
      { target: "À peine est-il arrivé que la séance a commencé.", reading: "อา แปน แอ-ติล อา-รี-เว เกอ ลา เซ-ยองส์ อา กอ-มอง-เซ", meaningTh: "เขามาถึงแทบไม่ทันไร การประชุมก็เริ่มขึ้นทันที", meaningEn: "Literary inversion after à peine." },
      { target: "Aussi avons-nous décidé de reporter le lancement.", reading: "โอ-ซี อา-วง นู เด-ซี-เด เดอ เรอ-ปอร์-เต เลอ ลอง-เซอ-มอง", meaningTh: "ด้วยเหตุนี้ พวกเราจึงตัดสินใจเลื่อนการเปิดตัว", meaningEn: "Formal causal aussi." },
      { target: "Sans doute faut-il reconsidérer cette hypothèse.", reading: "ซอง ดูต โฟ-ติล เรอ-กอง-ซี-เด-เร แซต อี-โป-แตซ", meaningTh: "ไม่ต้องสงสัยเลยว่าควรพิจารณาสัมมติฐานนี้ใหม่อีกครั้ง", meaningEn: "Measured diplomatic framing." },
    ],
    commonMistakes: [
      { wrong: "Aussi il a décidé de partir.", right: "Aussi a-t-il décidé de partir.", reasonTh: "เมื่อ aussi อยู่ต้นประโยคในความหมาย 'ดังนั้น' ต้องทำ Inversion", reasonEn: "Invert verb and pronoun after causal initial 'aussi'." },
      { wrong: "À peine a il fini.", right: "À peine a-t-il fini.", reasonTh: "ต้องเติม -t- คั่นระหว่าง a กับ il", reasonEn: "Add euphonic -t- between vowels." },
    ],
    exercises: [
      { id: "gr-fr-c2-1", kind: "mcq", promptTh: "Aussi ___ décidé de modifier le plan.", promptEn: "Choose the inverted form for 'nous':", options: ["nous avons", "avons-nous", "avions nous", "nous avions"], correctAnswer: "avons-nous", hintTh: "Inversion หลัง aussi", explanationTh: "avons-nous ทำให้ประโยคหมายถึง 'ดังนั้นพวกเราจึง'", explanationEn: "Formal causal aussi triggers avons-nous." },
      { id: "gr-fr-c2-2", kind: "mcq", promptTh: "ความหมายของ aussi ใน 'Aussi faut-il agir vite.' คือข้อใด", promptEn: "What does initial 'aussi' mean here?", options: ["ด้วยเหมือนกัน", "ดังนั้น/ด้วยเหตุนี้", "บางที", "แม้ว่า"], correctAnswer: "ดังนั้น/ด้วยเหตุนี้", hintTh: "สังเกตการทำ Inversion", explanationTh: "aussi + inversion แปลว่า 'ดังนั้นจึง'", explanationEn: "Inverted initial 'aussi' means 'therefore'." },
      { id: "gr-fr-c2-3", kind: "fill", promptTh: "เติมตัวอักษรเชื่อมเสียงตรงกลาง: À peine a-___-il ouvert la lettre.", promptEn: "Fill the euphonic letter: À peine a-___-il ouvert...", correctAnswer: "t", hintTh: "เชื่อมระหว่าง a กับ il", explanationTh: "ใช้ -t- → a-t-il", explanationEn: "Insert 't' for French liaison." },
    ],
    xpReward: 50,
  },
];
