import type { GrammarTopic } from "../types";

export const GRAMMAR_ZH_TOPICS: GrammarTopic[] = [
  {
    id: "gr-zh-a1-shi-de",
    languageCode: "zh",
    level: "A1",
    category: "sentence_basics",
    order: 1,
    title: "是 (shì) & 的 (de) Basics",
    titleTh: "การใช้คำกริยา 是 และคำช่วยแสดงความเป็นเจ้าของ 的",
    summaryTh: "แนะนำตัว ระบุตัวตน และบอกความเป็นเจ้าของในประโยคจีนพื้นฐาน",
    summaryEn: "Essential identity sentences with 是 and possessive/modifier linking with 的.",
    explanationTh:
      "是 (ซื่อ) ใช้เชื่อมประธานกับคำนาม (เป็น/คือ) โดยไม่ใช้กับคำคุณศัพท์โดด ๆ (คำคุณศัพท์ใช้ 很 แทน) ส่วน 的 (เตอ) ใช้เชื่อมความเป็นเจ้าของ (ฉัน+ของ+หนังสือ = 我的书)",
    explanationEn:
      "Use 是 to link nouns (A is B). Do not place 是 before bare adjectives (use 很). Use 的 to show possession or link modifiers to nouns.",
    structure: "A 是 B  |  A 不是 B  |  [เจ้าของ] + 的 + [คำนาม]",
    usageRulesTh: [
      "ปฏิเสธของ 是 คือ 不是 (ปู๋-ซื่อ — เปลี่ยนเสียงเป็นปู๋)",
      "ถ้าความสัมพันธ์ใกล้ชิดมาก เช่น แม่ฉัน สามารถละ 的 ได้ (我妈妈)",
    ],
    usageRulesEn: [
      "Negate 是 with 不是 (tone sandhi: bú shì).",
      "Omit 的 for close family relationships when natural (e.g., 我妈妈).",
    ],
    examples: [
      { target: "我是泰国学生。", reading: "หว่อ ซื่อ ไท่-กั๋ว เสวีย-เซิง", meaningTh: "ฉันเป็นนักเรียนไทย", meaningEn: "Identity with 是." },
      { target: "这不是我的手机。", reading: "เจ้อ ปู๋ ซื่อ หว่อ เตอ โส่ว-จี", meaningTh: "นี่ไม่ใช่มือถือของฉัน", meaningEn: "Negative 不是 + possessive 的." },
      { target: "她很忙。", reading: "ทา เหิ่น หมาง", meaningTh: "เธอยุ่งมาก", meaningEn: "Adjective uses 很, not 是." },
    ],
    commonMistakes: [
      { wrong: "我是很忙。", right: "我很忙。", reasonTh: "ไม่ใช้ 是 นำหน้าคำคุณศัพท์ทั่วไป", reasonEn: "Do not insert 是 before standard adjectives." },
      { wrong: "我书 (เมื่อหมายถึงหนังสือของฉันแบบทั่วไป)", right: "我的书", reasonTh: "ควรใช้ 的 เชื่อมความเป็นเจ้าของของสิ่งของ", reasonEn: "Include 的 for object possession." },
    ],
    exercises: [
      { id: "gr-zh-a1-1", kind: "mcq", promptTh: "ข้อใดแปลว่า 'เธอสวยมาก'", promptEn: "Which translates 'She is very pretty'?", options: ["她是漂亮。", "她很漂亮。", "她的漂亮。", "她有漂亮。"], correctAnswer: "她很漂亮。", hintTh: "คำคุณศัพท์ใช้ 很 ไม่ใช้ 是", explanationTh: "โครงสร้าง S + 很 + Adj", explanationEn: "Link adjectives with 很, not 是." },
      { id: "gr-zh-a1-2", kind: "mcq", promptTh: "นี่คือหนังสือของฉัน: 这是我___书。", promptEn: "Fill the possessive particle: 这是我___书。", options: ["是", "的", "了", "吗"], correctAnswer: "的", hintTh: "คำช่วยแสดงความเป็นเจ้าของ", explanationTh: "ใช้ 的 (เตอ) → 我的书", explanationEn: "的 marks possession." },
      { id: "gr-zh-a1-3", kind: "fill", promptTh: "เติมคำปฏิเสธของ 是 (2 ตัวอักษร): 他___老师。", promptEn: "Negate 是: 他___老师。", correctAnswer: "不是", hintTh: "ปู๋-ซื่อ", explanationTh: "ปฏิเสธของ 是 คือ 不是", explanationEn: "Negate 是 with 不是." },
    ],
    xpReward: 25,
  },
  {
    id: "gr-zh-a2-le-guo",
    languageCode: "zh",
    level: "A2",
    category: "tenses_aspect",
    order: 2,
    title: "Aspect Particles: 了 (le) vs. 过 (guò)",
    titleTh: "คำช่วยบอกกาล 了 และ 过",
    summaryTh: "แยกระหว่าง 'ทำเสร็จแล้ว/เปลี่ยนสถานะ' กับ 'เคยมีประสบการณ์'",
    summaryEn: "Distinguishing completed/changed states (了) from past life experiences (过).",
    explanationTh:
      "ภาษาจีนไม่ผันคำกริยา แต่ใช้คำช่วยแทน: 了 (เลอ) แสดงการกระทำที่เกิดขึ้นเสร็จแล้วหรือสภาพที่เปลี่ยนแปลง ส่วน 过 (กั้ว) ใช้บอกว่า 'เคย' มีประสบการณ์นั้นมาก่อน และปฏิเสธด้วย 没(有)...过",
    explanationEn:
      "Chinese marks aspect with particles rather than verb conjugation. 了 signals completion or a change of state; 过 marks past experience ('have ever done'). Negate both with 没(有).",
    structure: "S + V + 了 + O (เสร็จแล้ว)  |  S + V + 过 + O (เคย...แล้ว)",
    usageRulesTh: [
      "ปฏิเสธของ V + 了 ให้ตัด 了 ทิ้งแล้วใช้ 没(有) + V",
      "ปฏิเสธของ V + 过 ให้เก็บ 过 ไว้ (没去过 ไม่เคยไป)",
    ],
    usageRulesEn: [
      "Drop 了 in negative sentences using 没(有).",
      "Keep 过 in negative experience sentences (e.g., 没去过).",
    ],
    examples: [
      { target: "我买了一杯咖啡。", reading: "หว่อ หม่าย เลอ อี้ เปย คา-เฟย", meaningTh: "ฉันซื้อกาแฟหนึ่งแก้วแล้ว", meaningEn: "Completed action with 了." },
      { target: "我去过北京两次。", reading: "หว่อ ชวี่ กั้ว เป่ย-จิง เหลี่ยง ชื่อ", meaningTh: "ฉันเคยไปปักกิ่งสองครั้ง", meaningEn: "Life experience with 过." },
      { target: "我没吃过这个菜。", reading: "หว่อ เหมย ชือ กั้ว เจ้อ เกอ ไช่", meaningTh: "ฉันไม่เคยกินอาหารจานนี้", meaningEn: "Negating experience keeps 过." },
    ],
    commonMistakes: [
      { wrong: "我没吃了。", right: "我没吃。", reasonTh: "เมื่อใช้ 没 ปฏิเสธอดีตต้องตัด 了 ออก", reasonEn: "Never pair 没 with 了 for simple negation." },
      { wrong: "我去了日本。(เมื่อหมายถึงเคยไป)", right: "我去过日本。", reasonTh: "เน้นประสบการณ์ชีวิตต้องใช้ 过", reasonEn: "Use 过 for 'have been to / experienced'." },
    ],
    exercises: [
      { id: "gr-zh-a2-1", kind: "mcq", promptTh: "ฉันเคยดูหนังเรื่องนี้แล้ว: 我看___这部电影。", promptEn: "Choose the experience particle:", options: ["了", "过", "着", "的"], correctAnswer: "过", hintTh: "หมายถึงประสบการณ์ที่ 'เคย'", explanationTh: "看过 = เคยดู", explanationEn: "过 marks past experience." },
      { id: "gr-zh-a2-2", kind: "mcq", promptTh: "ข้อใดคือรูปปฏิเสธที่ถูกต้องของ 我喝了茶", promptEn: "Correct negation of 我喝了茶:", options: ["我不喝了茶", "我没喝了茶", "我没喝茶", "我没喝过茶"], correctAnswer: "我没喝茶", hintTh: "ใช้ 没 และตัด 了 ออก", explanationTh: "ปฏิเสธการกระทำที่ยังไม่เกิดใช้ 没 + V", explanationEn: "Drop 了 when negating with 没." },
      { id: "gr-zh-a2-3", kind: "fill", promptTh: "เติมคำช่วยแสดงการกระทำเสร็จแล้ว: 她去___超市。", promptEn: "Fill completion particle: 她去___超市。", correctAnswer: "了", hintTh: "เธอไปซูเปอร์มาร์เก็ตแล้ว", explanationTh: "ใช้ 了 หลังกริยา 去", explanationEn: "Place 了 after the verb for completion." },
    ],
    xpReward: 30,
  },
  {
    id: "gr-zh-b1-ba-sentence",
    languageCode: "zh",
    level: "B1",
    category: "sentence_basics",
    order: 3,
    title: "把 (bǎ) Disposal Construction",
    titleTh: "โครงสร้าง 把 เพื่อเน้นการจัดการสิ่งของ",
    summaryTh: "ย้ายกรรมมาหน้ากริยาเมื่อมีการกระทำที่ส่งผลเปลี่ยนสภาพหรือตำแหน่งของสิ่งนั้น",
    summaryEn: "Highlighting how an action handles, moves, or transforms a specific object.",
    explanationTh:
      "ประโยค 把 (ป่า) ใช้เมื่อผู้พูดต้องการเน้นว่า 'นำ [กรรมที่ชัดเจน] มาจัดการให้เกิดผลลัพธ์อย่างหนึ่ง' ท้ายกริยาต้องมีส่วนขยายผลลัพธ์เสมอ เช่น 了, 完, 好, 到, 在...",
    explanationEn:
      "The 把 structure brings a definite object before the verb to highlight its transformation or relocation. The verb cannot stand bare—it needs a result, complement, or 了.",
    structure: "S + 把 + [กรรมที่ชัดเจน] + V + [ผลลัพธ์/ตำแหน่ง/了]",
    usageRulesTh: [
      "ห้ามจบประโยค 把 ด้วยกริยาโดด ๆ (เช่น ✗ 把书放 → ✓ 把书放在桌子上)",
      "คำปฏิเสธ (没/不) และกริยาช่วย (想/要/可以) ต้องวางไว้หน้า 把 เสมอ",
    ],
    usageRulesEn: [
      "Never leave the verb bare after 把; attach a result/location complement.",
      "Place negatives and modal verbs before 把.",
    ],
    examples: [
      { target: "请把门关上。", reading: "ฉิ่ง ป่า เหมิน กวน ซ่าง", meaningTh: "กรุณาปิดประตูด้วยครับ/ค่ะ", meaningEn: "Action closing a specific door." },
      { target: "我把作业做完了。", reading: "หว่อ ป่า จั้ว-เย่ จั้ว หวาน เลอ", meaningTh: "ฉันทำการบ้านเสร็จหมดแล้ว", meaningEn: "Completion complement 完." },
      { target: "别把手机放在这里。", reading: "เปี๋ย ป่า โส่ว-จี ฟ่าง ไจ้ เจ้อ-หลี่", meaningTh: "อย่าวางมือถือไว้ตรงนี้", meaningEn: "Negative 别 before 把." },
    ],
    commonMistakes: [
      { wrong: "请把窗户开。", right: "请把窗户打开。", reasonTh: "ต้องมีผลลัพธ์หรือส่วนเสริมหลังกริยา (打开)", reasonEn: "Bare verb 开 needs complement 打开." },
      { wrong: "我把没书带来。", right: "我没把书带来。", reasonTh: "วาง 没 ไว้หน้า 把 เสมอ", reasonEn: "Negatives must precede 把." },
    ],
    exercises: [
      { id: "gr-zh-b1-1", kind: "mcq", promptTh: "ข้อใดเรียงลำดับประโยค 把 ได้ถูกต้อง", promptEn: "Select the grammatically correct 把 sentence:", options: ["他把不饭吃了。", "他不把饭吃。", "他把饭吃完了。", "他把饭吃。"], correctAnswer: "他把饭吃完了。", hintTh: "ต้องมีส่วนเสริมผลลัพธ์หลังกริยา", explanationTh: "完 บอกผลลัพธ์ว่ากินหมดแล้ว", explanationEn: "完 supplies the required result complement." },
      { id: "gr-zh-b1-2", kind: "mcq", promptTh: "กรุณาวางกระเป๋าไว้บนโต๊ะ: 请把包___桌子上。", promptEn: "Complete the 把 sentence:", options: ["放", "放在", "在放", "放了"], correctAnswer: "放在", hintTh: "วางไว้ที่ตำแหน่ง...", explanationTh: "กริยา 放 + บอกตำแหน่ง 在", explanationEn: "Use 放在 to specify the resting location." },
      { id: "gr-zh-b1-3", kind: "fill", promptTh: "เติมคำเชื่อมโครงสร้างจัดการกรรม: 我___钥匙找到了。", promptEn: "Fill the disposal marker: 我___钥匙找到了。", correctAnswer: "把", hintTh: "หนึ่งตัวอักษรอ่านว่า ป่า", explanationTh: "ใช้ 把 นำหน้า 钥匙", explanationEn: "把 highlights finding the specific key." },
    ],
    xpReward: 35,
  },
  {
    id: "gr-zh-b2-bujin-erqie",
    languageCode: "zh",
    level: "B2",
    category: "clauses_connectors",
    order: 4,
    title: "不仅…而且… / 尽管…还是… (Paired Connectors)",
    titleTh: "คำเชื่อมคู่ระดับกลางสูง (不仅…而且… และ 尽管…还是…)",
    summaryTh: "ยกระดับการเรียบเรียงเหตุผลและข้อโต้แย้งให้ต่อเนื่องเป็นธรรมชาติ",
    summaryEn: "Structuring multi-clause arguments with paired progressive and concessive connectors.",
    explanationTh:
      "不仅…而且… แปลว่า 'ไม่เพียงแต่...เท่านั้น ยัง...อีกด้วย' (ใช้เพิ่มน้ำหนัก) ส่วน 尽管…还是… แปลว่า 'แม้ว่า...ก็ยังคง...' (ใช้ยอมรับข้อเท็จจริงแต่เน้นผลลัพธ์ที่ยังดำเนินต่อ)",
    explanationEn:
      "不仅…而且… builds progressive emphasis ('not only... but also'). 尽管…还是… concedes an obstacle while stating the outcome persists.",
    structure: "不仅 + A，而且 + B  |  尽管 + A，S + 还是 + B",
    usageRulesTh: [
      "หากประธานเหมือนกันทั้ง 2 อนุประโยค ให้วางประธานไว้หน้า 不仅",
      "หากประธานต่างกัน ให้วาง 不仅 ไว้หน้าประธานตัวแรก",
    ],
    usageRulesEn: [
      "Place a shared subject before 不仅; place differing subjects after 不仅.",
      "Pair 尽管 naturally with 还是, 却, or 但是.",
    ],
    examples: [
      { target: "她不仅会说中文，而且写得很好。", reading: "ทา ปู้-จิ่น ฮุ่ย ซัว จง-เหวิน เอ๋อร์-เฉี่ย เสี่ย เตอ เหิ่น ห่าว", meaningTh: "เธอไม่เพียงพูดภาษาจีนได้ แต่ยังเขียนได้ดีมากด้วย", meaningEn: "Shared subject before 不仅." },
      { target: "尽管下雨了，我们还是按时出发了。", reading: "จิ่น-ก่วน เซี่ย-อวี่ เลอ หว่อ-เมิน ไห-ซื่อ อ้าน-สือ ชู-ฟา เลอ", meaningTh: "แม้ว่าฝนจะตก พวกเราก็ยังออกเดินทางตรงเวลา", meaningEn: "Concession with 尽管…还是…." },
      { target: "这个方案不仅省时，而且成本更低。", reading: "เจ้อ เกอ ฟาง-อ้าน ปู้-จิ่น เสิ่ง-สือ เอ๋อร์-เฉี่ย เฉิง-เปิ่น เกิ้ง ตี", meaningTh: "แผนนี้ไม่เพียงประหยัดเวลา แต่ต้นทุนยังต่ำกว่าด้วย", meaningEn: "Business benefit pairing." },
    ],
    commonMistakes: [
      { wrong: "她不仅聪明，而且很懒。", right: "她虽然聪明，但是很懒。", reasonTh: "不仅…而且… ใช้เชื่อมความหมายทิศทางเดียวกันเท่านั้น", reasonEn: "不仅…而且… cannot pair opposing qualities." },
      { wrong: "尽管天气不好，所以没去。", right: "尽管天气不好，他还是去了。", reasonTh: "尽管 ต้องคู่กับความขัดแย้ง ไม่ใช่ 所以", reasonEn: "Never pair 尽管 with 所以 ('therefore')." },
    ],
    exercises: [
      { id: "gr-zh-b2-1", kind: "mcq", promptTh: "不仅ราคาถูก ___ คุณภาพดีมาก: 这个产品不仅便宜，___质量很好。", promptEn: "Select the matching connector:", options: ["但是", "而且", "所以", "因为"], correctAnswer: "而且", hintTh: "คู่ของ 不仅", explanationTh: "不仅…而且… = ไม่เพียง...แต่ยัง...", explanationEn: "不仅 pairs with 而且." },
      { id: "gr-zh-b2-2", kind: "mcq", promptTh: "___很累，他还是完成了报告。", promptEn: "Choose the concessive opener:", options: ["尽管", "因为", "除非", "如果"], correctAnswer: "尽管", hintTh: "แม้ว่าจะเหนื่อยมาก", explanationTh: "尽管…还是… แสดงความขัดแย้ง", explanationEn: "尽管 pairs with 还是." },
      { id: "gr-zh-b2-3", kind: "fill", promptTh: "เติมคำเชื่อมตัวที่สอง: 尽管时间紧张，我们___准时交稿了。", promptEn: "Fill the second connector: 尽管时间紧张，我们___准时交稿了。", correctAnswer: "还是", hintTh: "แปลว่า 'ก็ยังคง'", explanationTh: "还是 จับคู่กับ 尽管", explanationEn: "Use 还是 to reinforce persistence." },
    ],
    xpReward: 40,
  },
  {
    id: "gr-zh-c1-yuqi",
    languageCode: "zh",
    level: "C1",
    category: "discourse_style",
    order: 5,
    title: "与其…不如… / 以免 (Evaluative Formal Style)",
    titleTh: "โครงสร้างเชิงประเมิน 与其…不如… และคำเตือน 以免",
    summaryTh: "เปรียบเทียบทางเลือกอย่างมีเหตุผลและเขียนคำเตือนอย่างมืออาชีพ",
    summaryEn: "Weighing alternatives formally (rather than) and preventing risks (lest/to avoid).",
    explanationTh:
      "与其 A 不如 B แปลว่า 'แทนที่จะทำ A สู้ทำ B ดีกว่า' ใช้เสนอทางออกที่ฉลาดกว่า ส่วน 以免 แปลว่า 'เพื่อป้องกัน/หลีกเลี่ยงมิให้...' ใช้มากในเอกสารนโยบายและข้อตกลงทางธุรกิจ",
    explanationEn:
      "与其…不如… evaluates two choices firmly ('better to B than A'). 以免 warns against an undesirable consequence ('so as to avoid').",
    structure: "与其 + A，不如 + B  |  [มาตรการ]，以免 + [ผลเสีย]",
    usageRulesTh: [
      "หลัง 以免 ต้องเป็นผลเสียหรือสิ่งที่ไม่อยากให้เกิดขึ้นเสมอ",
      "เลือกวางทางเลือกที่ดีกว่าไว้หลัง 不如",
    ],
    usageRulesEn: [
      "Always follow 以免 with the negative outcome you wish to prevent.",
      "Place the preferred choice after 不如.",
    ],
    examples: [
      { target: "与其抱怨困难，不如寻找解决办法。", reading: "ยวี่-ฉี เป้า-เยี่ยน คุ่น-หนาน ปู้-หรู สวิน-จ่าว เจี่ย-เจวี๋ย ป้าน-ฝ่า", meaningTh: "แทนที่จะบ่นเรื่องอุปสรรค สู้หาทางแก้ไขดีกว่า", meaningEn: "Constructive preference framing." },
      { target: "请提前备份数据，以免造成损失。", reading: "ฉิ่ง ถี-เฉียน เป้ย-เฟิ่น ซู่-จวี้ อี่-เมี่ยน เจ้า-เฉิง สุ่น-ซือ", meaningTh: "กรุณาสำรองข้อมูลล่วงหน้า เพื่อหลีกเลี่ยงความเสียหาย", meaningEn: "Formal warning using 以免." },
      { target: "与其盲目扩张，不如先巩固现有市场。", reading: "ยวี่-ฉี หมาง-มู่ คั่ว-จาง ปู้-หรู เซียน ก่ง-กู้ เซี่ยน-โหย่ว ซื่อ-ฉ่าง", meaningTh: "แทนที่จะขยายกิจการแบบไร้ทิศทาง สู้เสริมฐานตลาดเดิมให้มั่นคงก่อนดีกว่า", meaningEn: "Executive strategic recommendation." },
    ],
    commonMistakes: [
      { wrong: "请早点出门，以免准时到达。", right: "请早点出门，以免迟到。", reasonTh: "หลัง 以免 ต้องตามด้วยสิ่งที่ไม่พึงประสงค์ (สาย)", reasonEn: "以免 precedes an undesirable event, not a goal." },
      { wrong: "与其学习，不如玩。(ถ้าผู้พูดอยากเชียร์ให้เรียน)", right: "与其玩，不如学习。", reasonTh: "ทางเลือกที่แนะนำต้องอยู่หลัง 不如", reasonEn: "Place the recommended option after 不如." },
    ],
    exercises: [
      { id: "gr-zh-c1-1", kind: "mcq", promptTh: "与其等待机会，___主动创造机会。", promptEn: "Select the paired word after 与其:", options: ["不如", "而且", "于是", "以免"], correctAnswer: "不如", hintTh: "คู่ของ 与其", explanationTh: "与其…不如… แปลว่า 'แทนที่จะ...สู้...ดีกว่า'", explanationEn: "与其 always pairs with 不如." },
      { id: "gr-zh-c1-2", kind: "mcq", promptTh: "请仔细核对合同，___出现误解。", promptEn: "Choose the formal prevention connector:", options: ["以便", "以免", "从而", "尽管"], correctAnswer: "以免", hintTh: "เพื่อหลีกเลี่ยงความเข้าใจผิด", explanationTh: "以免 ใช้เตือนป้องกันผลเสีย", explanationEn: "以免 means 'lest / to avoid'." },
      { id: "gr-zh-c1-3", kind: "fill", promptTh: "เติมคำเชื่อมป้องกันความเสียหาย: 请保存文件，___丢失。", promptEn: "Fill the warning connector: 请保存文件，___丢失。", correctAnswer: "以免", hintTh: "อ่านว่า อี่-เมี่ยน", explanationTh: "以免 + 丢失 (เพื่อป้องกันข้อมูลหาย)", explanationEn: "Use 以免 before 'lost'." },
    ],
    xpReward: 45,
  },
  {
    id: "gr-zh-c2-wenyan",
    languageCode: "zh",
    level: "C2",
    category: "discourse_style",
    order: 6,
    title: "无不・毋庸置疑・莫过于 (Classical Register)",
    titleTh: "สำนวนภาษาเขียนระดับสูง 无不 และ 毋庸置疑",
    summaryTh: "ควบคุมน้ำเสียงทางวิชาการและการทูตด้วยรูปปฏิเสธซ้อนและสำนวนกึ่งโบราณ",
    summaryEn: "Achieving authoritative Chinese rhetoric with double negation and classical idioms.",
    explanationTh:
      "无不 (อู๋-ปู้ = ไม่มีใคร/อันใดที่ไม่ = ทั้งหมดล้วน...) ใช้ปฏิเสธซ้อนเพื่อเน้นความเป็นเอกฉันท์ ส่วน 毋庸置疑 (อู๋-ยง-จื้อ-อี๋ = ไม่จำเป็นต้องสงสัย) และ 莫过于 (มั่ว-กั้ว-ยวี่ = ไม่มีอะไรยิ่งไปกว่า) ยกระดับงานเขียนระดับ C2",
    explanationEn:
      "Double negation 无不 creates emphatic universality ('every single one'). 毋庸置疑 asserts undeniable validity, and 莫过于 identifies the superlative peak.",
    structure: "S + 无不 + V  |  毋庸置疑，…  |  最…的，莫过于…",
    usageRulesTh: [
      "ใช้ในบทปาฐกถา บทความวิชาการ หรือรายงานเชิงยุทธศาสตร์",
      "ระวังไม่ใช้ซ้อนคำว่า 都 หรือ 全 ซ้ำจนเยิ่นเย้อเกินความจำเป็น",
    ],
    usageRulesEn: [
      "Reserved for formal essays, speeches, and executive briefings.",
      "Do not overuse in casual everyday chatting.",
    ],
    examples: [
      { target: "在场观众无不为之动容。", reading: "ไจ้-ฉ่าง กวน-จ้ง อู๋-ปู้ เว่ย จือ ต้ง-หรง", meaningTh: "ผู้ชมในงานทุกคนล้วนซาบซึ้งใจอย่างยิ่ง", meaningEn: "Double negation for unanimous reaction." },
      { target: "毋庸置疑，教育是长期发展的基石。", reading: "อู๋-ยง-จื้อ-อี๋ เจี้ยว-ยวี่ ซื่อ ฉาง-ชี ฟา-จ่าน เตอ จี-สือ", meaningTh: "ไม่ต้องสงสัยเลยว่าการศึกษาคือรากฐานของการพัฒนาระยะยาว", meaningEn: "Authoritative opening claim." },
      { target: "人生最宝贵的财富，莫过于健康。", reading: "เหริน-เซิง จุ้ย เป่า-กุ้ย เตอ ไฉ-ฟู่ มั่ว-กั้ว-ยวี่ เจี้ยน-คัง", meaningTh: "ทรัพย์สมบัติอันล้ำค่าที่สุดในชีวิต ไม่มีสิ่งใดยิ่งไปกว่าสุขภาพ", meaningEn: "Superlative rhetorical framing." },
    ],
    commonMistakes: [
      { wrong: "观众无不很开心了。", right: "观众无不感到欣喜。", reasonTh: "ควรรักษาโทนภาษาทางการให้สอดคล้องตลอดประโยค", reasonEn: "Maintain formal register across the clause." },
      { wrong: "莫过于最……", right: "最……的，莫过于……", reasonTh: "莫过于 ต้องวางหลังหัวข้อที่เปรียบเทียบขั้นสุด", reasonEn: "Place 莫过于 before the supreme noun." },
    ],
    exercises: [
      { id: "gr-zh-c2-1", kind: "mcq", promptTh: "ความหมายของ 无不 คือข้อใด", promptEn: "What does 无不 emphasize?", options: ["ไม่มีใครเลย", "ทั้งหมดล้วน...", "บางส่วนเท่านั้น", "เป็นไปไม่ได้"], correctAnswer: "ทั้งหมดล้วน...", hintTh: "ปฏิเสธซ้อน = ยืนยันหนักแน่น", explanationTh: "无不 = ไม่มีใครที่ไม่ → ทุกคนล้วน", explanationEn: "Double negation means 'without exception / all'." },
      { id: "gr-zh-c2-2", kind: "mcq", promptTh: "选择最符合书面语的开头：___，数字化转型势在必行。", promptEn: "Choose the authoritative formal opener:", options: ["大概", "毋庸置疑", "好像", "也许"], correctAnswer: "毋庸置疑", hintTh: "แปลว่า 'อย่างไม่ต้องสงสัยเลย'", explanationTh: "毋庸置疑 ใช้ยืนยันข้อเท็จจริงหนักแน่น", explanationEn: "毋庸置疑 means 'beyond a shadow of a doubt'." },
      { id: "gr-zh-c2-3", kind: "fill", promptTh: "เติมคำลงท้ายเปรียบเทียบสูงสุด: 最难得的，莫___真诚。", promptEn: "Complete: 最难得的，莫___真诚。", correctAnswer: "过于", hintTh: "สำนวน 莫过于", explanationTh: "莫过于 = ไม่มีสิ่งใดเหนือกว่า", explanationEn: "Complete the classical idiom 莫过于." },
    ],
    xpReward: 50,
  },
];
