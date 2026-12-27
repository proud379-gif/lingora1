import type { GrammarTopic } from "../types";

export const GRAMMAR_EN_TOPICS: GrammarTopic[] = [
  // A1
  {
    id: "gr-en-a1-be-present",
    languageCode: "en",
    level: "A1",
    category: "sentence_basics",
    order: 1,
    title: "Verb 'to be' & Present Simple",
    titleTh: "กริยา Verb to be และ Present Simple",
    summaryTh: "พื้นฐานการแนะนำตัว บอกข้อเท็จจริง และกิจวัตรประจำวัน",
    summaryEn: "Introducing yourself, stating facts, and describing daily routines.",
    explanationTh:
      "ใช้ am / is / are เพื่อบอกตัวตน อาชีพ ความรู้สึก หรือตำแหน่ง และใช้ Present Simple (V1 / V1+s/es) สำหรับนิสัยประจำหรือความจริงทั่วไป โดยประธานเอกพจน์ (he, she, it) ต้องเติม -s หรือ -es ที่ท้ายกริยาในประโยคบอกเล่า",
    explanationEn:
      "Use am/is/are for identity, states, and locations. Use Present Simple (base verb or verb+s/es) for habits and general truths. Third-person singular subjects (he, she, it) take -s/-es in affirmative statements.",
    structure: "S + am/is/are + N/Adj  |  S + V1 (s/es) + O",
    usageRulesTh: [
      "I ใช้กับ am · he / she / it ใช้กับ is · you / we / they ใช้กับ are",
      "ประโยคบอกเล่า Present Simple กับ he/she/it เติม -s/-es ที่กริยา (เช่น work → works, go → goes)",
      "ประโยคปฏิเสธและคำถามของกริยาทั่วไปใช้ do/does และตัด -s ออกจากกริยาหลัก",
    ],
    usageRulesEn: [
      "Pair I with am, he/she/it with is, and you/we/they with are.",
      "Add -s/-es to regular verbs for he/she/it in affirmative statements.",
      "Use do/does for negatives and questions, returning the main verb to base form.",
    ],
    examples: [
      { target: "She is a software engineer in Bangkok.", meaningTh: "เธอเป็นวิศวกรซอฟต์แวร์ในกรุงเทพฯ", meaningEn: "State/profession using 'is'." },
      { target: "They study English every evening.", meaningTh: "พวกเขาเรียนภาษาอังกฤษทุกเย็น", meaningEn: "Habitual action with plural subject." },
      { target: "He doesn't drink coffee after 6 p.m.", meaningTh: "เขาไม่ดื่มกาแฟหลังหกโมงเย็น", meaningEn: "Negative Present Simple with 'doesn't'." },
    ],
    commonMistakes: [
      { wrong: "She work at a hospital.", right: "She works at a hospital.", reasonTh: "ประธานเอกพจน์ (she) ต้องเติม -s ที่กริยา", reasonEn: "Third-person singular requires -s." },
      { wrong: "Does he likes tea?", right: "Does he like tea?", reasonTh: "หลัง does ต้องใช้กริยาช่องที่ 1 รูปเดิม (ไม่เติม -s)", reasonEn: "Use the base verb after 'does'." },
    ],
    exercises: [
      { id: "gr-en-a1-be-1", kind: "mcq", promptTh: "เลือกคำตอบที่ถูกต้อง: My brother ___ to school by bus.", promptEn: "Choose the correct verb: My brother ___ to school by bus.", options: ["go", "goes", "going", "is go"], correctAnswer: "goes", hintTh: "My brother เป็นประธานเอกพจน์ (he)", explanationTh: "คำว่า My brother เท่ากับ he จึงเติม -es เป็น goes", explanationEn: "Singular subject 'My brother' takes 'goes'." },
      { id: "gr-en-a1-be-2", kind: "mcq", promptTh: "เลือกประโยคปฏิเสธที่ถูกต้อง", promptEn: "Choose the correct negative sentence.", options: ["She don't live here.", "She doesn't lives here.", "She doesn't live here.", "She isn't live here."], correctAnswer: "She doesn't live here.", hintTh: "ใช้ doesn't + กริยารูปเดิม", explanationTh: "หลัง doesn't ต้องใช้ live โดยไม่เติม -s", explanationEn: "After 'doesn't', always use the base verb." },
      { id: "gr-en-a1-be-3", kind: "fill", promptTh: "เติม am / is / are: We ___ ready to begin.", promptEn: "Fill in am, is, or are: We ___ ready to begin.", correctAnswer: "are", hintTh: "ประธานคือ We (พหูพจน์)", explanationTh: "We ใช้คู่กับ are", explanationEn: "'We' always pairs with 'are'." },
    ],
    xpReward: 25,
  },
  {
    id: "gr-en-a1-articles",
    languageCode: "en",
    level: "A1",
    category: "particles_articles",
    order: 2,
    title: "Articles: a, an, the",
    titleTh: "คำนำหน้านาม a, an และ the",
    summaryTh: "แยกความต่างระหว่างคำนามทั่วไป คำนามชี้เฉพาะ และเสียงสระ",
    summaryEn: "Distinguishing indefinite vs. definite nouns and vowel sounds.",
    explanationTh:
      "ใช้ a / an กับคำนามนับได้เอกพจน์ที่กล่าวถึงครั้งแรกหรือไม่เจาะจง (ดูจาก 'เสียง' แรก ไม่ใช่แค่ตัวอักษร) และใช้ the เมื่อผู้พูดและผู้ฟังรู้ตรงกันว่าหมายถึงสิ่งไหน หรือสิ่งนั้นมีเพียงหนึ่งเดียว",
    explanationEn:
      "Use a/an before singular countable nouns when mentioned for the first time (based on initial sound). Use 'the' when the noun is specific, previously mentioned, or unique.",
    structure: "a + พยัญชนะ | an + เสียงสระ (a, e, i, o, u) | the + นามชี้เฉพาะ",
    usageRulesTh: [
      "a university (ขึ้นต้นด้วยเสียง /j/ ยู จึงใช้ a) · an hour (ตัว h ไม่ออกเสียง ขึ้นต้นด้วยเสียงสระจึงใช้ an)",
      "กล่าวถึงครั้งแรกใช้ a/an กล่าวซ้ำครั้งที่สองใช้ the",
      "ไม่ใช้ the กับชื่อประเทศทั่วไป เมือง หรือภาษา (ยกเว้นชื่อกลุ่มเช่น the UK, the USA)",
    ],
    usageRulesEn: [
      "Choose a/an by pronunciation: 'a university', 'an hour'.",
      "Use a/an on first mention and 'the' on subsequent mentions.",
      "Omit 'the' before most languages, cities, and singular countries.",
    ],
    examples: [
      { target: "I bought an umbrella and a jacket.", meaningTh: "ฉันซื้อร่มหนึ่งคันกับเสื้อแจ็กเก็ตหนึ่งตัว", meaningEn: "First mention with vowel vs. consonant sound." },
      { target: "The umbrella is already in my bag.", meaningTh: "ร่มคันนั้นอยู่ในกระเป๋าฉันแล้ว", meaningEn: "Second mention using 'the'." },
      { target: "Wait half an hour before lunch.", meaningTh: "รอครึ่งชั่วโมงก่อนกินมื้อเที่ยง", meaningEn: "Silent 'h' produces a vowel sound." },
    ],
    commonMistakes: [
      { wrong: "He is an university student.", right: "He is a university student.", reasonTh: "university ออกเสียงขึ้นต้นเป็นพยัญชนะ /j/ (ยู)", reasonEn: "'University' starts with a consonant /j/ sound." },
      { wrong: "I study the English.", right: "I study English.", reasonTh: "ไม่ใส่ the นำหน้าชื่อภาษา", reasonEn: "Do not use 'the' before names of languages." },
    ],
    exercises: [
      { id: "gr-en-a1-art-1", kind: "mcq", promptTh: "It takes ___ hour to get to the airport.", promptEn: "It takes ___ hour to get to the airport.", options: ["a", "an", "the", "—"], correctAnswer: "an", hintTh: "hour ไม่ออกเสียงตัว h", explanationTh: "hour ออกเสียงว่า 'เอา-เออร์' จึงใช้ an", explanationEn: "Silent 'h' makes 'hour' begin with a vowel sound." },
      { id: "gr-en-a1-art-2", kind: "mcq", promptTh: "I saw a cat. ___ cat was sleeping on the sofa.", promptEn: "I saw a cat. ___ cat was sleeping on the sofa.", options: ["A", "An", "The", "—"], correctAnswer: "The", hintTh: "กล่าวถึงแมวตัวเดิมเป็นครั้งที่สอง", explanationTh: "เมื่อระบุชัดเจนแล้วต้องใช้ The", explanationEn: "Use 'The' for a noun already introduced." },
      { id: "gr-en-a1-art-3", kind: "fill", promptTh: "เติม a / an: She is ___ honest leader.", promptEn: "Fill a or an: She is ___ honest leader.", correctAnswer: "an", hintTh: "honest ขึ้นต้นด้วยเสียงสระ", explanationTh: "honest ไม่ออกเสียง h จึงใช้ an", explanationEn: "'Honest' begins with a vowel sound." },
    ],
    xpReward: 25,
  },
  // A2
  {
    id: "gr-en-a2-past-simple",
    languageCode: "en",
    level: "A2",
    category: "tenses_aspect",
    order: 3,
    title: "Past Simple vs. Past Continuous",
    titleTh: "อดีตกาล: Past Simple และ Past Continuous",
    summaryTh: "เล่าเหตุการณ์ที่จบแล้วในอดีต เทียบกับเหตุการณ์ที่กำลังดำเนินอยู่แล้วมีอีกเรื่องแทรก",
    summaryEn: "Completed past events vs. ongoing background actions interrupted in the past.",
    explanationTh:
      "ใช้ Past Simple (V2) กับเหตุการณ์ที่จบสมบูรณ์ในอดีต และใช้ Past Continuous (was/were + V-ing) กับเหตุการณ์ที่กำลังดำเนินอยู่ ณ ช่วงเวลาหนึ่งในอดีต โดยเฉพาะเมื่อใช้คู่กันกับ when / while",
    explanationEn:
      "Past Simple describes finished past actions, while Past Continuous describes actions in progress at a past moment—often forming the background interrupted by a shorter Past Simple event.",
    structure: "While + S + was/were + V-ing, S + V2  |  S + V2 when S + was/were + V-ing",
    usageRulesTh: [
      "while มักตามด้วย Past Continuous (เหตุการณ์ที่กำลังทำอยู่)",
      "when มักตามด้วย Past Simple (เหตุการณ์ที่เข้ามาแทรกสั้น ๆ)",
      "ประโยคปฏิเสธ Past Simple ใช้ didn't + V1 รูปเดิม",
    ],
    usageRulesEn: [
      "Use 'while' before the longer ongoing action (was/were + V-ing).",
      "Use 'when' before the shorter interrupting event (V2).",
      "Form Past Simple negatives with didn't + base verb.",
    ],
    examples: [
      { target: "While I was cooking, the phone rang.", meaningTh: "ขณะที่ฉันกำลังทำอาหาร โทรศัพท์ก็ดังขึ้น", meaningEn: "Ongoing action interrupted by a short event." },
      { target: "They didn't visit the museum yesterday.", meaningTh: "เมื่อวานพวกเขาไม่ได้ไปพิพิธภัณฑ์", meaningEn: "Negative Past Simple with didn't + base verb." },
      { target: "At 9 p.m. last night, we were watching a film.", meaningTh: "ตอนสามทุ่มเมื่อคืน พวกเรากำลังดูหนังอยู่", meaningEn: "Action in progress at a specific past time." },
    ],
    commonMistakes: [
      { wrong: "I didn't went to work yesterday.", right: "I didn't go to work yesterday.", reasonTh: "หลัง didn't ต้องใช้กริยาช่องที่ 1 (go)", reasonEn: "Use base form 'go' after 'didn't'." },
      { wrong: "When she called, I cooked dinner.", right: "When she called, I was cooking dinner.", reasonTh: "การทำอาหารกำลังดำเนินอยู่ตอนเธอโทรมา จึงควรใช้ was cooking", reasonEn: "Use Past Continuous for the background action in progress." },
    ],
    exercises: [
      { id: "gr-en-a2-ps-1", kind: "mcq", promptTh: "I ___ home when it started to rain.", promptEn: "I ___ home when it started to rain.", options: ["walked", "was walking", "am walking", "walks"], correctAnswer: "was walking", hintTh: "เหตุการณ์เดินกำลังดำเนินอยู่ตอนฝนตกแทรกเข้ามา", explanationTh: "ใช้ was walking เพื่อบอกเหตุการณ์ที่กำลังเกิดขึ้นในอดีต", explanationEn: "Ongoing past action interrupted by 'started'." },
      { id: "gr-en-a2-ps-2", kind: "mcq", promptTh: "Where did you ___ last weekend?", promptEn: "Where did you ___ last weekend?", options: ["went", "gone", "go", "going"], correctAnswer: "go", hintTh: "หลัง did ใช้กริยารูปเดิม", explanationTh: "เมื่อมี did แล้ว กริยาหลักต้องเป็น go (V1)", explanationEn: "Use base verb 'go' in questions with 'did'." },
      { id: "gr-en-a2-ps-3", kind: "fill", promptTh: "เติม V2 ของคำว่า buy: She ___ a new laptop yesterday.", promptEn: "Write the past simple of 'buy': She ___ a new laptop yesterday.", correctAnswer: "bought", hintTh: "buy เป็นกริยาอปกติ (irregular verb)", explanationTh: "กริยาช่อง 2 ของ buy คือ bought", explanationEn: "The past simple form of 'buy' is 'bought'." },
    ],
    xpReward: 30,
  },
  {
    id: "gr-en-a2-comparatives",
    languageCode: "en",
    level: "A2",
    category: "sentence_basics",
    order: 4,
    title: "Comparatives & Superlatives",
    titleTh: "การเปรียบเทียบขั้นกว่าและขั้นสุด",
    summaryTh: "เปรียบเทียบ 2 สิ่งขึ้นไปอย่างถูกต้องด้วย -er/-est และ more/most",
    summaryEn: "Comparing two or more items accurately with -er/-est and more/most.",
    explanationTh:
      "คำคุณศัพท์สั้น (1 พยางค์ หรือ 2 พยางค์ลงท้าย -y) เติม -er / -est ส่วนคำยาว (2–3 พยางค์ขึ้นไป) ใช้ more / the most นำหน้า และห้ามใช้ more กับ -er ซ้อนกัน",
    explanationEn:
      "Short adjectives add -er/-est; longer adjectives use more/the most. Irregular forms include good → better → best and bad → worse → worst.",
    structure: "S + be + Adj-er / more Adj + than + N  |  S + be + the Adj-est / the most Adj",
    usageRulesTh: [
      "คำยกเว้นที่พบบ่อย: good → better → the best · bad → worse → the worst · far → farther/further",
      "ขั้นสุด (Superlative) ต้องมี the นำหน้าเสมอ",
      "คำลงท้ายด้วย -y เปลี่ยน y เป็น i ก่อนเติม -er/-est (happy → happier)",
    ],
    usageRulesEn: [
      "Memorize irregulars: good/better/best, bad/worse/worst.",
      "Always include 'the' before superlative adjectives.",
      "Change -y to -i before adding -er/-est (happy → happier).",
    ],
    examples: [
      { target: "Trains are faster than buses during rush hour.", meaningTh: "รถไฟเร็วกว่ารถเมล์ในช่วงเวลาเร่งด่วน", meaningEn: "Short adjective comparative." },
      { target: "This is the most reliable app I have used.", meaningTh: "นี่คือแอปที่น่าเชื่อถือที่สุดที่ฉันเคยใช้", meaningEn: "Long adjective superlative." },
      { target: "Her English is getting better every week.", meaningTh: "ภาษาอังกฤษของเธอดีขึ้นทุกสัปดาห์", meaningEn: "Irregular comparative form." },
    ],
    commonMistakes: [
      { wrong: "This book is more easier than the first one.", right: "This book is easier than the first one.", reasonTh: "ห้ามใช้ more ซ้อนกับคำที่เติม -er แล้ว", reasonEn: "Never combine 'more' with an -er comparative." },
      { wrong: "He is tallest student in the class.", right: "He is the tallest student in the class.", reasonTh: "ต้องใส่ the นำหน้าขั้นสุด (the tallest)", reasonEn: "Always put 'the' before a superlative." },
    ],
    exercises: [
      { id: "gr-en-a2-cmp-1", kind: "mcq", promptTh: "This exercise is ___ than the previous one.", promptEn: "This exercise is ___ than the previous one.", options: ["difficulter", "more difficult", "most difficult", "difficult"], correctAnswer: "more difficult", hintTh: "difficult มี 3 พยางค์", explanationTh: "คำยาว 3 พยางค์ใช้ more difficult + than", explanationEn: "Multi-syllable adjectives take 'more'." },
      { id: "gr-en-a2-cmp-2", kind: "mcq", promptTh: "Which sentence is correct?", promptEn: "Which sentence is correct?", options: ["It's the goodest hotel.", "It's the best hotel.", "It's better hotel.", "It's more better hotel."], correctAnswer: "It's the best hotel.", hintTh: "ขั้นสุดของ good เป็นรูปอปกติ", explanationTh: "good → better → the best", explanationEn: "The superlative of 'good' is 'the best'." },
      { id: "gr-en-a2-cmp-3", kind: "fill", promptTh: "เติมขั้นกว่าของคำว่า fast: A plane is ___ than a train.", promptEn: "Write the comparative of 'fast': A plane is ___ than a train.", correctAnswer: "faster", hintTh: "เติม -er หลัง fast", explanationTh: "fast เป็นคำสั้น เติม -er เป็น faster", explanationEn: "Add -er to short adjective 'fast'." },
    ],
    xpReward: 30,
  },
  // B1
  {
    id: "gr-en-b1-present-perfect",
    languageCode: "en",
    level: "B1",
    category: "tenses_aspect",
    order: 5,
    title: "Present Perfect vs. Past Simple",
    titleTh: "Present Perfect เทียบกับ Past Simple",
    summaryTh: "แยกประสบการณ์/ผลลัพธ์ที่เชื่อมถึงปัจจุบัน ออกจากเหตุการณ์ที่ระบุเวลาชัดเจนในอดีต",
    summaryEn: "Connecting past actions to the present vs. anchoring them to finished past times.",
    explanationTh:
      "ใช้ Present Perfect (have/has + V3) เมื่อไม่ระบุเวลาที่แน่ชัด เน้นประสบการณ์หรือผลที่ยังส่งผลถึงตอนนี้ (ใช้กับ ever, never, already, yet, since, for) ส่วน Past Simple (V2) ใช้เมื่อระบุเวลาที่จบไปแล้วชัดเจน เช่น yesterday, in 2022, last year",
    explanationEn:
      "Present Perfect connects past actions to the present (experience, ongoing duration with since/for, recent results). Past Simple is required when a finished past time expression is stated.",
    structure: "S + have/has + V3 (ever/already/since/for)  vs.  S + V2 (+ yesterday/last year)",
    usageRulesTh: [
      "since + จุดเริ่มต้นเวลา (since 2021) · for + ระยะเวลา (for three years)",
      "ห้ามใช้ Present Perfect กับคำบอกเวลาที่จบแล้วอย่าง yesterday, ago, in 2020",
      "yet ใช้ท้ายประโยคปฏิเสธหรือคำถามเพื่อถามว่า 'หรือยัง / ยังไม่'",
    ],
    usageRulesEn: [
      "Use 'since' with a starting point and 'for' with a duration.",
      "Do not pair Present Perfect with finished time adverbs like 'yesterday' or 'ago'.",
      "Place 'yet' at the end of negatives and questions.",
    ],
    examples: [
      { target: "I have lived in Chiang Mai since 2020.", meaningTh: "ฉันอาศัยอยู่ที่เชียงใหม่ตั้งแต่ปี 2020 (และยังอยู่ตอนนี้)", meaningEn: "Unfinished duration continuing to the present." },
      { target: "She moved to Tokyo two years ago.", meaningTh: "เธอย้ายไปโตเกียวเมื่อสองปีที่แล้ว", meaningEn: "Finished time ('two years ago') requires Past Simple." },
      { target: "Have you ever tried Korean cold noodles?", meaningTh: "คุณเคยลองกินบะหมี่เย็นเกาหลีไหม", meaningEn: "Life experience with 'ever'." },
    ],
    commonMistakes: [
      { wrong: "I have met him yesterday.", right: "I met him yesterday.", reasonTh: "มีคำว่า yesterday ต้องใช้ Past Simple (met)", reasonEn: "'Yesterday' requires Past Simple." },
      { wrong: "She works here since 2021.", right: "She has worked here since 2021.", reasonTh: "เหตุการณ์เริ่มในอดีตและต่อเนื่องถึงปัจจุบันต้องใช้ Present Perfect", reasonEn: "Use Present Perfect with 'since' for ongoing duration." },
    ],
    exercises: [
      { id: "gr-en-b1-pp-1", kind: "mcq", promptTh: "They ___ in London since last summer.", promptEn: "They ___ in London since last summer.", options: ["lived", "live", "have lived", "are living"], correctAnswer: "have lived", hintTh: "สังเกตคำว่า since last summer", explanationTh: "since + จุดเริ่มต้น ใช้ Present Perfect (have lived)", explanationEn: "'Since' signals Present Perfect for ongoing duration." },
      { id: "gr-en-b1-pp-2", kind: "mcq", promptTh: "We ___ that movie last Friday.", promptEn: "We ___ that movie last Friday.", options: ["have seen", "saw", "seen", "see"], correctAnswer: "saw", hintTh: "last Friday เป็นเวลาที่จบแล้วชัดเจน", explanationTh: "ระบุเวลาที่จบไปแล้วต้องใช้ Past Simple (saw)", explanationEn: "'Last Friday' requires Past Simple." },
      { id: "gr-en-b1-pp-3", kind: "fill", promptTh: "เติม since หรือ for: I have studied Japanese ___ two years.", promptEn: "Fill 'since' or 'for': I have studied Japanese ___ two years.", correctAnswer: "for", hintTh: "two years คือระยะเวลา", explanationTh: "ใช้ for นำหน้าระยะเวลา (for two years)", explanationEn: "'For' precedes a length of time." },
    ],
    xpReward: 35,
  },
  {
    id: "gr-en-b1-passive",
    languageCode: "en",
    level: "B1",
    category: "clauses_connectors",
    order: 6,
    title: "Passive Voice Basics",
    titleTh: "กรรมวาจก (Passive Voice)",
    summaryTh: "เน้นผู้ถูกกระทำหรือผลลัพธ์มากกว่าผู้ลงมือทำ ใช้มากในข่าวและงานทางการ",
    summaryEn: "Focusing on the receiver of an action in news, reports, and formal writing.",
    explanationTh:
      "สร้าง Passive Voice ด้วยการนำกรรมของประโยคขึ้นมาเป็นประธาน ตามด้วย be (ผันตามกาล) + กริยาช่องที่ 3 (V3) หากต้องการบอกผู้กระทำ ให้ตามด้วย by + ผู้กระทำ",
    explanationEn:
      "Promote the object to subject position and use the appropriate tense of 'be' + past participle (V3). Add 'by + agent' only when the doer matters.",
    structure: "S (ผู้ถูกกระทำ) + be (ผันตาม Tense) + V3 (+ by + ผู้กระทำ)",
    usageRulesTh: [
      "Present Passive: is/are + V3 · Past Passive: was/were + V3 · Future Passive: will be + V3",
      "เหมาะเมื่อไม่รู้ว่าใครทำ หรืออยากเน้นกระบวนการ/ผลลัพธ์เป็นหลัก",
    ],
    usageRulesEn: [
      "Match 'be' to the tense: is/are + V3, was/were + V3, will be + V3.",
      "Ideal when the agent is unknown, obvious, or less important than the result.",
    ],
    examples: [
      { target: "The report is updated every Monday.", meaningTh: "รายงานฉบับนี้ถูกอัปเดตทุกวันจันทร์", meaningEn: "Present Simple passive." },
      { target: "This bridge was built in 1998.", meaningTh: "สะพานแห่งนี้ถูกสร้างขึ้นในปี 1998", meaningEn: "Past Simple passive." },
      { target: "The parcel will be delivered tomorrow.", meaningTh: "พัสดุจะถูกจัดส่งในวันพรุ่งนี้", meaningEn: "Future passive with modal." },
    ],
    commonMistakes: [
      { wrong: "The cake was eat by Tom.", right: "The cake was eaten by Tom.", reasonTh: "ต้องใช้กริยาช่องที่ 3 (eaten) ไม่ใช่ช่อง 1", reasonEn: "Always use the past participle (eaten)." },
      { wrong: "The email sent yesterday.", right: "The email was sent yesterday.", reasonTh: "อีเมลไม่สามารถส่งตัวเองได้ ต้องมี be (was) + V3", reasonEn: "Passive requires 'be' before the past participle." },
    ],
    exercises: [
      { id: "gr-en-b1-pas-1", kind: "mcq", promptTh: "English ___ in many countries worldwide.", promptEn: "English ___ in many countries worldwide.", options: ["speaks", "is spoken", "spoke", "was speaking"], correctAnswer: "is spoken", hintTh: "ภาษาอังกฤษเป็นฝ่ายถูกพูด", explanationTh: "Present Simple Passive: is + spoken", explanationEn: "Use 'is spoken' for a general passive truth." },
      { id: "gr-en-b1-pas-2", kind: "mcq", promptTh: "The new library ___ last year.", promptEn: "The new library ___ last year.", options: ["opened", "is opened", "was opened", "will opened"], correctAnswer: "was opened", hintTh: "อดีต (last year) + ห้องสมุดถูกเปิด", explanationTh: "Past Simple Passive: was + opened", explanationEn: "Use 'was opened' for a completed passive event." },
      { id: "gr-en-b1-pas-3", kind: "fill", promptTh: "เติม V3 ของ write: This novel was ___ by a Thai author.", promptEn: "Fill the past participle of 'write': This novel was ___ by a Thai author.", correctAnswer: "written", hintTh: "write → wrote → ...", explanationTh: "V3 ของ write คือ written", explanationEn: "The past participle of 'write' is 'written'." },
    ],
    xpReward: 35,
  },
  // B2
  {
    id: "gr-en-b2-conditionals",
    languageCode: "en",
    level: "B2",
    category: "conditionals_mood",
    order: 7,
    title: "Conditionals: 2nd, 3rd & Mixed",
    titleTh: "ประโยคเงื่อนไข If-Clause แบบที่ 2, 3 และแบบผสม",
    summaryTh: "สมมติเรื่องที่ตรงข้ามความจริงในปัจจุบัน อดีต และการเชื่อมผลลัพธ์ข้ามเวลา",
    summaryEn: "Hypothetical present, counterfactual past, and mixed-time conditionals.",
    explanationTh:
      "Type 2 สมมติสิ่งที่เป็นไปไม่ได้หรือไม่น่าเกิดในปัจจุบัน (If + V2, would + V1) · Type 3 เสียดายหรือสมมติเหตุการณ์ที่ผ่านไปแล้วในอดีต (If + had V3, would have V3) · Mixed Conditional ผสมอดีตที่ส่งผลต่อปัจจุบัน (If + had V3, would + V1)",
    explanationEn:
      "2nd conditional covers unreal present/future situations. 3rd conditional reflects on alternate past outcomes. Mixed conditionals link a past condition to a present result.",
    structure: "2nd: If + V2, would + V1  |  3rd: If + had V3, would have V3  |  Mixed: If + had V3, would + V1",
    usageRulesTh: [
      "ใน Type 2 นิยมใช้ were กับทุกประธานในภาษาเขียน (If I were you...)",
      "ห้ามใส่ would ในอนุประโยค If-clause",
    ],
    usageRulesEn: [
      "Prefer 'were' for all subjects in formal 2nd conditionals.",
      "Never place 'would' inside the if-clause itself.",
    ],
    examples: [
      { target: "If I had more time, I would learn German.", meaningTh: "ถ้าฉันมีเวลามากกว่านี้ ฉันคงเรียนภาษาเยอรมัน", meaningEn: "2nd conditional — unreal present." },
      { target: "If she had left earlier, she wouldn't have missed the flight.", meaningTh: "ถ้าเธอออกเร็วกว่านี้ เธอคงไม่ตกเครื่องบิน", meaningEn: "3rd conditional — counterfactual past." },
      { target: "If I had saved money, I would be traveling now.", meaningTh: "ถ้าฉันเก็บเงินไว้ ตอนนี้ฉันคงกำลังเที่ยวอยู่", meaningEn: "Mixed conditional — past cause, present result." },
    ],
    commonMistakes: [
      { wrong: "If I would have known, I would have called.", right: "If I had known, I would have called.", reasonTh: "ใน If-clause ของ Type 3 ใช้ had + V3 เท่านั้น", reasonEn: "Never put 'would have' inside the if-clause." },
      { wrong: "If he would study harder, he will pass.", right: "If he studied harder, he would pass.", reasonTh: "ไม่ใช้ would หลัง If และให้คู่กริยาตรงตามแบบ (studied / would pass)", reasonEn: "Keep tense pairs consistent without 'would' after 'if'." },
    ],
    exercises: [
      { id: "gr-en-b2-cond-1", kind: "mcq", promptTh: "If I ___ you, I would accept that scholarship.", promptEn: "If I ___ you, I would accept that scholarship.", options: ["am", "was be", "were", "had been"], correctAnswer: "were", hintTh: "สำนวนมาตรฐานของ Type 2", explanationTh: "If I were you ใช้ให้คำแนะนำในสถานการณ์สมมติ", explanationEn: "Use 'were' in the fixed 2nd conditional frame." },
      { id: "gr-en-b2-cond-2", kind: "mcq", promptTh: "If they ___ the map, they wouldn't have gotten lost.", promptEn: "If they ___ the map, they wouldn't have gotten lost.", options: ["checked", "had checked", "would check", "check"], correctAnswer: "had checked", hintTh: "ผลลัพธ์เป็น wouldn't have gotten lost (Type 3)", explanationTh: "Type 3 ต้องจับคู่ If + had + V3 กับ would have + V3", explanationEn: "3rd conditional requires Past Perfect in the if-clause." },
      { id: "gr-en-b2-cond-3", kind: "fill", promptTh: "เติมคำเดียวให้สมบูรณ์: If she had slept well, she ___ feel tired now.", promptEn: "Complete the mixed conditional: If she had slept well, she ___ feel tired now.", correctAnswer: "wouldn't", hintTh: "ความหมายคือ 'คงไม่รู้สึกเหนื่อยตอนนี้'", explanationTh: "Mixed Conditional ใช้ wouldn't + V1 สำหรับผลในปัจจุบัน", explanationEn: "Mixed conditional links past cause to present 'wouldn't + verb'." },
    ],
    xpReward: 40,
  },
  {
    id: "gr-en-b2-relative-clauses",
    languageCode: "en",
    level: "B2",
    category: "clauses_connectors",
    order: 8,
    title: "Defining vs. Non-Defining Relative Clauses",
    titleTh: "อนุประโยคขยายนามแบบจำเป็นและไม่จำเป็น",
    summaryTh: "ขยายข้อมูลบุคคล/สิ่งของให้ชัดเจนพร้อมการใช้เครื่องหมายจุลภาค (comma) อย่างถูกต้อง",
    summaryEn: "Using who, which, whose, where, and commas accurately to add essential or extra detail.",
    explanationTh:
      "Defining Clause ให้ข้อมูลจำเป็นที่ระบุว่าหมายถึงใคร/อันไหน (ไม่ใส่ comma และใช้ that ได้) ส่วน Non-Defining Clause ให้ข้อมูลเสริมเท่านั้น ต้องมี comma คั่นทั้งหน้าและหลัง และ **ห้ามใช้ that**",
    explanationEn:
      "Defining clauses identify the noun and omit commas ('that' is allowed). Non-defining clauses add extra information inside commas and never accept 'that'.",
    structure: "Defining: N + who/which/that + clause  |  Non-defining: N, who/which + clause, ...",
    usageRulesTh: [
      "ใช้ whose เพื่อแสดงความเป็นเจ้าของ (the writer whose book won...)",
      "ใน Non-defining clause หลังเครื่องหมาย comma ใช้ who / which เท่านั้น ห้ามใช้ that",
    ],
    usageRulesEn: [
      "Use 'whose' to show possession for people and organizations.",
      "Never replace 'who' or 'which' with 'that' inside commas.",
    ],
    examples: [
      { target: "The engineer who designed this bridge lives in Zurich.", meaningTh: "วิศวกรคนที่ออกแบบสะพานนี้อาศัยอยู่ที่ซูริก", meaningEn: "Defining clause identifying which engineer." },
      { target: "Kyoto, which used to be Japan's capital, attracts millions of visitors.", meaningTh: "เกียวโต ซึ่งเคยเป็นเมืองหลวงของญี่ปุ่น ดึงดูดนักท่องเที่ยวหลายล้านคน", meaningEn: "Non-defining clause set off by commas." },
      { target: "That is the mentor whose advice changed my career.", meaningTh: "นั่นคือพี่เลี้ยงที่คำแนะนำของเขาเปลี่ยนเส้นทางอาชีพฉัน", meaningEn: "Possessive relative pronoun 'whose'." },
    ],
    commonMistakes: [
      { wrong: "Paris, that is in France, is famous for art.", right: "Paris, which is in France, is famous for art.", reasonTh: "ใน Non-defining clause (มี comma) ห้ามใช้ that", reasonEn: "'That' is never allowed in non-defining relative clauses." },
      { wrong: "The woman who her car broke down called us.", right: "The woman whose car broke down called us.", reasonTh: "แสดงความเป็นเจ้าของต้องใช้ whose", reasonEn: "Use 'whose' instead of 'who her'." },
    ],
    exercises: [
      { id: "gr-en-b2-rel-1", kind: "mcq", promptTh: "Bangkok, ___ is famous for street food, never sleeps.", promptEn: "Bangkok, ___ is famous for street food, never sleeps.", options: ["that", "which", "who", "where"], correctAnswer: "which", hintTh: "มีเครื่องหมาย comma และขยายคำนามชื่อเมืองในฐานะประธาน", explanationTh: "Non-defining clause ที่ทำหน้าที่ประธานต้องใช้ which", explanationEn: "Use 'which' inside commas; 'that' is forbidden." },
      { id: "gr-en-b2-rel-2", kind: "mcq", promptTh: "She met the author ___ novel won the prize.", promptEn: "She met the author ___ novel won the prize.", options: ["who", "which", "whose", "whom"], correctAnswer: "whose", hintTh: "novel เป็นของ author", explanationTh: "ใช้ whose เชื่อมความเป็นเจ้าของ", explanationEn: "'Whose' expresses possession." },
      { id: "gr-en-b2-rel-3", kind: "fill", promptTh: "เติม relative pronoun บอกสถานที่: That's the café ___ we first met.", promptEn: "Fill the relative adverb for place: That's the café ___ we first met.", correctAnswer: "where", hintTh: "หมายถึง 'สถานที่ที่'", explanationTh: "where ใช้ขยายสถานที่เมื่อตามด้วยประโยคสมบูรณ์", explanationEn: "Use 'where' for locations." },
    ],
    xpReward: 40,
  },
  // C1
  {
    id: "gr-en-c1-inversion",
    languageCode: "en",
    level: "C1",
    category: "discourse_style",
    order: 9,
    title: "Negative Inversion for Emphasis",
    titleTh: "การสลับตำแหน่งประธาน–กริยาเพื่อเน้นย้ำ (Inversion)",
    summaryTh: "ยกระดับงานเขียนและสุนทรพจน์ด้วยโครงสร้าง Never, Rarely, Not only, Hardly",
    summaryEn: "Elevated emphatic word order following initial negative or restrictive adverbs.",
    explanationTh:
      "เมื่อนำคำวิเศษณ์เชิงปฏิเสธหรือจำกัดความหมาย (Never, Rarely, Seldom, Not only, Under no circumstances, Hardly) มาวางไว้ต้นประโยคเพื่อเน้นอารมณ์หรือความทางการ ต้องสลับกริยาช่วยมาไว้หน้าประธานเหมือนประโยคคำถาม",
    explanationEn:
      "When a negative or restrictive adverbial moves to sentence-initial position, invert the auxiliary verb and subject just as in a question.",
    structure: "Negative Adverb + Auxiliary (do/have/had/should/can) + S + Main Verb",
    usageRulesTh: [
      "Not only + กริยาช่วย + S + V, but also ...",
      "No sooner + had + S + V3 + than + S + V2 (ทันทีที่...ก็...)",
      "Under no circumstances + must/should/can + S + V1",
    ],
    usageRulesEn: [
      "Pair 'Not only' with 'but (also)' in the second clause.",
      "Pair 'No sooner ... had' with 'than', and 'Hardly ... had' with 'when'.",
    ],
    examples: [
      { target: "Rarely have I seen such remarkable dedication.", meaningTh: "น้อยครั้งนักที่ฉันจะได้เห็นความทุ่มเทอันน่าทึ่งเช่นนี้", meaningEn: "Initial 'Rarely' triggers auxiliary inversion." },
      { target: "Not only did the team meet the deadline, but they also exceeded expectations.", meaningTh: "ทีมไม่เพียงส่งงานทันกำหนดเท่านั้น แต่ยังทำได้เกินความคาดหมายอีกด้วย", meaningEn: "Inversion with 'did' after 'Not only'." },
      { target: "Under no circumstances should this password be shared.", meaningTh: "ห้ามแบ่งปันรหัสผ่านนี้ไม่ว่าในกรณีใดทั้งสิ้น", meaningEn: "Formal prohibition using modal inversion." },
    ],
    commonMistakes: [
      { wrong: "Never I have experienced this before.", right: "Never have I experienced this before.", reasonTh: "ต้องสลับ have มาไว้หน้า I", reasonEn: "Invert auxiliary 'have' before subject 'I'." },
      { wrong: "Not only she speaks Thai, but also Japanese.", right: "Not only does she speak Thai, but also Japanese.", reasonTh: "ต้องเติม does หน้าประธานและใช้ speak รูปเดิม", reasonEn: "Insert 'does' for inversion in Present Simple." },
    ],
    exercises: [
      { id: "gr-en-c1-inv-1", kind: "mcq", promptTh: "Seldom ___ such a transparent explanation.", promptEn: "Seldom ___ such a transparent explanation.", options: ["we hear", "do we hear", "we do hear", "hearing we"], correctAnswer: "do we hear", hintTh: "Seldom อยู่ต้นประโยคต้องสลับกริยาช่วย", explanationTh: "เติม do หน้า we เพื่อทำ Inversion", explanationEn: "Inversion requires 'do we hear'." },
      { id: "gr-en-c1-inv-2", kind: "mcq", promptTh: "No sooner had we arrived ___ the concert began.", promptEn: "No sooner had we arrived ___ the concert began.", options: ["when", "than", "that", "then"], correctAnswer: "than", hintTh: "คู่โครงสร้างของ No sooner คือ ...", explanationTh: "No sooner ... than เป็นคู่คำเชื่อมมาตรฐาน", explanationEn: "'No sooner' always pairs with 'than'." },
      { id: "gr-en-c1-inv-3", kind: "fill", promptTh: "เติมกริยาช่วย: Rarely ___ he complain about overtime.", promptEn: "Fill the auxiliary: Rarely ___ he complain about overtime.", correctAnswer: "does", hintTh: "Present Simple ประธาน he", explanationTh: "ใช้ does หน้า he ตามหลัก Inversion", explanationEn: "Use 'does' before singular 'he'." },
    ],
    xpReward: 45,
  },
  {
    id: "gr-en-c1-cleft",
    languageCode: "en",
    level: "C1",
    category: "discourse_style",
    order: 10,
    title: "Cleft Sentences (It is… / What…)",
    titleTh: "ประโยคเน้นจุดสนใจ (Cleft Sentences)",
    summaryTh: "ดึงจุดสำคัญในประโยคให้โดดเด่นขึ้นด้วยโครงสร้าง It-cleft และ Wh-cleft",
    summaryEn: "Structuring information to spotlight specific facts, causes, or actions.",
    explanationTh:
      "Cleft Sentence ช่วยแบ่งประโยคเดียวออกเป็นสองส่วนเพื่อชี้ชัดสิ่งที่ต้องการเน้น เช่น It was [จุดที่เน้น] that/who... หรือ What + S + V + is/was + [สิ่งที่ต้องการเน้น]",
    explanationEn:
      "Cleft sentences split a single clause into two parts to foreground key information for persuasion, contrast, or clarity in presentations and essays.",
    structure: "It is/was + [Focus] + that/who + ...  |  What + S + V + is/was + [Focus]",
    usageRulesTh: [
      "ใช้ It-cleft เมื่อต้องการแก้ความเข้าใจผิดหรือโต้แย้ง (It was Tuesday, not Monday, that...)",
      "ใช้ What-cleft เพื่อดึงความสนใจผู้ฟังก่อนเผยประเด็นสำคัญ",
    ],
    usageRulesEn: [
      "Use it-clefts to correct assumptions or add sharp contrast.",
      "Use wh-clefts ('What matters most is...') to frame the main takeaway.",
    ],
    examples: [
      { target: "It was consistency that made her fluent.", meaningTh: "ความสม่ำเสมอต่างหากที่ทำให้เธอพูดได้อย่างคล่องแคล่ว", meaningEn: "It-cleft highlighting the key cause." },
      { target: "What the proposal lacks is a realistic timeline.", meaningTh: "สิ่งที่ข้อเสนอยังขาดอยู่คือกรอบเวลาที่ทำได้จริง", meaningEn: "Wh-cleft spotlighting a gap." },
      { target: "All I need right now is ten minutes of quiet.", meaningTh: "ทั้งหมดที่ฉันต้องการตอนนี้คือความเงียบแค่สิบนาที", meaningEn: "All-cleft variant for concise emphasis." },
    ],
    commonMistakes: [
      { wrong: "What matters is to keep going it.", right: "What matters is keeping going.", reasonTh: "ไม่ใส่กรรม it ซ้ำ และใช้ gerund หรือ to-infinitive ให้กระชับ", reasonEn: "Avoid redundant object pronoun 'it'." },
      { wrong: "It were my colleagues that helped me.", right: "It was my colleagues who helped me.", reasonTh: "It ต้องจับคู่กับ is/was เสมอแม้คำนามที่เน้นจะเป็นพหูพจน์", reasonEn: "Keep singular 'It is/was' even for plural focus nouns." },
    ],
    exercises: [
      { id: "gr-en-c1-clf-1", kind: "mcq", promptTh: "___ impressed the judges was her calm delivery.", promptEn: "___ impressed the judges was her calm delivery.", options: ["It", "What", "Which", "That"], correctAnswer: "What", hintTh: "โครงสร้าง ___ + V + was + Noun", explanationTh: "What-cleft ทำหน้าที่ 'สิ่งที่...คือ'", explanationEn: "Wh-cleft begins with 'What'." },
      { id: "gr-en-c1-clf-2", kind: "mcq", promptTh: "Choose the correct It-cleft sentence.", promptEn: "Choose the correct It-cleft sentence.", options: ["It were the results that surprised us.", "It was the results that surprised us.", "It are the results that surprised us.", "There was the results that surprised us."], correctAnswer: "It was the results that surprised us.", hintTh: "หลัง It ใช้เอกพจน์เสมอ", explanationTh: "ใช้ It was แม้ focus noun จะเป็นพหูพจน์", explanationEn: "Always use singular 'It is/was'." },
      { id: "gr-en-c1-clf-3", kind: "fill", promptTh: "เติมคำหนึ่งคำ: All ___ we ask for is fair feedback.", promptEn: "Fill one word: All ___ we ask for is fair feedback.", correctAnswer: "that", hintTh: "คำเชื่อมขยายคำว่า All", explanationTh: "ใช้ that ในโครงสร้าง All (that) + S + V + is", explanationEn: "'That' naturally follows 'All' in cleft frames." },
    ],
    xpReward: 45,
  },
  // C2
  {
    id: "gr-en-c2-subjunctive",
    languageCode: "en",
    level: "C2",
    category: "conditionals_mood",
    order: 11,
    title: "Mandative Subjunctive & Formal Conditionals",
    titleTh: "มาลาสมมติ (Mandative Subjunctive) และเงื่อนไขขั้นสูง",
    summaryTh: "ควบคุมน้ำเสียงทางกฎหมาย การทูต และวิชาการระดับสูงด้วยรูปกริยาบริสุทธิ์",
    summaryEn: "Diplomatic, legal, and academic precision with bare-infinitive subjunctive and inverted conditionals.",
    explanationTh:
      "หลังกริยาหรือคำคุณศัพท์ที่แสดงข้อเรียกร้อง/ความจำเป็น (insist, demand, recommend, essential, imperative) สามารถใช้รูปกริยาช่องเดิมไม่ผัน (bare infinitive) กับทุกประธาน รวมถึงโครงสร้างเงื่อนไขตัด if อย่าง Had we known... / Were it to fail... / Should you require...",
    explanationEn:
      "After verbs/adjectives of recommendation or urgency, use the uninflected base verb for all subjects. Formal writing also replaces 'if' with auxiliary inversion (Had, Were, Should).",
    structure: "suggest/insist/essential + that + S + V-base (be/not be)  |  Had/Were/Should + S + ...",
    usageRulesTh: [
      "รูปปฏิเสธใช้ not + V-base โดยไม่ใช้ don't/doesn't (suggested that he not resign)",
      "Inverted Conditionals: Should = If (Type 1) · Were = If (Type 2) · Had = If (Type 3)",
    ],
    usageRulesEn: [
      "Negate the subjunctive with 'not' directly before the base verb.",
      "Replace 'if' with Should/Were/Had for polished formal style.",
    ],
    examples: [
      { target: "The committee insisted that the data be audited independently.", meaningTh: "คณะกรรมการยืนกรานว่าต้องตรวจสอบข้อมูลอย่างเป็นอิสระ", meaningEn: "Passive mandative subjunctive ('be audited')." },
      { target: "It is imperative that she not miss the briefing.", meaningTh: "จำเป็นอย่างยิ่งที่เธอต้องไม่พลาดการบรรยายสรุป", meaningEn: "Negative subjunctive without 'doesn't'." },
      { target: "Were the policy to pass, housing costs could ease.", meaningTh: "หากนโยบายนี้ผ่านจริง ค่าที่อยู่อาศัยอาจผ่อนคลายลง", meaningEn: "Inverted 2nd conditional with 'Were ... to'." },
    ],
    commonMistakes: [
      { wrong: "They recommended that he goes early.", right: "They recommended that he go early.", reasonTh: "ใน Mandative Subjunctive ใช้ go (ไม่เติม -s)", reasonEn: "Use the uninflected base verb 'go'." },
      { wrong: "It is vital that she doesn't forget.", right: "It is vital that she not forget.", reasonTh: "รูปทางการของ Subjunctive ใช้ not forget โดยไม่ใส่ doesn't", reasonEn: "Formal subjunctive negation uses 'not + base verb'." },
    ],
    exercises: [
      { id: "gr-en-c2-sub-1", kind: "mcq", promptTh: "The board demanded that the CEO ___ immediately.", promptEn: "The board demanded that the CEO ___ immediately.", options: ["resigns", "resigned", "resign", "to resign"], correctAnswer: "resign", hintTh: "demand that + ประธาน + กริยาไม่ผัน", explanationTh: "ใช้รูปกริยาบริสุทธิ์ resign ใน Subjunctive", explanationEn: "Mandative subjunctive takes the bare infinitive." },
      { id: "gr-en-c2-sub-2", kind: "mcq", promptTh: "___ you have any further questions, please contact us.", promptEn: "___ you have any further questions, please contact us.", options: ["Were", "Had", "Should", "Would"], correctAnswer: "Should", hintTh: "รูปทางการของ If you have...", explanationTh: "Should + S + V1 ใช้แทน If ในประโยคทางการ", explanationEn: "'Should' replaces 'if' in formal 1st conditionals." },
      { id: "gr-en-c2-sub-3", kind: "fill", promptTh: "เติมคำหนึ่งคำ: It is crucial that the document ___ reviewed tonight.", promptEn: "Fill one word: It is crucial that the document ___ reviewed tonight.", correctAnswer: "be", hintTh: "Passive Subjunctive = ___ + V3", explanationTh: "ใช้ be (ไม่เปลี่ยนเป็น is) ตามหลัก Subjunctive", explanationEn: "Use base 'be' for passive mandative subjunctive." },
    ],
    xpReward: 50,
  },
  {
    id: "gr-en-c2-participle-hedging",
    languageCode: "en",
    level: "C2",
    category: "discourse_style",
    order: 12,
    title: "Nominative Absolute & Academic Hedging",
    titleTh: "วลีกริยาเชิงสัมบูรณ์และการลดทอนน้ำหนักอย่างมีชั้นเชิง",
    summaryTh: "เขียนบทความวิเคราะห์ได้กระชับ สละสลวย และแม่นยำตามหลักวิชาการระดับ C2",
    summaryEn: "Compressing clauses via absolute constructions and calibrating claims with precision hedging.",
    explanationTh:
      "Nominative Absolute ใช้คำนามตามด้วย Participle (เช่น Weather permitting, All things considered) เพื่อสรุปบริบทอย่างกระชับ ส่วน Hedging คือการใช้ถ้อยคำอย่าง arguably, ostensibly, tend to, it appears that เพื่อนำเสนอข้อโต้แย้งอย่างรอบคอบและน่าเชื่อถือ",
    explanationEn:
      "Absolute constructions tuck contextual clauses into compact phrases (Noun + Participle). Academic hedging calibrates certainty using modal adverbs, verbs, and cautious framing.",
    structure: "Noun + V-ing/V3, S + V  |  arguably / ostensibly / appear to / be inclined to",
    usageRulesTh: [
      "ระวัง Dangling Participle: ประธานของ Participle ที่ไม่มีคำนามนำหน้าต้องตรงกับประธานของประโยคหลัก",
      "Hedging ช่วยให้ข้อเขียนวิชาการไม่สรุปแบบเหมารวมเกินหลักฐานที่มี",
    ],
    usageRulesEn: [
      "Ensure participial clauses without an explicit subject share the main clause subject.",
      "Prefer calibrated claims ('appears to correlate') over absolute overstatements.",
    ],
    examples: [
      { target: "All factors considered, the merger remains strategically sound.", meaningTh: "เมื่อพิจารณาปัจจัยทั้งหมดแล้ว การควบรวมกิจการยังสมเหตุสมผลเชิงกลยุทธ์", meaningEn: "Absolute phrase framing the judgment." },
      { target: "The policy is ostensibly aimed at reducing congestion.", meaningTh: "นโยบายนี้ดูเหมือนมีเป้าหมายเพื่อลดความแออัดเป็นหลัก (แฝงความสงสัยเล็กน้อย)", meaningEn: "'Ostensibly' signals stated intent vs. possible reality." },
      { target: "Having reviewed the findings, the panel cautiously endorsed the trial.", meaningTh: "หลังพิจารณาผลการศึกษาแล้ว คณะกรรมการจึงให้การรับรองการทดลองอย่างระมัดระวัง", meaningEn: "Perfect participle + hedging adverb." },
    ],
    commonMistakes: [
      { wrong: "Walking down the street, the building looked tall.", right: "Walking down the street, I noticed the building looked tall.", reasonTh: "อาคารเดินบนถนนไม่ได้ (Dangling Participle)", reasonEn: "The subject of the participle must match the main subject." },
      { wrong: "This proves with 100% certainty that X causes Y.", right: "The data tentatively suggests a correlation between X and Y.", reasonTh: "งานเขียนระดับสูงควรลดทอนข้ออ้างให้สมส่วนกับหลักฐาน", reasonEn: "Academic C2 tone prefers measured hedging." },
    ],
    exercises: [
      { id: "gr-en-c2-abs-1", kind: "mcq", promptTh: "Weather ___, the ceremony will take place outdoors.", promptEn: "Weather ___, the ceremony will take place outdoors.", options: ["permitted", "permitting", "permits", "to permit"], correctAnswer: "permitting", hintTh: "สำนวน Nominative Absolute ที่ใช้ประจำ", explanationTh: "Weather permitting แปลว่า 'หากสภาพอากาศเอื้ออำนวย'", explanationEn: "'Weather permitting' is the active absolute phrase." },
      { id: "gr-en-c2-abs-2", kind: "mcq", promptTh: "Which adverb gently questions whether a stated reason is the true one?", promptEn: "Which adverb gently questions whether a stated reason is the true one?", options: ["unquestionably", "ostensibly", "literally", "utterly"], correctAnswer: "ostensibly", hintTh: "แปลว่า 'ในเบื้องต้น/ดูผิวเผินเหมือนจะเป็นเช่นนั้น'", explanationTh: "ostensibly เป็น hedging ที่บ่งบอกว่าสิ่งที่อ้างอาจไม่ทั้งหมด", explanationEn: "'Ostensibly' signals apparent rather than confirmed intent." },
      { id: "gr-en-c2-abs-3", kind: "fill", promptTh: "เติมคำเดียวให้สมบูรณ์: All things ___, we exceeded the target.", promptEn: "Fill one word: All things ___, we exceeded the target.", correctAnswer: "considered", hintTh: "Passive participle = เมื่อถูกพิจารณาแล้ว", explanationTh: "All things considered เป็นสำนวนมาตรฐานระดับสูง", explanationEn: "Passive participle 'considered' completes the absolute phrase." },
    ],
    xpReward: 50,
  },
];
