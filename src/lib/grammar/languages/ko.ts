import type { GrammarTopic } from "../types";

export const GRAMMAR_KO_TOPICS: GrammarTopic[] = [
  {
    id: "gr-ko-a1-particles",
    languageCode: "ko",
    level: "A1",
    category: "particles_articles",
    order: 1,
    title: "은/는 vs. 이/가 (Topic & Subject)",
    titleTh: "คำช่วยหัวข้อ 은/는 และคำช่วยประธาน 이/가",
    summaryTh: "เลือกใช้คำช่วยตามตัวสะกด (받침) และบริบทการแนะนำหรือเน้นข้อมูลใหม่",
    summaryEn: "Choosing topic vs. subject particles by final consonant and focus.",
    explanationTh:
      "คำช่วย 은/는 ใช้เปิดหัวข้อหรือเปรียบเทียบ (มีตัวสะกดใช้ 은 ไม่มีใช้ 는) ส่วน 이/가 ใช้เน้นประธานหรือข้อมูลใหม่ที่เพิ่งกล่าวถึง (มีตัวสะกดใช้ 이 ไม่มีใช้ 가)",
    explanationEn:
      "Use 은/는 for established topics and contrast. Use 이/가 for new information, emphasis, or specific subjects. Attach 은/이 after a final consonant (batchim) and 는/가 after a vowel.",
    structure: "คำนาม (มี 받침) + 은 / 이  |  คำนาม (ไม่มี 받침) + 는 / 가",
    usageRulesTh: [
      "หลังตัวสะกด (เช่น 학생, 책) → 은 / 이",
      "หลังสระ (เช่น 저, 사과) → 는 / 가",
      "เมื่อตอบคำถามว่า 'ใคร/อะไร' มักใช้ 이/가",
    ],
    usageRulesEn: [
      "With batchim: 은 / 이. Without batchim: 는 / 가.",
      "Use 이/가 to answer 'who/what' questions directly.",
    ],
    examples: [
      { target: "저는 태국 사람입니다.", reading: "ชอ-นึน แท-กุก ซา-รัม-อิม-นี-ดา", meaningTh: "ฉันเป็นคนไทยครับ/ค่ะ", meaningEn: "Topic marker 는 after vowel." },
      { target: "날씨가 정말 좋아요.", reading: "นัล-ชี-กา ชอง-มัล โช-อา-โย", meaningTh: "อากาศดีจริง ๆ เลย", meaningEn: "Subject marker 가 highlighting weather." },
      { target: "사과는 달아요.", reading: "ซา-กวา-นึน ทา-รา-โย", meaningTh: "แอปเปิลนั้นหวานนะ", meaningEn: "Contrastive topic with 는." },
    ],
    commonMistakes: [
      { wrong: "저는가 갑니다.", right: "저는 갑니다. / 제가 갑니다.", reasonTh: "ห้ามใส่ 은/는 ซ้อนกับ 이/가", reasonEn: "Never stack topic and subject particles together." },
      { wrong: "학생는 공부해요.", right: "학생은 공부해요.", reasonTh: "학생 มีตัวสะกด (ㅇ) จึงต้องใช้ 은", reasonEn: "Use 은 after a noun ending with a consonant." },
    ],
    exercises: [
      { id: "gr-ko-a1-1", kind: "mcq", promptTh: "เลือกคำช่วยที่ถูกต้อง: 책___ 재미있어요.", promptEn: "Choose the particle: 책___ 재미있어요.", options: ["은", "는", "가", "를"], correctAnswer: "은", hintTh: "책 มีตัวสะกด ㄱ", explanationTh: "คำนามมีตัวสะกดใช้ 은 → 책은", explanationEn: "책 ends in a consonant, so attach 은." },
      { id: "gr-ko-a1-2", kind: "mcq", promptTh: "누구___ 왔어요? (ใครมาเหรอ)", promptEn: "Which particle pairs with 누구 here?", options: ["은", "는", "이", "가"], correctAnswer: "가", hintTh: "เน้นคำตอบใหม่ + ไม่มีตัวสะกด", explanationTh: "누구 ลงท้ายสระ → 누구가 (มักย่อเป็น 누가)", explanationEn: "Use subject particle 가 with 'who'." },
      { id: "gr-ko-a1-3", kind: "fill", promptTh: "เติม 은 หรือ 는: 커피___ 맛있어요.", promptEn: "Fill 은 or 는: 커피___ 맛있어요.", correctAnswer: "는", hintTh: "커피 ไม่มีตัวสะกด", explanationTh: "หลังสระใช้ 는 → 커피는", explanationEn: "커피 ends in a vowel, so use 는." },
    ],
    xpReward: 25,
  },
  {
    id: "gr-ko-a2-yo-polite",
    languageCode: "ko",
    level: "A2",
    category: "tenses_aspect",
    order: 2,
    title: "-아요/어요 & Past Tense -았/었어요",
    titleTh: "การผันกริยารูปสุภาพ -아요/어요 และอดีตกาล",
    summaryTh: "ผันกริยาเกาหลีในปัจจุบันและอดีตอย่างแม่นยำตามหลักสระสว่าง–สระมืด",
    summaryEn: "Conjugating polite present and past tense following vowel harmony.",
    explanationTh:
      "ถ้าสระสุดท้ายของรากกริยาเป็น ㅏ หรือ ㅗ ให้เติม -아요 (อดีต -았어요) ส่วนสระอื่น ๆ เติม -어요 (อดีต -었어요) และกริยาที่ลงท้ายด้วย 하다 ผันเป็น 해요 (อดีต 했어요)",
    explanationEn:
      "Add -아요/-았어요 when the stem's final vowel is ㅏ or ㅗ; add -어요/-었어요 for other vowels. 하다 verbs always conjugate to 해요 (past: 했어요).",
    structure: "ㅏ/ㅗ → -아요 / -았어요  |  อื่น ๆ → -어요 / -었어요  |  하다 → 해요 / 했어요",
    usageRulesTh: [
      "가다 → 가요 (ไป) · 오다 → 와요 (มา) · 먹다 → 먹어요 (กิน)",
      "อดีตเติม 쌍시옷 (ㅆ) เช่น 먹다 → 먹었어요",
    ],
    usageRulesEn: [
      "Vowel contractions: 보 + 아요 → 봐요, 오 + 아요 → 와요.",
      "Past tense adds -ㅆ- before -어요.",
    ],
    examples: [
      { target: "어제 영화를 봤어요.", reading: "ออ-เจ ยอง-ฮวา-รึล พวา-ซอ-โย", meaningTh: "เมื่อวานดูหนังมาครับ/ค่ะ", meaningEn: "Past tense contraction of 보다." },
      { target: "매일 아침 운동해요.", reading: "แม-อิล อา-ชิม อุน-ดง-แฮ-โย", meaningTh: "ออกกำลังกายทุกเช้า", meaningEn: "하다 verb in present polite form." },
      { target: "지금 밥을 먹어요.", reading: "ชี-กึม พา-บึล มอ-กอ-โย", meaningTh: "ตอนนี้กำลังกินข้าว", meaningEn: "Dark vowel ㅓ takes -어요." },
    ],
    commonMistakes: [
      { wrong: "먹아요", right: "먹어요", reasonTh: "먹 มีสระ ㅓ (ไม่ใช่ ㅏ/ㅗ) ต้องใช้ -어요", reasonEn: "ㅓ pairs with -어요, not -아요." },
      { wrong: "공부하아요", right: "공부해요", reasonTh: "하다 ต้องผันเป็น 해요 เสมอ", reasonEn: "하다 always conjugates to 해요." },
    ],
    exercises: [
      { id: "gr-ko-a2-1", kind: "mcq", promptTh: "รูปสุภาพปัจจุบันของ 살다 (อาศัยอยู่) คือข้อใด", promptEn: "Polite present form of 살다:", options: ["살아요", "살어요", "살해요", "샀어요"], correctAnswer: "살아요", hintTh: "สระของ 살 คือ ㅏ", explanationTh: "สระ ㅏ เติม -아요 → 살아요", explanationEn: "Light vowel ㅏ takes -아요." },
      { id: "gr-ko-a2-2", kind: "mcq", promptTh: "รูปอดีตกาลของ 공부하다 คือข้อใด", promptEn: "Polite past tense of 공부하다:", options: ["공부하았어요", "공부했어요", "공부해었어요", "공부하요"], correctAnswer: "공부했어요", hintTh: "하다 ในอดีตคือ 했어요", explanationTh: "공부하다 → 공부했어요", explanationEn: "하다 becomes 했어요 in the past tense." },
      { id: "gr-ko-a2-3", kind: "fill", promptTh: "เติมรูปอดีตของ 먹다 (กิน): 빵을 ___.", promptEn: "Write past polite of 먹다: 빵을 ___.", correctAnswer: "먹었어요", hintTh: "เติม -었어요", explanationTh: "먹 + 었어요 → 먹었어요", explanationEn: "먹 + 었어요 = 먹었어요." },
    ],
    xpReward: 30,
  },
  {
    id: "gr-ko-b1-modifiers",
    languageCode: "ko",
    level: "B1",
    category: "clauses_connectors",
    order: 3,
    title: "Noun Modifiers: -(으)ㄴ / -는 / -(으)ㄹ",
    titleTh: "การขยายคำนามด้วยกริยา (อดีต–ปัจจุบัน–อนาคต)",
    summaryTh: "วางกริยาไว้หน้าคำนามเพื่อระบุว่า 'ที่ทำแล้ว / ที่กำลังทำ / ที่จะทำ'",
    summaryEn: "Transforming verbs into noun-modifying phrases across past, present, and future.",
    explanationTh:
      "ภาษาเกาหลีวางส่วนขยายไว้หน้าคำนามเสมอ สำหรับคำกริยา: อดีตใช้ -(으)ㄴ · ปัจจุบันใช้ -는 · อนาคต/คาดการณ์ใช้ -(으)ㄹ",
    explanationEn:
      "Attach modifier endings directly before nouns: past verb = -(으)ㄴ, present verb = -는, future/intended verb = -(으)ㄹ.",
    structure: "อดีต: V-(으)ㄴ N  |  ปัจจุบัน: V-는 N  |  อนาคต: V-(으)ㄹ N",
    usageRulesTh: [
      "คำคุณศัพท์ปัจจุบันใช้ -(으)ㄴ (เช่น 예쁜 꽃 ดอกไม้สวย)",
      "คำกริยาที่มีตัวสะกด ㄹ ให้ตัด ㄹ ออกก่อนเติม -ㄴ/-ㄹ",
    ],
    usageRulesEn: [
      "Present adjectives use -(으)ㄴ, not -는.",
      "Drop final ㄹ before adding -ㄴ or -ㄹ.",
    ],
    examples: [
      { target: "어제 산 책이 아주 좋아요.", reading: "ออ-เจ ซัน แช-กี อา-จู โช-อา-โย", meaningTh: "หนังสือที่ซื้อเมื่อวานดีมากเลย", meaningEn: "Past modifier 산." },
      { target: "지금 듣는 노래가 뭐예요?", reading: "ชี-กึม ทึด-นึน โน-แร-กา มวอ-เย-โย", meaningTh: "เพลงที่ฟังอยู่ตอนนี้คือเพลงอะไรเหรอ", meaningEn: "Present modifier 듣는." },
      { target: "내일 먹을 음식을 준비했어요.", reading: "แน-อิล มอ-กึล อึม-ชี-กึล ชุน-บี-แฮ-ซอ-โย", meaningTh: "เตรียมอาหารที่จะกินพรุ่งนี้ไว้แล้ว", meaningEn: "Future modifier 먹을." },
    ],
    commonMistakes: [
      { wrong: "어제 사는 책", right: "어제 산 책", reasonTh: "เหตุการณ์ในอดีต (เมื่อวาน) ต้องใช้ -(으)ㄴ", reasonEn: "Use -(으)ㄴ for past-tense verb modifiers." },
      { wrong: "예쁘는 꽃", right: "예쁜 꽃", reasonTh: "예쁘다 เป็นคำคุณศัพท์ ใช้ -ㄴ ไม่ใช้ -는", reasonEn: "Adjectives take -(으)ㄴ in present tense." },
    ],
    exercises: [
      { id: "gr-ko-b1-1", kind: "mcq", promptTh: "เลือกคำขยายอดีต: 지난주에 ___ 영화 (หนังที่ดูสัปดาห์ที่แล้ว)", promptEn: "Past modifier for 보다:", options: ["보는", "본", "볼", "봤는"], correctAnswer: "본", hintTh: "보 + ㄴ", explanationTh: "อดีตของกริยาไม่มีตัวสะกดเติม ㄴ → 본", explanationEn: "보다 + ㄴ = 본." },
      { id: "gr-ko-b1-2", kind: "mcq", promptTh: "ข้อใดแปลว่า 'อาหารที่จะทำพรุ่งนี้'", promptEn: "Which means 'food to cook tomorrow'?", options: ["만든 음식", "만드는 음식", "만들 음식", "만들었는 음식"], correctAnswer: "만들 음식", hintTh: "อนาคตใช้ -(으)ㄹ", explanationTh: "만들다 ตัด ㄹ เติม ㄹ → 만들", explanationEn: "Use -(으)ㄹ for future modifiers." },
      { id: "gr-ko-b1-3", kind: "fill", promptTh: "เติมคำขยายปัจจุบันของ 읽다 (อ่าน): 내가 ___ 책", promptEn: "Present modifier of 읽다: 내가 ___ 책", correctAnswer: "읽는", hintTh: "ปัจจุบันเติม -는", explanationTh: "읽 + 는 → 읽는", explanationEn: "Attach -는 to verb stems for present modifiers." },
    ],
    xpReward: 35,
  },
  {
    id: "gr-ko-b2-indirect-quote",
    languageCode: "ko",
    level: "B2",
    category: "clauses_connectors",
    order: 4,
    title: "Indirect Speech (-다고 / -라고 / -냐고)",
    titleTh: "การเล่าคำพูดทางอ้อม (-다고 / -라고 / -냐고)",
    summaryTh: "ถ่ายทอดคำพูดของคนอื่นแยกตามประโยคบอกเล่า คำนาม คำถาม และคำขอร้อง",
    summaryEn: "Reporting statements, nouns, questions, and requests accurately.",
    explanationTh:
      "รูปแบบการเล่าคำพูดทางอ้อมเปลี่ยนตามชนิดประโยคเดิม: บอกเล่ากริยา = -(ㄴ/는)다고, คำนาม = -(이)라고, คำถาม = -(으)냐고, คำสั่ง = -(으)라고",
    explanationEn:
      "Indirect quotation endings vary by sentence type: declarative verbs use -(ㄴ/는)다고, nouns use -(이)라고, questions use -(으)냐고, and commands use -(으)라고.",
    structure: "บอกเล่า: V-(ㄴ/는)다고 하다  |  คำถาม: -(으)냐고 묻다  |  คำสั่ง: -(으)라고 하다",
    usageRulesTh: [
      "คำคุณศัพท์ใช้ -다고 โดยไม่เติม ㄴ/는 (예쁘다고 했어요)",
      "ในภาษาพูดมักย่อ -다고 해요 เป็น -대요",
    ],
    usageRulesEn: [
      "Adjectives attach directly to -다고 without ㄴ/는.",
      "Colloquial speech often contracts -다고 해요 to -대요.",
    ],
    examples: [
      { target: "친구가 내일 온다고 했어요.", reading: "ชิน-กู-กา แน-อิล อน-ดา-โก แฮ-ซอ-โย", meaningTh: "เพื่อนบอกว่าพรุ่งนี้จะมา", meaningEn: "Indirect declarative statement." },
      { target: "어디에 가냐고 물어봤어요.", reading: "ออ-ดี-เอ คา-นยา-โก มู-รอ-บวา-ซอ-โย", meaningTh: "เขาถามว่าจะไปไหนเหรอ", meaningEn: "Indirect question." },
      { target: "의사가 쉬라고 했어요.", reading: "อึย-ซา-กา ชวี-รา-โก แฮ-ซอ-โย", meaningTh: "คุณหมอสั่งให้พักผ่อน", meaningEn: "Indirect command." },
    ],
    commonMistakes: [
      { wrong: "내일 가다고 했어요.", right: "내일 간다고 했어요.", reasonTh: "กริยาปัจจุบัน (가다) ต้องเติม ㄴ เป็น 간다고", reasonEn: "Present verbs require -(ㄴ/는)다고." },
      { wrong: "비가 오다고 했어요.", right: "비가 온다고 했어요.", reasonTh: "오다 เป็นกริยา จึงใช้ 온다고", reasonEn: "Use 온다고 for action verb 오다." },
    ],
    exercises: [
      { id: "gr-ko-b2-1", kind: "mcq", promptTh: "민수가 한국어를 잘___ 했어요. (มินซูบอกว่าพูดเกาหลีเก่ง)", promptEn: "Choose the right indirect quote for 잘하다:", options: ["한다고", "하냐고", "하라고", "하자고"], correctAnswer: "한다고", hintTh: "ประโยคบอกเล่าปัจจุบันของ 하다", explanationTh: "กริยาบอกเล่าปัจจุบัน: 하 + ㄴ다고 → 한다고", explanationEn: "Declarative present quote uses 한다고." },
      { id: "gr-ko-b2-2", kind: "mcq", promptTh: "รูปคำถามทางอ้อมของ 먹다 คือข้อใด", promptEn: "Indirect question form of 먹다:", options: ["먹는다고", "먹냐고", "먹으라고", "먹자고"], correctAnswer: "먹냐고", hintTh: "ถามว่า 'กินไหม'", explanationTh: "-냐고 ใช้เล่าคำถามทางอ้อม", explanationEn: "-냐고 reports questions." },
      { id: "gr-ko-b2-3", kind: "fill", promptTh: "เติมคำบอกเล่าคำคุณศัพท์: 날씨가 좋___ 했어요.", promptEn: "Complete adjective indirect quote: 날씨가 좋___ 했어요.", correctAnswer: "다고", hintTh: "คำคุณศัพท์ไม่เติม ㄴ/는", explanationTh: "좋다 + 다고 → 좋다고", explanationEn: "Adjectives attach directly to -다고." },
    ],
    xpReward: 40,
  },
  {
    id: "gr-ko-c1-nun-bane",
    languageCode: "ko",
    level: "C1",
    category: "discourse_style",
    order: 5,
    title: "-(으)ㄴ/는 반면에 vs. -는 데 반해",
    titleTh: "การเปรียบเทียบเชิงตรงข้ามในบทความทางการ",
    summaryTh: "นำเสนอข้อดี–ข้อเสียและข้อมูลขัดแย้งอย่างเป็นกลางในรายงานระดับสูง",
    summaryEn: "Presenting balanced contrasts ('whereas/on the other hand') in analytical writing.",
    explanationTh:
      "-(으)ㄴ/는 반면에 เชื่อมสองประเด็นที่ตรงข้ามกันอย่างชัดเจน แปลว่า 'ในทางกลับกัน / ในขณะที่...' ส่วน -는 데 반해 ฟังเป็นทางการและเหมาะกับการเปรียบเทียบสถิติหรืองานวิจัย",
    explanationEn:
      "Both structures contrast opposing facts cleanly. -(으)ㄴ/는 반면에 works in speeches and essays; -는 데 반해 is preferred in formal data comparisons.",
    structure: "V-는 / A-(으)ㄴ 반면에  |  V-는 / A-(으)ㄴ 데 반해",
    usageRulesTh: [
      "มักใช้เปรียบเทียบกลุ่ม A กับกลุ่ม B หรือข้อดีกับข้อเสีย",
      "ต้องมีประธานหรือแง่มุมที่นำมาเทียบกันชัดเจนทั้งสองฝั่ง",
    ],
    usageRulesEn: [
      "Often contrasts two subjects, periods, or pros and cons.",
      "Keep both halves parallel in tone and structure.",
    ],
    examples: [
      { target: "도시는 편리한 반면에 물가가 비쌉니다.", reading: "โท-ชี-นึน พยอล-รี-ฮัน พัน-มยอ-เน มุล-กา-กา พี-ซัม-นี-ดา", meaningTh: "ในเมืองสะดวกสบาย แต่ในทางกลับกันค่าครองชีพก็แพง", meaningEn: "Balanced pro/con contrast." },
      { target: "작년에는 적자였던 데 반해 올해는 흑자를 기록했습니다.", reading: "ชัก-นยอ-เน-นึน ช็อก-จา-ย็อต-ตอน เด พัน-แฮ ออล-แฮ-นึน ฮึก-จา-รึล คี-รก-แฮด-ซึม-นี-ดา", meaningTh: "ในขณะที่ปีก่อนขาดทุน ปีนี้กลับทำกำไรได้", meaningEn: "Analytical contrast with 데 반해." },
      { target: "형은 외향적인 반면에 동생은 조용한 편이에요.", reading: "ฮยอง-อึน เว-ฮยัง-จอ-กิน พัน-มยอ-เน ทง-แซง-อึน โช-ยง-ฮัน พยอ-นี-เอ-โย", meaningTh: "พี่ชายเป็นคนชอบเข้าสังคม ส่วนน้องชายค่อนข้างเงียบ", meaningEn: "Character comparison." },
    ],
    commonMistakes: [
      { wrong: "편리하는 반면에", right: "편리한 반면에", reasonTh: "편리하다 เป็นคำคุณศัพท์จึงใช้ -ㄴ", reasonEn: "Adjectives take -(으)ㄴ before 반면에." },
      { wrong: "ใช้ 반면에 ในประโยคเหตุ–ผล", right: "ใช้เฉพาะความหมายเปรียบเทียบตรงข้าม", reasonTh: "ห้ามใช้แทนคำว่า 'เพราะว่า'", reasonEn: "Use only for direct contrast, not causality." },
    ],
    exercises: [
      { id: "gr-ko-c1-1", kind: "mcq", promptTh: "온라인 수업은 자유로운 ___ 집중하기 어려울 수 있다.", promptEn: "Choose the contrasting connector:", options: ["반면에", "덕분에", "때문에", "바람에"], correctAnswer: "반면에", hintTh: "ข้อดี vs ข้อเสีย", explanationTh: "반면에 แปลว่า 'ในทางกลับกัน'", explanationEn: "반면에 signals 'on the other hand'." },
      { id: "gr-ko-c1-2", kind: "mcq", promptTh: "ข้อใดผันคำคุณศัพท์ 조용하다 หน้า 반면에 ได้ถูกต้อง", promptEn: "Select the correct adjective form before 반면에:", options: ["조용하는", "조용한", "조용할", "조용함"], correctAnswer: "조용한", hintTh: "คุณศัพท์เติม -ㄴ", explanationTh: "조용하다 → 조용한 반면에", explanationEn: "Adjectives attach -(으)ㄴ before 반면에." },
      { id: "gr-ko-c1-3", kind: "fill", promptTh: "เติมคำเชื่อมหนึ่งคำ: A팀은 경험이 많은 데 ___ B팀은 젊다.", promptEn: "Fill one word: A팀은 경험이 많은 데 ___ B팀은 젊다.", correctAnswer: "반해", hintTh: "โครงสร้าง -는/-(으)ㄴ 데 ___", explanationTh: "ใช้ 반해 ในความหมาย 'ในขณะที่...กลับ...'", explanationEn: "Complete the formal contrast with 반해." },
    ],
    xpReward: 45,
  },
  {
    id: "gr-ko-c2-nuances",
    languageCode: "ko",
    level: "C2",
    category: "discourse_style",
    order: 6,
    title: "-(으)ㄹ 망정 / -(으)ㄹ 뿐더러 (Literary Rhetoric)",
    titleTh: "โวหารขั้นสูง -(으)ㄹ 망정 และ -(으)ㄹ 뿐더러",
    summaryTh: "ยืนยันจุดยืนอย่างหนักแน่นและเพิ่มน้ำหนักข้อโต้แย้งระดับเจ้าของภาษา",
    summaryEn: "Emphatic literary structures for resolute stance and cumulative argumentation.",
    explanationTh:
      "-(으)ㄹ 망정 แปลว่า 'แม้จะต้อง...ก็ยอม แต่จะไม่...' แสดงความแน่วแน่ ส่วน -(으)ㄹ 뿐더러 แปลว่า 'ไม่เพียงแต่...เท่านั้น ยัง...อีกด้วย' เสริมเหตุผลระดับสูงในบทความและการอภิปราย",
    explanationEn:
      "-(으)ㄹ 망정 declares resolute determination ('even if X, I would never Y'). -(으)ㄹ 뿐더러 stacks formal arguments ('not only X, moreover Y').",
    structure: "V/A-(으)ㄹ 망정  |  V/A-(으)ㄹ 뿐더러",
    usageRulesTh: [
      "หลัง -(으)ㄹ 망정 มักจบด้วยประโยคยืนยันศักดิ์ศรีหรือจุดยืนแน่วแน่",
      "-(으)ㄹ 뿐더러 ใช้เพิ่มน้ำหนักที่สองซึ่งแรงกว่าน้ำหนักแรก",
    ],
    usageRulesEn: [
      "Pair -(으)ㄹ 망정 with a strong principle or refusal in the main clause.",
      "Follow -(으)ㄹ 뿐더러 with an even stronger supporting point.",
    ],
    examples: [
      { target: "실패할망정 포기하지는 않겠다.", reading: "ชิล-แพ-ฮัล-มัง-จอง โพ-กี-ฮา-จี-นึน อัน-เค็ด-ตา", meaningTh: "ต่อให้ต้องล้มเหลว ก็จะไม่ยอมแพ้เด็ดขาด", meaningEn: "Resolute stance with 망정." },
      { target: "이 정책은 비용이 클 뿐더러 실효성도 낮다.", reading: "อี ชอง-แช-กึน พี-ยง-อี คึล ปุน-ดอ-รอ ชิล-ฮโย-ซอง-โด นัด-ตา", meaningTh: "นโยบายนี้ไม่เพียงแต่ใช้งบสูงเท่านั้น แต่ประสิทธิภาพก็ต่ำอีกด้วย", meaningEn: "Cumulative critique via 뿐더러." },
      { target: "굶을망정 남의 것을 탐내지 않는다.", reading: "คุม-อึล-มัง-จอง นา-เม กอ-ซึล ทัน-แน-จี อัน-นึน-ดา", meaningTh: "ยอมอดเสียดีกว่าที่จะไปโลภของคนอื่น", meaningEn: "Classic ethical declaration." },
    ],
    commonMistakes: [
      { wrong: "실패하는 망정", right: "실패할망정", reasonTh: "ต้องใช้รูป -(으)ㄹ เท่านั้น", reasonEn: "Use -(으)ㄹ, never -는, with 망정." },
      { wrong: "비쌀 뿐더러 저렴하다", right: "비쌀 뿐더러 품질도 떨어진다", reasonTh: "ทั้งสองฝั่งต้องไปในทิศทางเดียวกัน (บวก+บวก หรือ ลบ+ลบ)", reasonEn: "Keep both clauses aligned in polarity." },
    ],
    exercises: [
      { id: "gr-ko-c2-1", kind: "mcq", promptTh: "ข้อใดแปลว่า 'ไม่เพียงแต่เร็วเท่านั้น ยังแม่นยำอีกด้วย'", promptEn: "Select the sentence meaning 'Not only fast, moreover accurate':", options: ["빠를 뿐더러 정확하다", "빠를 망정 정확하다", "빠른 탓에 정확하다", "빠를지언정 부정확하다"], correctAnswer: "빠를 뿐더러 정확하다", hintTh: "เสริมเหตุผลเชิงบวกซ้อนกัน", explanationTh: "-(으)ㄹ 뿐더러 ใช้เสริมประเด็นไปในทิศทางเดียวกัน", explanationEn: "뿐더러 adds a reinforcing point." },
      { id: "gr-ko-c2-2", kind: "mcq", promptTh: "ความหมายของ 실패할망정 포기하지 않는다 คือข้อใด", promptEn: "What does 실패할망정 포기하지 않는다 express?", options: ["เพราะกลัวล้มเหลวจึงยอมแพ้", "ต่อให้ล้มเหลวก็จะไม่ยอมแพ้", "ถ้าไม่ยอมแพ้ก็ไม่ล้มเหลว", "หลังจากล้มเหลวจึงยอมแพ้"], correctAnswer: "ต่อให้ล้มเหลวก็จะไม่ยอมแพ้", hintTh: "ยอมรับผลด้านหน้าแต่ไม่เปลี่ยนจุดยืน", explanationTh: "-(으)ㄹ 망정 ยืนกรานจุดยืนอย่างแน่วแน่", explanationEn: "망정 expresses unyielding resolve." },
      { id: "gr-ko-c2-3", kind: "fill", promptTh: "เติม -(으)ㄹ รูปเต็ม: 그 계획은 위험___ 뿐더러 비현실적이다.", promptEn: "Complete: 그 계획은 위험___ 뿐더러 비현실적이다.", correctAnswer: "할", hintTh: "위험하다 + ㄹ → 위험___", explanationTh: "위험하다 → 위험할 뿐더러", explanationEn: "Attach ㄹ to 위험하- to form 위험할." },
    ],
    xpReward: 50,
  },
];
