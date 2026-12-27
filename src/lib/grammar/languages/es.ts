import type { GrammarTopic } from "../types";

export const GRAMMAR_ES_TOPICS: GrammarTopic[] = [
  {
    id: "gr-es-a1-ser-estar",
    languageCode: "es",
    level: "A1",
    category: "sentence_basics",
    order: 1,
    title: "Ser vs. Estar (Two Ways to Say 'to be')",
    titleTh: "ความแตกต่างระหว่าง Ser และ Estar",
    summaryTh: "แยกลักษณะถาวร/ตัวตน (Ser) ออกจากตำแหน่ง/อารมณ์ชั่วคราว (Estar)",
    summaryEn: "Mastering essential identity/essence (ser) vs. location/condition (estar).",
    explanationTh:
      "ภาษาสเปนมีคำว่า 'เป็น/อยู่/คือ' สองคำ: **Ser** ใช้กับลักษณะถาวร สัญชาติ อาชีพ เวลา และตัวตน ส่วน **Estar** ใช้กับตำแหน่งที่ตั้ง (อยู่ที่ไหน) อารมณ์ความรู้สึก และสภาพที่เปลี่ยนแปลงได้",
    explanationEn:
      "Use 'ser' for identity, origin, profession, time, and inherent traits. Use 'estar' for physical locations, temporary feelings, and changing conditions.",
    structure: "Ser: soy/eres/es/somos/son  |  Estar: estoy/estás/está/estamos/están",
    usageRulesTh: [
      "จำย่อ: DOCTOR (Ser) · PLACE (Estar: Position, Location, Action, Condition, Emotion)",
      "Madrid está en España. (ใช้ estar สำหรับตำแหน่งทางภูมิศาสตร์)",
    ],
    usageRulesEn: [
      "Use estar even for permanent geographic locations.",
      "Soy aburrido (I am boring) vs. Estoy aburrido (I am bored).",
    ],
    examples: [
      { target: "Soy profesora de español.", reading: "ซอย โปร-เฟ-โซ-รา เด เอส-ปา-ญอล", meaningTh: "ฉันเป็นครูสอนภาษาสเปน", meaningEn: "Profession uses ser." },
      { target: "Bangkok está en Tailandia.", reading: "บัง-กอก เอส-ตา เอน ไท-ลัน-ดิ-อา", meaningTh: "กรุงเทพฯ ตั้งอยู่ในประเทศไทย", meaningEn: "Location uses estar." },
      { target: "Hoy estoy muy cansado.", reading: "ออย เอส-ตอย มุย กัน-ซา-โด", meaningTh: "วันนี้ฉันรู้สึกเหนื่อยมาก", meaningEn: "Temporary feeling uses estar." },
    ],
    commonMistakes: [
      { wrong: "El banco es cerca del hotel.", right: "El banco está cerca del hotel.", reasonTh: "ตำแหน่งสถานที่ต้องใช้ estar เสมอ", reasonEn: "Always use estar for location." },
      { wrong: "Estoy japonés.", right: "Soy japonés.", reasonTh: "สัญชาติใช้ ser ไม่ใช้ estar", reasonEn: "Nationality requires ser." },
    ],
    exercises: [
      { id: "gr-es-a1-1", kind: "mcq", promptTh: "¿Dónde ___ la estación de tren?", promptEn: "Choose ser or estar for location:", options: ["es", "está", "soy", "son"], correctAnswer: "está", hintTh: "ถามตำแหน่งสถานที่", explanationTh: "บอกตำแหน่งที่ตั้งต้องใช้ está", explanationEn: "Locations always take estar." },
      { id: "gr-es-a1-2", kind: "mcq", promptTh: "Nosotros ___ de Tailandia.", promptEn: "Choose ser or estar for origin:", options: ["estamos", "somos", "son", "están"], correctAnswer: "somos", hintTh: "บอกถิ่นกำเนิด/สัญชาติ", explanationTh: "ถิ่นกำเนิดใช้ ser → somos", explanationEn: "Origin requires ser (somos)." },
      { id: "gr-es-a1-3", kind: "fill", promptTh: "เติมคำบอกความรู้สึกตอนนี้ (yo): ___ muy feliz hoy.", promptEn: "Fill estar (yo): ___ muy feliz hoy.", correctAnswer: "Estoy", hintTh: "estar สำหรับประธาน yo", explanationTh: "อารมณ์วันนี้ใช้ Estoy", explanationEn: "Temporary emotion uses Estoy." },
    ],
    xpReward: 25,
  },
  {
    id: "gr-es-a2-preterito-imperfecto",
    languageCode: "es",
    level: "A2",
    category: "tenses_aspect",
    order: 2,
    title: "Pretérito Indefinido vs. Imperfecto",
    titleTh: "อดีตกาล Indefinido และ Imperfecto",
    summaryTh: "เล่าเหตุการณ์ที่จบแล้วชัดเจน เทียบกับกิจวัตรและฉากหลังในอดีต",
    summaryEn: "Finished past events vs. recurring habits and background scenes.",
    explanationTh:
      "Pretérito Indefinido ใช้กับเหตุการณ์ที่เกิดครั้งเดียวและจบลงแล้ว (ayer, la semana pasada) ส่วน Imperfecto ใช้เล่าเรื่องที่ทำเป็นประจำในอดีต อายุ เวลา และฉากหลัง",
    explanationEn:
      "Indefinido marks completed single events with clear boundaries. Imperfecto describes past habits, background descriptions, age, and ongoing actions.",
    structure: "Indefinido (-ar): -é,-aste,-ó,-amos,-aron  |  Imperfecto (-ar): -aba,-abas,-aba,-ábamos,-aban",
    usageRulesTh: [
      "คำบอก Indefinido: ayer, anoche, el año pasado",
      "คำบอก Imperfecto: siempre, todos los días, cuando era niño",
    ],
    usageRulesEn: [
      "Trigger Indefinido with ayer, anoche, el lunes pasado.",
      "Trigger Imperfecto with siempre, de niño, mientras.",
    ],
    examples: [
      { target: "Ayer compré un diccionario.", reading: "อา-เยร์ กอม-เปร อุน ดิก-ซิ-โอ-นา-ริ-โอ", meaningTh: "เมื่อวานฉันซื้อพจนานุกรมหนึ่งเล่ม", meaningEn: "Completed purchase yesterday." },
      { target: "De niño, siempre jugaba en el parque.", reading: "เด นี-โญ ซิ-เอ็ม-เปร คู-กา-บา เอน เอล ปาร์-เก", meaningTh: "ตอนเด็กฉันเล่นที่สวนสาธารณะเสมอ", meaningEn: "Habitual childhood action." },
      { target: "Mientras estudiaba, llegó mi amiga.", reading: "มิ-เอน-ตราส เอส-ตู-ดิ-อา-บา เย-โก มี อา-มี-กา", meaningTh: "ขณะที่กำลังอ่านหนังสือ เพื่อนก็มาถึง", meaningEn: "Interrupted ongoing past action." },
    ],
    commonMistakes: [
      { wrong: "Ayer compraba pan (เมื่อซื้อครั้งเดียวจบ).", right: "Ayer compré pan.", reasonTh: "มี ayer ชัดเจนและจบแล้ว ใช้ Indefinido", reasonEn: "Use Indefinido for completed single events." },
      { wrong: "Cuando fui niño, vivía aquí.", right: "Cuando era niño, vivía aquí.", reasonTh: "บอกวัยในอดีตใช้ Imperfecto (era)", reasonEn: "Past age always uses Imperfecto." },
    ],
    exercises: [
      { id: "gr-es-a2-1", kind: "mcq", promptTh: "Anoche nosotros ___ en un restaurante mexicano.", promptEn: "Choose completed past of cenar (nosotros):", options: ["cenábamos", "cenamos", "cenamos ayer", "cenan"], correctAnswer: "cenamos", hintTh: "anoche = เมื่อคืนนี้", explanationTh: "เหตุการณ์จบแล้วเมื่อคืนใช้ cenamos", explanationEn: "Finished past event takes Indefinido." },
      { id: "gr-es-a2-2", kind: "mcq", promptTh: "Cuando ___ diez años, vivía en Sevilla.", promptEn: "Choose Imperfecto of tener (yo) for age:", options: ["tuve", "tenía", "tengo", "tendré"], correctAnswer: "tenía", hintTh: "บอกอายุในอดีต", explanationTh: "Imperfecto ของ tener คือ tenía", explanationEn: "Use tenía for past age." },
      { id: "gr-es-a2-3", kind: "fill", promptTh: "เติม Imperfecto ของ ser (yo): Cuando ___ niño, cantaba mucho.", promptEn: "Fill Imperfecto of ser (yo):", correctAnswer: "era", hintTh: "รูปอดีตบรรยายวัยของ ser", explanationTh: "Imperfecto ของ ser คือ era", explanationEn: "Use era for childhood description." },
    ],
    xpReward: 30,
  },
  {
    id: "gr-es-b1-por-para",
    languageCode: "es",
    level: "B1",
    category: "particles_articles",
    order: 3,
    title: "Por vs. Para (Cause vs. Purpose)",
    titleTh: "การใช้บุพบท Por และ Para ให้ถูกต้อง",
    summaryTh: "แยกสาเหตุ ระยะเวลา การแลกเปลี่ยน (por) ออกจากเป้าหมาย ผู้รับ กำหนดส่ง (para)",
    summaryEn: "Distinguishing cause/exchange/duration (por) from purpose/recipient/deadline (para).",
    explanationTh:
      "ทั้งคู่แปลคล้าย 'เพื่อ/สำหรับ/เพราะ' แต่ **Por** เน้นสาเหตุ, ระยะเวลา, การผ่านทาง, การแลกเปลี่ยนเงิน ส่วน **Para** เน้นเป้าหมาย (in order to), ผู้รับ, กำหนดส่ง (deadline) และปลายทาง",
    explanationEn:
      "Use 'por' for cause, duration, exchange/price, means, and movement through. Use 'para' for purpose (+ infinitive), recipient, deadline, and destination.",
    structure: "por + สาเหตุ/ราคา/ระยะเวลา  |  para + V-inf / ผู้รับ / กำหนดส่ง",
    usageRulesTh: [
      "Estudio para aprender. (เป้าหมาย + กริยาไม่ผัน)",
      "Gracias por tu ayuda. (สาเหตุ/ขอบคุณสำหรับ)",
    ],
    usageRulesEn: [
      "Always pair 'para' with an infinitive for 'in order to'.",
      "Use 'por' after gracias and pagar (price).",
    ],
    examples: [
      { target: "Este regalo es para ti.", reading: "เอส-เต เร-กา-โล เอส ปา-รา ติ", meaningTh: "ของขวัญชิ้นนี้สำหรับเธอ", meaningEn: "Recipient takes para." },
      { target: "Pagué diez euros por el libro.", reading: "ปา-เก ดิ-เอส เอย์-โรส ปอร์ เอล ลี-โบร", meaningTh: "ฉันจ่ายสิบยูโรสำหรับหนังสือเล่มนี้", meaningEn: "Exchange/price takes por." },
      { target: "Necesito el informe para el lunes.", reading: "เน-เซ-ซี-โต เอล อิน-ฟอร์-เม ปา-รา เอล ลู-เนส", meaningTh: "ฉันต้องใช้รายงานภายในวันจันทร์", meaningEn: "Deadline takes para." },
    ],
    commonMistakes: [
      { wrong: "Gracias para venir.", right: "Gracias por venir.", reasonTh: "หลัง gracias ใช้ por เสมอ", reasonEn: "Use por for gratitude/cause." },
      { wrong: "Estudio por aprobar.", right: "Estudio para aprobar.", reasonTh: "บอกเป้าหมายของการเรียนใช้ para", reasonEn: "Purpose requires para + infinitive." },
    ],
    exercises: [
      { id: "gr-es-b1-1", kind: "mcq", promptTh: "Gracias ___ la invitación.", promptEn: "Choose por or para:", options: ["por", "para"], correctAnswer: "por", hintTh: "เหตุผลของการขอบคุณ", explanationTh: "หลัง gracias ใช้ por เสมอ", explanationEn: "Always use por after gracias." },
      { id: "gr-es-b1-2", kind: "mcq", promptTh: "La tarea es ___ mañana.", promptEn: "Choose por or para for a deadline:", options: ["por", "para"], correctAnswer: "para", hintTh: "กำหนดส่งวันพรุ่งนี้", explanationTh: "กำหนดเวลาส่งใช้ para", explanationEn: "Deadlines require para." },
      { id: "gr-es-b1-3", kind: "fill", promptTh: "เติม por หรือ para: Camino ___ el parque cada mañana.", promptEn: "Fill por or para (walking through the park):", correctAnswer: "por", hintTh: "เคลื่อนที่ผ่านพื้นที่", explanationTh: "เดินผ่านสวนสาธารณะใช้ por", explanationEn: "Movement through a space uses por." },
    ],
    xpReward: 35,
  },
  {
    id: "gr-es-b2-subjuntivo",
    languageCode: "es",
    level: "B2",
    category: "conditionals_mood",
    order: 4,
    title: "Presente de Subjuntivo (WEIRDO)",
    titleTh: "มาลาสมมติ Presente de Subjuntivo",
    summaryTh: "สื่อความปรารถนา คำแนะนำ อารมณ์ และความไม่แน่นอนอย่างเจ้าของภาษา",
    summaryEn: "Using the subjunctive mood after wishes, emotions, recommendations, and doubt.",
    explanationTh:
      "ภาษาสเปนใช้ Subjuntivo หลังตัวกระตุ้น WEIRDO: Wishes (esperar que), Emotions (alegrarse de que), Impersonal expressions (es importante que), Recommendations (recomendar que), Doubt (dudar que), Ojalá",
    explanationEn:
      "Swap endings from present indicative: -ar verbs take -e/-es/-e/-emos/-en, and -er/-ir verbs take -a/-as/-a/-amos/-an after WEIRDO triggers.",
    structure: "Espero que / Es necesario que + S + Subjuntivo (-ar → -e | -er/-ir → -a)",
    usageRulesTh: [
      "สลับสระท้ายคำ: hablar → hable · comer → coma",
      "ต้องมีประธานสองตัวที่ต่างกัน (เมื่อประธานเดียวกันใช้ infinitive)",
    ],
    usageRulesEn: [
      "Switch thematic vowels: -ar → -e, -er/-ir → -a.",
      "Use infinitive when both clauses share the same subject.",
    ],
    examples: [
      { target: "Espero que tengas un buen viaje.", reading: "เอส-เป-โร เก เต็น-กัส อุน บเวน บิ-อา-เค", meaningTh: "หวังว่าเธอจะเดินทางโดยสวัสดิภาพนะ", meaningEn: "Wish trigger + tener subjunctive." },
      { target: "Es importante que practiques cada día.", reading: "เอส อิม-ปอร์-ตัน-เต เก ปรัก-ติ-เกส กา-ดา ดี-อา", meaningTh: "สำคัญมากที่เธอควรฝึกทุกวัน", meaningEn: "Impersonal trigger + -ar subjunctive." },
      { target: "Dudo que llueva esta tarde.", reading: "ดู-โด เก เย-วา เอส-ตา ตาร์-เด", meaningTh: "ฉันไม่ค่อยเชื่อว่าฝนจะตกบ่ายนี้", meaningEn: "Doubt trigger." },
    ],
    commonMistakes: [
      { wrong: "Espero que tienes éxito.", right: "Espero que tengas éxito.", reasonTh: "หลัง espero que ต้องใช้ Subjuntivo (tengas)", reasonEn: "Use tengas after espero que." },
      { wrong: "Es necesario que hablas claro.", right: "Es necesario que hables claro.", reasonTh: "-ar เปลี่ยนเป็น -e ใน Subjuntivo", reasonEn: "Swap -a- to -e- for -ar subjunctive." },
    ],
    exercises: [
      { id: "gr-es-b2-1", kind: "mcq", promptTh: "Quiero que tú ___ la verdad. (decir)", promptEn: "Choose subjunctive of decir (tú):", options: ["dices", "digas", "dijiste", "dirás"], correctAnswer: "digas", hintTh: "ราก yo ของ decir คือ dig- + -as", explanationTh: "quiero que บังคับใช้ digas", explanationEn: "Use digas after quiero que." },
      { id: "gr-es-b2-2", kind: "mcq", promptTh: "Es mejor que nosotros ___ pronto. (salir)", promptEn: "Choose subjunctive of salir (nosotros):", options: ["salimos", "salgamos", "salíamos", "saldremos"], correctAnswer: "salgamos", hintTh: "salgo → salg- + -amos", explanationTh: "ใช้ salgamos หลัง es mejor que", explanationEn: "Use salgamos after impersonal recommendations." },
      { id: "gr-es-b2-3", kind: "fill", promptTh: "เติม Subjuntivo ของ hablar (tú): Ojalá que ___ español pronto.", promptEn: "Fill subjunctive of hablar (tú):", correctAnswer: "hables", hintTh: "สลับ -a- เป็น -e-", explanationTh: "hablar (tú) → hables", explanationEn: "Ojalá triggers hables." },
    ],
    xpReward: 40,
  },
  {
    id: "gr-es-c1-si-clauses",
    languageCode: "es",
    level: "C1",
    category: "conditionals_mood",
    order: 5,
    title: "Hypothetical Clauses (Si + Imperfecto / Pluscuamperfecto de Subjuntivo)",
    titleTh: "ประโยคเงื่อนไขสมมติขั้นสูงด้วย Si + Subjuntivo",
    summaryTh: "ตั้งสมมติฐานปัจจุบันและย้อนคิดเหตุการณ์ในอดีตอย่างแม่นยำ",
    summaryEn: "Mastering unreal present and counterfactual past Spanish conditionals.",
    explanationTh:
      "เงื่อนไขสมมติปัจจุบัน: Si + Imperfecto de Subjuntivo (-ra/-se), + Condicional Simple · เงื่อนไขตรงข้ามอดีต: Si + hubiera + Participio, + habría + Participio",
    explanationEn:
      "Unreal present: Si + imperfect subjunctive, conditional. Counterfactual past: Si + pluperfect subjunctive (hubiera + pp), conditional perfect (habría + pp).",
    structure: "Si + tuviera / hubiera tenido, + haría / habría hecho",
    usageRulesTh: [
      "หลัง Si ห้ามใช้ Presente de Subjuntivo หรือ Condicional",
      "เลือกใช้ -ra หรือ -se ก็ได้ (ภาษาพูดนิยม -ra มากกว่า)",
    ],
    usageRulesEn: [
      "Never put conditional (-ría) immediately after 'si'.",
      "Both -ra and -se imperfect subjunctive forms are correct.",
    ],
    examples: [
      { target: "Si tuviera más tiempo, estudiaría música.", reading: "ซี ตู-บิ-เอ-รา มัส ติ-เอ็ม-โป เอส-ตู-ดิ-อา-รี-อา มู-ซิ-กา", meaningTh: "ถ้าฉันมีเวลามากกว่านี้ ฉันคงเรียนดนตรี", meaningEn: "Unreal present conditional." },
      { target: "Si hubieras llamado antes, habríamos salido juntos.", reading: "ซี อู-บิ-เอ-ราส ยา-มา-โด อัน-เตส อา-บรี-อา-โมส ซา-ลี-โด คุน-โตส", meaningTh: "ถ้าเธอโทรมาก่อนหน้านี้ พวกเราคงออกไปด้วยกันแล้ว", meaningEn: "Counterfactual past conditional." },
      { target: "Si fuera tú, aceptaría el puesto.", reading: "ซี เฟว-รา ตู อา-เซป-ตา-รี-อา เอล ปเวส-โต", meaningTh: "ถ้าฉันเป็นเธอ ฉันจะรับตำแหน่งนั้น", meaningEn: "Advice hypothetical." },
    ],
    commonMistakes: [
      { wrong: "Si tendría dinero, viajaría.", right: "Si tuviera dinero, viajaría.", reasonTh: "หลัง si ต้องใช้ Imperfecto de Subjuntivo ไม่ใช่ tendría", reasonEn: "Never use conditional inside a si-clause." },
      { wrong: "Si lo sabía, iba.", right: "Si lo hubiera sabido, habría ido.", reasonTh: "สมมติเรื่องที่พลาดไปแล้วในอดีตใช้ hubiera + pp", reasonEn: "Past counterfactuals require pluperfect subjunctive." },
    ],
    exercises: [
      { id: "gr-es-c1-1", kind: "mcq", promptTh: "Si yo ___ más cerca, caminaría al trabajo. (vivir)", promptEn: "Select the right si-clause verb:", options: ["vivo", "vivía", "viviera", "viviría"], correctAnswer: "viviera", hintTh: "เงื่อนไขสมมติปัจจุบัน", explanationTh: "Imperfecto de Subjuntivo → viviera", explanationEn: "Unreal present si-clause takes viviera." },
      { id: "gr-es-c1-2", kind: "mcq", promptTh: "Si ___ la verdad, te habrían creído. (decir)", promptEn: "Choose counterfactual past form:", options: ["decías", "dijeras", "hubieras dicho", "habrías dicho"], correctAnswer: "hubieras dicho", hintTh: "ผลลัพธ์คือ te habrían creído", explanationTh: "คู่ของ habría + pp คือ hubiera + pp", explanationEn: "Pair habría + pp with hubieras dicho." },
      { id: "gr-es-c1-3", kind: "fill", promptTh: "เติม Imperfecto de Subjuntivo ของ ser: Si yo ___ tú, iría hoy.", promptEn: "Fill Si yo ___ tú, iría hoy:", correctAnswer: "fuera", hintTh: "ตรงกับ If I were you", explanationTh: "Si yo fuera tú", explanationEn: "Use fuera for 'If I were you'." },
    ],
    xpReward: 45,
  },
  {
    id: "gr-es-c2-discourse",
    languageCode: "es",
    level: "C2",
    category: "discourse_style",
    order: 6,
    title: "Conectores Cultos & Perífrasis Verbales",
    titleTh: "คำเชื่อมเชิงวรรณศิลป์และกริยาประกอบระดับ C2",
    summaryTh: "ยกระดับบทความและสุนทรพจน์ด้วย no obstante, si bien, aun cuando",
    summaryEn: "Academic and diplomatic cohesion with high-register connectors.",
    explanationTh:
      "ภาษาสเปนระดับสูงนิยมใช้คำเชื่อมอย่าง **no obstante** (อย่างไรก็ตาม), **si bien** (แม้ว่าจะจริงอยู่ว่า), **aun cuando** (+ Subjuntivo เมื่อยังไม่แน่ใจ) และ **habida cuenta de** (เมื่อคำนึงถึง)",
    explanationEn:
      "Elevate C2 prose with high-register connectors: no obstante (nevertheless), si bien (while/admittedly), aun cuando (even when), and habida cuenta de (given that).",
    structure: "Si bien + Indicativo, ...  |  Habida cuenta de + N, ...",
    usageRulesTh: [
      "si bien มักตามด้วย Indicativo เพื่อยอมรับข้อเท็จจริงที่รู้กันอยู่แล้ว",
      "aun cuando + Subjuntivo เน้นเงื่อนไขที่ยังไม่เกิดหรือสมมติ",
    ],
    usageRulesEn: [
      "Follow si bien with indicative when conceding a known fact.",
      "Follow aun cuando with subjunctive for hypothetical persistence.",
    ],
    examples: [
      { target: "Si bien el presupuesto es limitado, la calidad sigue intacta.", reading: "ซี บิ-เอน เอล เปร-ซู-ปเวส-โต เอส ลี-มี-ตา-โด ลา กา-ลี-ดัด ซี-เก อิน-ตัก-ตา", meaningTh: "แม้ว่างบประมาณจะจำกัด แต่คุณภาพยังคงสมบูรณ์", meaningEn: "Formal concession via si bien." },
      { target: "No obstante los obstáculos, logramos el acuerdo.", reading: "โน อับ-สตัน-เต โลส อับ-สตา-กู-โลส โล-กรา-โมส เอล อา-กเวร์-โด", meaningTh: "แม้จะมีอุปสรรคมากมาย เราก็บรรลุข้อตกลงได้", meaningEn: "High-register nevertheless." },
      { target: "Habida cuenta de los resultados, conviene ampliar el piloto.", reading: "อา-บี-ดา เกวน-ตา เด โลส เร-ซุล-ตา-โดส กอน-บิ-เอ-เน อัม-ปลี-อาร์ เอล ปี-โล-โต", meaningTh: "เมื่อพิจารณาจากผลลัพธ์แล้ว สมควรขยายโครงการนำร่อง", meaningEn: "Executive briefing opener." },
    ],
    commonMistakes: [
      { wrong: "No obstante de la lluvia.", right: "No obstante la lluvia.", reasonTh: "ไม่ใส่บุพบท de หลัง no obstante", reasonEn: "Do not insert 'de' after no obstante." },
      { wrong: "Habida cuento de...", right: "Habida cuenta de...", reasonTh: "cuenta เป็นเพศหญิง จึงต้องใช้ habida cuenta", reasonEn: "Keep feminine agreement: habida cuenta de." },
    ],
    exercises: [
      { id: "gr-es-c2-1", kind: "mcq", promptTh: "___ los datos son preliminares, la tendencia es clara.", promptEn: "Select the formal concessive opener:", options: ["Si bien", "Por tanto", "A pesar", "Ya que"], correctAnswer: "Si bien", hintTh: "ยอมรับข้อเท็จจริงก่อนโต้แย้งอย่างนุ่มนวล", explanationTh: "si bien + indicativo แปลว่า 'แม้ว่าจะ...ก็จริง'", explanationEn: "si bien introduces a conceded fact." },
      { id: "gr-es-c2-2", kind: "mcq", promptTh: "___ cuenta de la situación, actuaremos con prudencia.", promptEn: "Complete the formal phrase:", options: ["Habido", "Habida", "Teniendo", "Dado"], correctAnswer: "Habida", hintTh: "cuenta เป็นคำนามเพศหญิง", explanationTh: "Habida cuenta de เป็นสำนวนมาตรฐานเพศหญิง", explanationEn: "Feminine agreement requires Habida." },
      { id: "gr-es-c2-3", kind: "fill", promptTh: "เติมคำเชื่อมหนึ่งคำ: No ___ las críticas, el proyecto avanzó.", promptEn: "Fill one word: No ___ las críticas, el proyecto avanzó.", correctAnswer: "obstante", hintTh: "สำนวน No ___ = แม้ว่าจะมี", explanationTh: "No obstante = อย่างไรก็ตาม/แม้จะมี", explanationEn: "Complete 'No obstante'." },
    ],
    xpReward: 50,
  },
];
