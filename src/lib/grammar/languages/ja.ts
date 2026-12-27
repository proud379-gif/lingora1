import type { GrammarTopic } from "../types";

export const GRAMMAR_JA_TOPICS: GrammarTopic[] = [
  {
    id: "gr-ja-a1-wa-desu",
    languageCode: "ja",
    level: "A1",
    category: "sentence_basics",
    order: 1,
    title: "は … です (Topic & Copula)",
    titleTh: "โครงสร้างหัวข้อประโยค は … です",
    summaryTh: "แนะนำตัว ระบุชื่อ อาชีพ และสร้างประโยคบอกเล่า/ปฏิเสธพื้นฐาน",
    summaryEn: "Introducing topics, identities, and polite affirmative/negative endings.",
    explanationTh:
      "คำช่วย は (ออกเสียง 'วะ') ใช้ชี้หัวข้อของประโยค ส่วน です (เดะ-สึ) ปิดท้ายประโยคอย่างสุภาพ หากเป็นปฏิเสธเปลี่ยนเป็น ではありません หรือ じゃありません",
    explanationEn:
      "The topic marker は (pronounced 'wa') sets what the sentence is about. です ends polite noun/na-adjective sentences; negate with ではありません or じゃありません.",
    structure: "[หัวข้อ] は [คำนาม/คุณศัพท์] です / ではありません",
    usageRulesTh: [
      "は เมื่อทำหน้าที่เป็นคำช่วยจะออกเสียงว่า 'วะ' ไม่ใช่ 'ฮะ'",
      "เติม か ท้ายประโยคเพื่อเปลี่ยนเป็นคำถามทันที (ครับ/คะไหม)",
    ],
    usageRulesEn: [
      "Pronounce topic particle は as 'wa'.",
      "Append か to form a polite yes/no question.",
    ],
    examples: [
      { target: "私は学生です。", reading: "วะ-ทะ-ชิ วะ งะ-คุ-เซ เดะ-สึ", meaningTh: "ฉันเป็นนักเรียนครับ/ค่ะ", meaningEn: "I am a student." },
      { target: "これはペンではありません。", reading: "โคะ-เระ วะ เพ็น เดะ-วะ อะ-ริ-มะ-เซ็น", meaningTh: "นี่ไม่ใช่ปากกาครับ/ค่ะ", meaningEn: "This is not a pen." },
      { target: "タイ人ですか。", reading: "ไท-จิน เดะ-สึ กะ", meaningTh: "เป็นคนไทยใช่ไหมครับ/คะ", meaningEn: "Are you Thai?" },
    ],
    commonMistakes: [
      { wrong: "私ハ学生です (อ่านว่า ฮะ)", right: "私は学生です (อ่านว่า วะ)", reasonTh: "ในฐานะคำช่วยหัวข้อ は ออกเสียงเป็น 'วะ'", reasonEn: "Topic marker は is always pronounced 'wa'." },
      { wrong: "です ไม่ใช่ ですか ในประโยคคำถาม", right: "学生ですか。", reasonTh: "ต้องเติม か ท้ายประโยคเพื่อแสดงคำถาม", reasonEn: "Add か at the end of polite questions." },
    ],
    exercises: [
      { id: "gr-ja-a1-1", kind: "mcq", promptTh: "เลือกคำช่วยหัวข้อ: 私 ___ エンジニアです。", promptEn: "Choose the topic marker: 私 ___ エンジニアです。", options: ["を", "は", "に", "へ"], correctAnswer: "は", hintTh: "ชี้หัวข้อ 'สำหรับฉันแล้ว'", explanationTh: "ใช้ は (วะ) ชี้หัวข้อประโยค", explanationEn: "は marks the topic of the sentence." },
      { id: "gr-ja-a1-2", kind: "mcq", promptTh: "รูปปฏิเสธสุภาพของ 学生です คือข้อใด", promptEn: "Which is the polite negative of 学生です?", options: ["学生でした", "学生ではありません", "学生ですか", "学生でしたか"], correctAnswer: "学生ではありません", hintTh: "ปฏิเสธรูปปัจจุบันสุภาพ", explanationTh: "ではありません แปลว่า 'ไม่ใช่/ไม่เป็น'", explanationEn: "ではありません is the polite negative copula." },
      { id: "gr-ja-a1-3", kind: "fill", promptTh: "เติมคำลงท้ายประโยคคำถาม: 日本人です___", promptEn: "Add the question particle: 日本人です___", correctAnswer: "か", hintTh: "หนึ่งพยางค์ที่ใช้ปิดท้ายคำถาม", explanationTh: "เติม か เพื่อเปลี่ยนเป็นคำถาม", explanationEn: "Append か to form a question." },
    ],
    xpReward: 25,
  },
  {
    id: "gr-ja-a2-te-form",
    languageCode: "ja",
    level: "A2",
    category: "tenses_aspect",
    order: 2,
    title: "て-form (〜てください / 〜ています)",
    titleTh: "การผันรูป て สำหรับขอร้องและบอกการกระทำต่อเนื่อง",
    summaryTh: "เชื่อมกริยาหลายตัว ขอร้องอย่างสุภาพ และบอกว่ากำลังทำอะไรอยู่",
    summaryEn: "Connecting actions, polite requests, and ongoing present states.",
    explanationTh:
      "รูป て (te-form) เป็นแกนกลางของไวยากรณ์ญี่ปุ่น ใช้สร้างรูปขอร้อง (〜てください กรุณา...), กำลังกระทำอยู่ (〜ています), และการเรียงลำดับเหตุการณ์",
    explanationEn:
      "The te-form unlocks core Japanese patterns: polite requests (〜てください), ongoing actions (〜ています), and chaining sequential actions.",
    structure: "V-て + ください (กรุณา...)  |  V-て + います (กำลัง...อยู่)",
    usageRulesTh: [
      "กลุ่ม 1: う・つ・る → って | む・ぶ・ぬ → んで | く → いて | ぐ → いで",
      "กลุ่ม 2 (Ichidan): ตัด る แล้วเติม て (食べる → 食べて)",
      "ข้อยกเว้นสำคัญ: 行く → 行って, する → して, 来る → 来て",
    ],
    usageRulesEn: [
      "Group 1 changes by ending; Group 2 drops る and adds て.",
      "Key irregulars: 行く → 行って, する → して, 来る → 来て.",
    ],
    examples: [
      { target: "ゆっくり話してください。", reading: "ยุก-คุ-ริ ฮะ-นะ-ชิ-เตะ คุ-ดะ-ไซ", meaningTh: "กรุณาพูดช้า ๆ ครับ/ค่ะ", meaningEn: "Please speak slowly." },
      { target: "今、日本語を勉強しています。", reading: "อิ-มะ นิ-ฮง-โงะ โอะ เบ็ง-เคียว ชิ-เตะ อิ-มะ-สึ", meaningTh: "ตอนนี้กำลังเรียนภาษาญี่ปุ่นอยู่", meaningEn: "I am studying Japanese now." },
      { target: "朝ごはんを食べて、会社へ行きます。", reading: "อะ-ซะ-โกะ-ฮัง โอะ ทะ-เบะ-เตะ ไค-ชะ เอะ อิ-คิ-มะ-สึ", meaningTh: "กินข้าวเช้าแล้วไปบริษัท", meaningEn: "I eat breakfast and go to work." },
    ],
    commonMistakes: [
      { wrong: "行いてください", right: "行ってください", reasonTh: "行く เป็นข้อยกเว้น ต้องผันเป็น 行って", reasonEn: "行く is irregular and becomes 行って." },
      { wrong: "食べるてください", right: "食べてください", reasonTh: "ต้องตัด る ออกก่อนเติม て", reasonEn: "Drop る before adding て for Ichidan verbs." },
    ],
    exercises: [
      { id: "gr-ja-a2-1", kind: "mcq", promptTh: "รูป て ของ 飲む (ดื่ม) คือข้อใด", promptEn: "What is the te-form of 飲む?", options: ["飲いて", "飲んで", "飲って", "飲て"], correctAnswer: "飲んで", hintTh: "ลงท้ายด้วย む เปลี่ยนเป็น ...", explanationTh: "กลุ่ม む・ぶ・ぬ ผันเป็น んで → 飲んで", explanationEn: "Verbs ending in む become んで." },
      { id: "gr-ja-a2-2", kind: "mcq", promptTh: "ข้อใดแปลว่า 'กรุณารอสักครู่'", promptEn: "Which means 'Please wait a moment'?", options: ["ちょっと待ちます", "ちょっと待ってください", "ちょっと待っています", "ちょっと待ちました"], correctAnswer: "ちょっと待ってください", hintTh: "รูปขอร้องใช้ 〜てください", explanationTh: "待ってください = กรุณารอ", explanationEn: "V-て + ください expresses a polite request." },
      { id: "gr-ja-a2-3", kind: "fill", promptTh: "เติมรูป て ของ 見る (ดู): 映画を___います。", promptEn: "Fill te-form of 見る: 映画を___います。", correctAnswer: "見て", hintTh: "กริยากลุ่ม 2 ตัด る เติม て", explanationTh: "見る → 見て", explanationEn: "見る drops る to become 見て." },
    ],
    xpReward: 30,
  },
  {
    id: "gr-ja-b1-reason-kara-node",
    languageCode: "ja",
    level: "B1",
    category: "clauses_connectors",
    order: 3,
    title: "〜から vs. 〜ので (Giving Reasons)",
    titleTh: "การบอกเหตุผลด้วย 〜から และ 〜ので",
    summaryTh: "แยกความแตกต่างระหว่างเหตุผลส่วนตัวกับเหตุผลสุภาพ/เป็นกลาง",
    summaryEn: "Distinguishing direct subjective reasons (から) from softer objective reasons (ので).",
    explanationTh:
      "ทั้งคู่แปลว่า 'เพราะว่า' แต่ 〜から ใช้อธิบายเหตุผลส่วนตัว คำสั่ง หรือข้อเสนอแนะได้ตรงไปตรงมา ส่วน 〜ので ฟังนุ่มนวล เป็นกลาง และสุภาพกว่า เหมาะกับที่ทำงานและการขอโทษ",
    explanationEn:
      "Both mean 'because'. から is direct and pairs well with commands or strong opinions. ので sounds softer, objective, and more polite in workplaces.",
    structure: "ประโยคธรรมดา + から / ので  |  (คำนาม/คุณศัพท์ な + なので)",
    usageRulesTh: [
      "หลังคำนามและคุณศัพท์ な ต้องเติม な ก่อน ので (เช่น 雨なので)",
      "หลีกเลี่ยงการใช้ ので คู่กับคำสั่งรุนแรง ให้ใช้ から แทน",
    ],
    usageRulesEn: [
      "Insert な between nouns/na-adjectives and ので (e.g., 静かなので).",
      "Use から rather than ので when issuing strong advice or requests.",
    ],
    examples: [
      { target: "時間がありませんから、急ぎましょう。", reading: "จิ-คัง กะ อะ-ริ-มะ-เซ็น คะ-ระ อิ-โซะ-งิ-มะ-โช", meaningTh: "เพราะไม่มีเวลาแล้ว รีบกันเถอะ", meaningEn: "Direct suggestion with から." },
      { target: "電車が遅れたので、遅刻しました。", reading: "เด็น-ชะ กะ โอะ-คุ-เระ-ทะ โนะ-เดะ ชิ-โค-คุ ชิ-มะ-ชิ-ทะ", meaningTh: "เนื่องจากรถไฟล่าช้า จึงมาสายครับ/ค่ะ", meaningEn: "Polite workplace excuse with ので." },
      { target: "ここは静かなので、勉強しやすいです。", reading: "โคะ-โคะ วะ ชิ-ซุ-คะ นะ โนะ-เดะ เบ็ง-เคียว ชิ-ยะ-ซุย เดะ-สึ", meaningTh: "ที่นี่เงียบสงบ จึงอ่านหนังสือได้ง่าย", meaningEn: "Na-adjective + なので." },
    ],
    commonMistakes: [
      { wrong: "雨ので、家にいます。", right: "雨なので、家にいます。", reasonTh: "คำนาม 雨 ต้องเติม な ก่อน ので", reasonEn: "Insert な after nouns before ので." },
      { wrong: "危険なので、入るな！", right: "危険だから、入るな！", reasonTh: "ประโยคคำสั่งเด็ดขาดควรใช้ から ไม่ใช้ ので", reasonEn: "Use から before blunt commands." },
    ],
    exercises: [
      { id: "gr-ja-b1-1", kind: "mcq", promptTh: "เลือกคำเชื่อมที่ถูกต้อง: 今日は休日___、店が混んでいます。", promptEn: "Choose the right form: 今日は休日___、店が混んでいます。", options: ["ので", "なので", "でので", "だので"], correctAnswer: "なので", hintTh: "休日 เป็นคำนาม", explanationTh: "คำนาม + なので เพื่อบอกเหตุผลอย่างนุ่มนวล", explanationEn: "Nouns require なので." },
      { id: "gr-ja-b1-2", kind: "mcq", promptTh: "หากต้องการขอโทษหัวหน้าว่ามาสายควรใช้รูปใด", promptEn: "Which connector sounds most polite when apologizing to a manager?", options: ["から", "ので", "けど", "のに"], correctAnswer: "ので", hintTh: "เน้นความเป็นกลางและสุภาพ", explanationTh: "ので เหมาะแก่การแจ้งเหตุผลในเชิงทางการ", explanationEn: "ので is softer and more polite for excuses." },
      { id: "gr-ja-b1-3", kind: "fill", promptTh: "เติมคำเชื่อมเหตุผล: 暑い___、窓を開けてください。", promptEn: "Fill the reason particle: 暑い___、窓を開けてください。", correctAnswer: "ので", hintTh: "ขอร้องอย่างสุภาพ 'เนื่องจากอากาศร้อน'", explanationTh: "暑い + ので เชื่อมเหตุผลก่อนคำขอร้องสุภาพ", explanationEn: "i-adjectives attach directly to ので." },
    ],
    xpReward: 35,
  },
  {
    id: "gr-ja-b2-keigo",
    languageCode: "ja",
    level: "B2",
    category: "modals_politeness",
    order: 4,
    title: "Sonkeigo vs. Kenjōgo (Keigo Politeness)",
    titleTh: "ภาษายกย่อง (尊敬語) และภาษาถ่อมตัว (謙譲語)",
    summaryTh: "แยกการยกย่องอีกฝ่ายออกจากการถ่อมตนเองในวงธุรกิจญี่ปุ่น",
    summaryEn: "Distinguishing honorific (elevating others) and humble (lowering oneself) business forms.",
    explanationTh:
      "尊敬語 (ซน-เค-โงะ) ใช้ยกย่องการกระทำของลูกค้าหรือหัวหน้า เช่น いらっしゃる (ไป/มา/อยู่), おっしゃる (พูด), 召し上がる (กิน/ดื่ม) ส่วน 謙譲語 (เค็น-โจ-โงะ) ใช้ถ่อมการกระทำของตนเอง เช่น 参る (ไป/มา), 申す (พูด/ชื่อ), いただく (รับ/กิน)",
    explanationEn:
      "Use Sonkeigo to elevate the listener/client's actions, and Kenjōgo to lower your own actions when speaking respectfully in professional settings.",
    structure: "お + V-stem + になる (ยกย่อง)  |  お + V-stem + する / いたす (ถ่อมตัว)",
    usageRulesTh: [
      "ห้ามใช้ 尊敬語 กับตัวเองหรือสมาชิกในบริษัทเมื่อคุยกับลูกค้าภายนอก",
      "คำสำคัญ: 行く → いらっしゃる (ยกย่อง) / 参る (ถ่อมตัว)",
    ],
    usageRulesEn: [
      "Never use honorific Sonkeigo for yourself or your own in-group to outsiders.",
      "Memorize key pairs: 言う → おっしゃる / 申す, 見る → ご覧になる / 拝見する.",
    ],
    examples: [
      { target: "社長はもうお帰りになりました。", reading: "ชะ-โช วะ โม โอะ-คะ-เอะ-ริ นิ นะ-ริ-มะ-ชิ-ทะ", meaningTh: "ท่านประธานกลับไปแล้วครับ/ค่ะ", meaningEn: "Sonkeigo elevating the president." },
      { target: "明日、御社へ参ります。", reading: "อะ-ชิตะ อน-ชะ เอะ ไม-ริ-มะ-สึ", meaningTh: "พรุ่งนี้จะเดินทางไปที่บริษัทของท่านครับ/ค่ะ", meaningEn: "Kenjōgo humbling my own visit." },
      { target: "資料を拝見いたしました。", reading: "ชิ-เรียว โอะ ไฮ-เค็น อิ-ทะ-ชิ-มะ-ชิ-ทะ", meaningTh: "ผม/ดิฉันได้ตรวจสอบเอกสารเรียบร้อยแล้ว", meaningEn: "Humble 'look at' (拝見)." },
    ],
    commonMistakes: [
      { wrong: "私が社長におっしゃいました。", right: "私が社長に申し上げました。", reasonTh: "ผู้พูดคือตัวเรา จึงต้องใช้ภาษาถ่อมตัว 申し上げる", reasonEn: "Never apply honorific おっしゃる to your own action." },
      { wrong: "部長が資料を拝見しました。", right: "部長が資料をご覧になりました。", reasonTh: "ผู้กระทำคือหัวหน้า ต้องใช้ภาษายกย่อง ご覧になる", reasonEn: "Use honorific ご覧になる for a superior." },
    ],
    exercises: [
      { id: "gr-ja-b2-1", kind: "mcq", promptTh: "ต้องการบอกว่า 'พรุ่งนี้ผมจะไป' อย่างถ่อมตัวกับลูกค้า ควรใช้คำใด", promptEn: "Choose the humble verb for 'I will go tomorrow' to a client.", options: ["いらっしゃいます", "参ります", "おっしゃいます", "召し上がります"], correctAnswer: "参ります", hintTh: "รูปถ่อมตัว (謙譲語) ของ 行く", explanationTh: "参る (まい-รุ) เป็นรูปถ่อมตัวของ ไป/มา", explanationEn: "参る is the humble equivalent of 行く/来る." },
      { id: "gr-ja-b2-2", kind: "mcq", promptTh: "先生は何と___か。(คุณครูพูดว่าอย่างไรคะ)", promptEn: "Choose the honorific form of 言う for a teacher.", options: ["申しました", "おっしゃいました", "いたしました", "拝見しました"], correctAnswer: "おっしゃいました", hintTh: "ยกย่องการกระทำของคุณครู", explanationTh: "おっしゃる คือภาษายกย่องของ 言う", explanationEn: "おっしゃる elevates someone else's speech." },
      { id: "gr-ja-b2-3", kind: "fill", promptTh: "เติมคำถ่อมตัวหน้า いたします เพื่อบอกว่า 'ฉันจะส่งอีเมล': お送り___。", promptEn: "Complete the humble ending: お送り___。", correctAnswer: "いたします", hintTh: "รูปถ่อมตัวของ します", explanationTh: "お + V-stem + いたします เป็นรูปถ่อมตัวสูงสุด", explanationEn: "いたします is the humble form of します." },
    ],
    xpReward: 40,
  },
  {
    id: "gr-ja-c1-mono-no",
    languageCode: "ja",
    level: "C1",
    category: "discourse_style",
    order: 5,
    title: "〜ものの・〜にもかかわらず (Concessive Contrast)",
    titleTh: "ความขัดแย้งเชิงทางการ 〜ものの และ 〜にもかかわらず",
    summaryTh: "เชื่อมข้อเท็จจริงที่ยอมรับได้กับผลลัพธ์ที่สวนทางในบทความข่าวและวิชาการ",
    summaryEn: "Expressing formal concession ('although/despite') in essays, journalism, and debates.",
    explanationTh:
      "〜ものの แปลว่า 'แม้ว่า...ก็จริง แต่...' แฝงความรู้สึกไม่สมบูรณ์หรือผิดหวังเล็กน้อย ส่วน 〜にもかかわらず เป็นทางการมาก แปลว่า 'ทั้ง ๆ ที่ / แม้จะ...ก็ตาม' เน้นความขัดแย้งชัดเจน",
    explanationEn:
      "〜ものの concedes a fact while expressing an unexpected limitation. 〜にもかかわらず is highly formal and emphasizes sharp contrast ('in spite of').",
    structure: "รูปธรรมดา + ものの / にもかかわらず  |  N + にもかかわらず",
    usageRulesTh: [
      "ใช้ได้มากในภาษาเขียน รายงาน และบทวิเคราะห์ข่าว",
      "〜ものの มักตามด้วยประโยคแสดงข้อจำกัดหรือไม่เป็นไปตามคาด",
    ],
    usageRulesEn: [
      "Common in news reports, academic papers, and formal presentations.",
      "Follow 〜ものの with a realistic caveat or unexpected obstacle.",
    ],
    examples: [
      { target: "計画は完成したものの、予算が足りない。", reading: "เค-คะ-คุ วะ คัน-เซ ชิ-ทะ โมะ-โนะ-โนะ โยะ-ซัง กะ ทะ-ริ-ไน", meaningTh: "แม้แผนจะเสร็จแล้วก็จริง แต่ก็ยังขาดงบประมาณ", meaningEn: "Concession with limitation via ものの." },
      { target: "悪天候にもかかわらず、イベントは予定通り開催された。", reading: "อะ-คุ-เท็น-โค นิ โมะ คะ-คะ-วะ-ระ-ซุ อิ-เบ็น-โตะ วะ โยะ-เท โด-ริ ไค-ไซ ซะ-เระ-ทะ", meaningTh: "ทั้ง ๆ ที่สภาพอากาศเลวร้าย งานก็ยังจัดตามกำหนด", meaningEn: "Formal 'despite' with にもかかわらず." },
      { target: "春になったものの、まだ肌寒い日が続いている。", reading: "ฮะ-รุ นิ นัต-ทะ โมะ-โนะ-โนะ มะ-ดะ ฮะ-ดะ-ซะ-มุย ฮิ กะ สึ-ซุ-อิ-เตะ อิ-รุ", meaningTh: "แม้จะเข้าฤดูใบไม้ผลิแล้ว แต่วันที่อากาศหนาวเย็นก็ยังต่อเนื่อง", meaningEn: "Natural contrast with seasonal expectation." },
    ],
    commonMistakes: [
      { wrong: "雨のものの、出かけた。", right: "雨にもかかわらず、出かけた。", reasonTh: "คำนามโดยตรงใช้คู่กับ にもかかわらず ไม่ใช่ のものの", reasonEn: "Nouns attach to にもかかわらず, not のものの." },
      { wrong: "〜ものの ใช้กับคำสั่ง", right: "〜ものの ใช้สรุปข้อเท็จจริงขัดแย้ง", reasonTh: "ไม่ควรตาม 〜ものの ด้วยประโยคคำสั่งหรือขอร้อง", reasonEn: "Avoid pairing 〜ものの with commands." },
    ],
    exercises: [
      { id: "gr-ja-c1-1", kind: "mcq", promptTh: "強い反対があった___、法案は可決された。", promptEn: "強い反対があった___、法案は可決された。", options: ["にもかかわらず", "ばかりに", "おかげで", "ために"], correctAnswer: "にもかかわらず", hintTh: "แปลว่า 'ทั้ง ๆ ที่มีการคัดค้านอย่างหนัก'", explanationTh: "にもかかわらず แสดงผลที่สวนทางอย่างเป็นทางการ", explanationEn: "にもかかわらず expresses formal 'despite'." },
      { id: "gr-ja-c1-2", kind: "mcq", promptTh: "ข้อใดให้ความหมาย 'แม้จะซื้อแล้วก็จริง แต่ยังไม่เคยใช้'", promptEn: "Which expresses 'Although I bought it, I haven't used it'?", options: ["買ったものの、まだ使っていない", "買ったおかげで、使っていない", "買うたびに、使っていない", "買ったついでに、使っていない"], correctAnswer: "買ったものの、まだ使っていない", hintTh: "ยอมรับข้อเท็จจริงแรกแต่ผลไม่เป็นตามคาด", explanationTh: "〜ものの เหมาะที่สุดสำหรับความขัดแย้งนี้", explanationEn: "ものの captures 'although indeed, yet...'." },
      { id: "gr-ja-c1-3", kind: "fill", promptTh: "เติมคำเชื่อมหน้าสุดหนึ่งคำ (ไม่ต้องมีスペース): 忙しい___かかわらず出席した。", promptEn: "Fill the missing particle: 忙しい___かかわらず出席した。", correctAnswer: "にも", hintTh: "โครงสร้าง 〜にも + かかわらず", explanationTh: "โครงสร้างสมบูรณ์คือ にもかかわらず", explanationEn: "The full connector is にもかかわらず." },
    ],
    xpReward: 45,
  },
  {
    id: "gr-ja-c2-tarazaru",
    languageCode: "ja",
    level: "C2",
    category: "discourse_style",
    order: 6,
    title: "〜ざるを得ない・〜に至っては (Literary Mastery)",
    titleTh: "สำนวนระดับสูง 〜ざるを得ない และ 〜に至っては",
    summaryTh: "สื่อถึงความจำเป็นที่หลีกเลี่ยงไม่ได้และการเน้นกรณีสุดโต่งระดับ C2",
    summaryEn: "Classical-origin expressions for unavoidable obligation and extreme case highlighting.",
    explanationTh:
      "〜ざるを得ない ใช้เมื่อแม้ไม่อยากทำแต่สถานการณ์บีบบังคับให้ 'จำต้อง...' (รูปโบราณของ ない → ざる) ส่วน 〜に至っては ใช้ยกตัวอย่างกรณีที่รุนแรงที่สุดจากกลุ่ม เพื่อเน้นย้ำความน่าตกใจหรือข้อวิจารณ์",
    explanationEn:
      "〜ざるを得ない (from classical negative ざる) conveys 'have no choice but to'. 〜に至っては singles out an extreme example to heighten critique or emphasis.",
    structure: "V-ない (ตัด ない) + ざるを得ない  (ข้อยกเว้น: する → せざるを得ない)  |  N + に至っては",
    usageRulesTh: [
      "ต้องจำข้อยกเว้น: する → せざるを得ない (ไม่ใช่ しざる)",
      "ใช้ในบทบรรณาธิการ งานวิจัย และการอภิปรายระดับผู้เชี่ยวชาญ",
    ],
    usageRulesEn: [
      "Exception: する conjugates to せざるを得ない.",
      "Reserved for formal essays, editorials, and expert debate.",
    ],
    examples: [
      { target: "証拠が不十分なため、計画を見直さざるを得ない。", reading: "โช-โคะ กะ ฟุ-จู-บุน นะ ทะ-เมะ เค-คะ-คุ โอะ มิ-นะ-โอะ-ซะ-ซะ-รุ โอะ เอะ-ไน", meaningTh: "เนื่องจากหลักฐานไม่เพียงพอ จึงจำต้องทบทวนแผนใหม่", meaningEn: "Unavoidable revision." },
      { target: "赤字が拡大し、工場を閉鎖せざるを得なくなった。", reading: "อะ-คะ-จิ กะ คะ-คุ-ได ชิ โค-โจ โอะ เฮ-ซะ เซะ-ซะ-รุ โอะ เอะ-ไน-คุ นัต-ทะ", meaningTh: "ขาดทุนขยายตัว จึงหลีกเลี่ยงไม่ได้ที่จะปิดโรงงาน", meaningEn: "Irregular せざるを得ない." },
      { target: "一部の支社に至っては、売上が半減した。", reading: "อิ-ชิ-บุ โนะ ชิ-ชะ นิ อิ-ตัต-เตะ วะ อุ-ริ-อะ-เงะ กะ ฮัน-เก็น ชิ-ทะ", meaningTh: "ในกรณีสาขาบางแห่งนั้น ยอดขายถึงขั้นลดลงครึ่งหนึ่งเลยทีเดียว", meaningEn: "Extreme case spotlight via に至っては." },
    ],
    commonMistakes: [
      { wrong: "中止しざるを得ない", right: "中止せざるを得ない", reasonTh: "กริยา する ต้องใช้รูป せざる เท่านั้น", reasonEn: "する becomes せざる, never しざる." },
      { wrong: "食べざるない", right: "食べざるを得ない", reasonTh: "ห้ามตัดคำว่า を得 ออก", reasonEn: "Keep the full ending ざるを得ない." },
    ],
    exercises: [
      { id: "gr-ja-c2-1", kind: "mcq", promptTh: "รูปที่ถูกต้องของ する กับ 〜ざるを得ない คือข้อใด", promptEn: "Choose the correct form of する + ざるを得ない.", options: ["しざるを得ない", "せざるを得ない", "すざるを得ない", "さざるを得ない"], correctAnswer: "せざるを得ない", hintTh: "เป็นข้อยกเว้นจากไวยากรณ์โบราณ", explanationTh: "する → せざるを得ない", explanationEn: "Classical negative stem of する is せ-." },
      { id: "gr-ja-c2-2", kind: "mcq", promptTh: "ความหมายของ 〜に至っては คือข้อใด", promptEn: "What nuance does 〜に至っては convey?", options: ["เปรียบเทียบเท่ากัน", "ยกกรณีสุดโต่งเพื่อเน้นความรุนแรง", "แสดงความหวัง", "บอกลำดับเวลา"], correctAnswer: "ยกกรณีสุดโต่งเพื่อเน้นความรุนแรง", hintTh: "เมื่อลงลึกไปถึงกรณีนั้นแล้ว...", explanationTh: "ใช้ดึงตัวอย่างกรณีหนักสุดขึ้นมากล่าวเน้น", explanationEn: "Spotlights an extreme or alarming example." },
      { id: "gr-ja-c2-3", kind: "fill", promptTh: "เติมรูปเต็มท้ายคำ: 延期___を得ない。", promptEn: "Complete: 延期___を得ない。", correctAnswer: "せざる", hintTh: "กริยา 延期する → 延期___を得ない", explanationTh: "延期する ผันเป็น 延期せざるを得ない", explanationEn: "Use せざる after suru-verbs." },
    ],
    xpReward: 50,
  },
];
