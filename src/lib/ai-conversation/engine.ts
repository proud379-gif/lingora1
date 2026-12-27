export interface AiScenario {
  id: "airport" | "restaurant" | "school" | "interview" | "hotel" | "clinic";
  emoji: string;
  titleTh: string;
  titleEn: string;
  descTh: string;
  roleTitleTh: string;
  keywords: Record<string, string[]>;
  openers: Record<string, { line: string; reading: string; meaningTh: string }>;
  followUps: Record<string, Array<{ line: string; reading: string; meaningTh: string }>>;
  recommendedVocab: Record<string, Array<{ term: string; reading: string; meaningTh: string }>>;
}

export interface ConversationTurnAnalysis {
  naturalnessScore: number;
  grammarStatus: "excellent" | "good" | "needs_polish";
  mistakes: Array<{ issueTh: string; suggestion: string }>;
  improvedVersion: string;
  improvedReading?: string;
  coachingTipTh: string;
  recommendedExpressions: Array<{ phrase: string; reading?: string; meaningTh: string }>;
  replyTarget: string;
  replyReading?: string;
  replyMeaningTh: string;
  engineSource: "gemini" | "openai" | "lingora_tutor";
}

export const AI_SCENARIOS: AiScenario[] = [
  {
    id: "airport",
    emoji: "✈️",
    titleTh: "สนามบินและการตรวจคนเข้าเมือง",
    titleEn: "Airport Check-in & Immigration",
    descTh: "ฝึกแจ้งเที่ยวบิน โหลดกระเป๋า ถามทางไปเกต และตอบคำถาม ตม.",
    roleTitleTh: "เจ้าหน้าที่สายการบิน & ตม.",
    keywords: {
      en: ["passport", "boarding", "gate", "luggage", "bag", "flight", "ticket", "seat", "window", "stay"],
      ja: ["パスポート", "搭乗", "ゲート", "荷物", "チケット", "便", "窓", "旅行"],
      ko: ["여권", "탑승권", "게이트", "수하물", "가방", "티켓", "여행"],
      zh: ["护照", "登机牌", "登机口", "行李", "机票", "座位", "旅游"],
      fr: ["passeport", "embarquement", "porte", "bagage", "billet", "siège", "vol"],
      es: ["pasaporte", "embarque", "puerta", "equipaje", "boleto", "asiento", "vuelo"],
      de: ["Reisepass", "Bordkarte", "Gate", "Gepäck", "Ticket", "Flug", "Sitz"],
      th: ["พาสปอร์ต", "กระเป๋า", "ตั๋ว", "เที่ยวบิน", "ประตูทางออก", "ที่นั่ง"],
    },
    openers: {
      en: {
        line: "Good morning! Welcome to SkyGate Airlines. May I see your passport and booking reference, please?",
        reading: "กู๊ด มอร์นิง! เวลคัม ทู สกายเกต แอร์ไลน์ส เมย์ ไอ ซี ยัวร์ พาสปอร์ต แอนด์ บุ๊กกิ้ง เรฟเฟอเรนซ์ พลีส?",
        meaningTh: "สวัสดีตอนเช้าครับ/ค่ะ ยินดีต้อนรับสู่สายการบิน SkyGate ขอดูพาสปอร์ตและหมายเลขการจองหน่อยได้ไหมครับ/คะ?",
      },
      ja: {
        line: "おはようございます。パスポートと航空券を拝見できますか？",
        reading: "โอฮาโย โกะไซมัส พาสุโปโตะ โตะ โคคูเค็ง โอะ ไฮเค็ง เดะกิมัสกะ?",
        meaningTh: "สวัสดีตอนเช้าครับ/ค่ะ ขอดูพาสปอร์ตและตั๋วเครื่องบินหน่อยได้ไหมครับ/คะ?",
      },
      ko: {
        line: "안녕하세요! 여권과 예약 확인서를 보여주시겠어요?",
        reading: "อันนยองฮาเซโย! ยอกวอนกวา เยยัก ฮวากินซอรึล โพยอจูชีเกซอโย?",
        meaningTh: "สวัสดีครับ/ค่ะ กรุณาแสดงพาสปอร์ตและเอกสารการจองหน่อยครับ/ค่ะ",
      },
      zh: {
        line: "您好！欢迎乘坐本次航班，请出示您的护照和机票预订信息。",
        reading: "หนินห่าว! ฮวนอิ๋ง เฉิงจั้ว เปิ่นซื่อ หางปาน ฉิ่งชูซื่อ หนินเตอะ ฮู่เจ้า เหอ จีเพี่ยว",
        meaningTh: "สวัสดีครับ/ค่ะ ยินดีต้อนรับสู่เที่ยวบินนี้ กรุณาแสดงพาสปอร์ตและข้อมูลการจองครับ/ค่ะ",
      },
      fr: {
        line: "Bonjour ! Bienvenue au comptoir d'enregistrement. Puis-je voir votre passeport, s'il vous plaît ?",
        reading: "บงชูร์! เบียงเวอนู โอ กงตัวร์ ดังเรอจิสเตรอมอง ปุย-เฌอ วัวร์ โวเทรอ ปาสปอร์ ซิล วู แปล?",
        meaningTh: "สวัสดีครับ/ค่ะ ยินดีต้อนรับที่เคาน์เตอร์เช็กอิน ขอดูพาสปอร์ตหน่อยได้ไหมครับ/คะ?",
      },
      es: {
        line: "¡Buenos días! Bienvenido al mostrador. ¿Me permite ver su pasaporte y su boleto, por favor?",
        reading: "บูเอนอส ดิอัส! เบียนเบนิโด อัล มอสตราโดร์ เม เปร์มิเต เบร์ ซู ปาซาปอร์เต อี ซู โบเลโต ปอร์ ฟาบอร์?",
        meaningTh: "สวัสดีตอนเช้าครับ/ค่ะ ขอดูพาสปอร์ตและตั๋วโดยสารของคุณหน่อยครับ/คะ?",
      },
      de: {
        line: "Guten Morgen! Willkommen am Check-in. Darf ich bitte Ihren Reisepass sehen?",
        reading: "กูเทิน มอร์เกิน! วิลคอมเมิน อัม เช็กอิน ดาร์ฟ อิค บิทเทอ อีเริน ไรเซอพาส เซเอิน?",
        meaningTh: "สวัสดีตอนเช้าครับ/ค่ะ ยินดีต้อนรับที่เคาน์เตอร์เช็กอิน ขอดูพาสปอร์ตหน่อยได้ไหมครับ/คะ?",
      },
      th: {
        line: "สวัสดีครับ ยินดีต้อนรับสู่เคาน์เตอร์เช็กอิน ขอดูพาสปอร์ตและข้อมูลเที่ยวบินของคุณหน่อยครับ",
        reading: "sa-wat-dee khrap yin-dee ton-rap...",
        meaningTh: "เจ้าหน้าที่ทักทายและขอตรวจสอบเอกสารก่อนโหลดกระเป๋า",
      },
    },
    followUps: {
      en: [
        {
          line: "Thank you! Would you prefer a window seat or an aisle seat, and how many bags are you checking in today?",
          reading: "แธงกิ้ว! วูด ยู พรีเฟอร์ อะ วินโดว์ ซีท ออร์ แอน ไอล์ ซีท แอนด์ ฮาว เมนี แบ็กส์ อาร์ ยู เช็กกิ้ง อิน ทูเดย์?",
          meaningTh: "ขอบคุณครับ! ต้องการที่นั่งริมหน้าต่างหรือริมทางเดิน และวันนี้มีกระเป๋าโหลดกี่ใบครับ?",
        },
        {
          line: "Your boarding pass is ready. Your flight boards at Gate B12 in 35 minutes. Have a pleasant journey!",
          reading: "ยัวร์ บอร์ดดิ้ง พาส อิส เรดี้ ยัวร์ ไฟลท์ บอร์ดส์ แอท เกต บี ทเวลฟ์ อิน เทอร์ตีไฟฟ์ มินิตส์",
          meaningTh: "บอร์ดดิ้งพาสพร้อมแล้วครับ ขึ้นเครื่องที่ประตู B12 ในอีก 35 นาที เดินทางโดยสวัสดิภาพครับ!",
        },
      ],
      ja: [
        {
          line: "ありがとうございます。窓側と通路側、どちらのお席がよろしいですか？お預けのお荷物はございますか？",
          reading: "อาริกาโตะ โกะไซมัส มาโดกาวะ โตะ สึโรวกาวะ โดจิระ โนะ โอะเซะกิ กะ โยโรชี เดสกะ?",
          meaningTh: "ขอบคุณครับ/ค่ะ ต้องการที่นั่งริมหน้าต่างหรือริมทางเดิน และมีกระเป๋าโหลดไหมครับ/คะ?",
        },
      ],
      ko: [
        {
          line: "감사합니다. 창가 좌석과 복도 좌석 중 어느 쪽을 원하시나요? 부치실 수하물이 있나요?",
          reading: "คัมซาฮัมนีดา ชังกา ชวาซอกกวา พกโด ชวาซอก ชุง ออนือ จกึล วอนฮาชีนาโย?",
          meaningTh: "ขอบคุณครับ/ค่ะ ต้องการที่นั่งริมหน้าต่างหรือทางเดิน และมีกระเป๋าที่จะโหลดไหมครับ/คะ?",
        },
      ],
      zh: [
        {
          line: "谢谢！您想坐靠窗还是靠走廊的座位？今天有几件托运行李？",
          reading: "เซี่ยเซี่ย! หนินเสี่ยงจั้ว เข้าชวง ไหซื่อ เข้าโจ่วหลาง เตอะ จั้วเว่ย?",
          meaningTh: "ขอบคุณครับ/ค่ะ ต้องการนั่งริมหน้าต่างหรือริมทางเดิน และวันนี้มีสัมภาระโหลดกี่ชิ้นครับ/คะ?",
        },
      ],
    },
    recommendedVocab: {
      en: [
        { term: "window seat", reading: "วินโดว์ ซีท", meaningTh: "ที่นั่งริมหน้าต่าง" },
        { term: "boarding pass", reading: "บอร์ดดิ้ง พาส", meaningTh: "บัตรขึ้นเครื่อง" },
        { term: "check-in luggage", reading: "เช็กอิน ลักเกจ", meaningTh: "กระเป๋าโหลดใต้เครื่อง" },
      ],
      ja: [
        { term: "窓側の席", reading: "มาโดกาวะ โนะ เซะกิ", meaningTh: "ที่นั่งริมหน้าต่าง" },
        { term: "搭乗券", reading: "โทโจเค็ง", meaningTh: "บัตรขึ้นเครื่อง" },
        { term: "手荷物", reading: "เทะนิโมทสึ", meaningTh: "สัมภาระ" },
      ],
      ko: [
        { term: "창가 자리", reading: "ชังกา ชารี", meaningTh: "ที่นั่งริมหน้าต่าง" },
        { term: "탑승권", reading: "ทับซึงกวอน", meaningTh: "บัตรขึ้นเครื่อง" },
        { term: "위탁 수하물", reading: "วีทัก ซูฮามุล", meaningTh: "กระเป๋าโหลด" },
      ],
      zh: [
        { term: "靠窗座位", reading: "เข้าชวง จั้วเว่ย", meaningTh: "ที่นั่งริมหน้าต่าง" },
        { term: "登机牌", reading: "เติงจีผาย", meaningTh: "บัตรขึ้นเครื่อง" },
        { term: "托运行李", reading: "ทัวอวิ่น สิงหลี่", meaningTh: "กระเป๋าโหลดใต้เครื่อง" },
      ],
    },
  },
  {
    id: "restaurant",
    emoji: "🍽️",
    titleTh: "ร้านอาหารและสั่งเมนูพิเศษ",
    titleEn: "Restaurant & Special Orders",
    descTh: "ฝึกจองโต๊ะ สั่งอาหาร แจ้งแพ้อาหาร และขอเช็กบิลอย่างสุภาพ",
    roleTitleTh: "พนักงานต้อนรับในร้านอาหาร",
    keywords: {
      en: ["table", "menu", "order", "water", "recommend", "allergy", "spicy", "bill", "check", "please"],
      ja: ["メニュー", "注文", "おすすめ", "水", "辛い", "会計", "お願いします", "予約"],
      ko: ["메뉴", "주문", "추천", "물", "매운", "계산", "주세요", "예약"],
      zh: ["菜单", "点菜", "推荐", "水", "辣", "买单", "结账", "过敏"],
      fr: ["table", "menu", "commander", "eau", "addition", "recommander", "allergie"],
      es: ["mesa", "menú", "pedir", "agua", "cuenta", "recomendar", "picante"],
      de: ["Tisch", "Speisekarte", "bestellen", "Wasser", "Rechnung", "empfehlen"],
      th: ["โต๊ะ", "เมนู", "สั่ง", "แนะนำ", "แพ้", "เผ็ด", "เช็กบิล"],
    },
    openers: {
      en: {
        line: "Good evening! Welcome to Bistro Lumière. Do you have a reservation, or is this a table for one or two?",
        reading: "กู๊ด อีฟนิ่ง! เวลคัม ทู บิสโตร ลูมิแอร์ ดู ยู แฮฟ อะ เรสเซอร์เวชั่น?",
        meaningTh: "สวัสดีตอนเย็นครับ/ค่ะ ยินดีต้อนรับสู่ร้าน Bistro Lumière จองโต๊ะไว้ไหม หรือรับโต๊ะสำหรับกี่ท่านดีครับ/คะ?",
      },
      ja: {
        line: "いらっしゃいませ！何名様でしょうか？ご予約はございますか？",
        reading: "อิรัชชัยมาเสะ! นัมเมซามะ เดโชกะ? โกะโยะยาคุ วะ โกะไซมัสกะ?",
        meaningTh: "ยินดีต้อนรับครับ/ค่ะ มากี่ท่านครับ และได้จองไว้ล่วงหน้าไหมครับ/คะ?",
      },
      ko: {
        line: "어서 오세요! 몇 분이신가요? 예약하셨나요?",
        reading: "ออซอ โอเซโย! มยอต ปูนีชินกาโย? เยยักฮาซยอนนาโย?",
        meaningTh: "ยินดีต้อนรับครับ/ค่ะ มากี่ท่านครับ และได้จองไว้ไหมครับ?",
      },
      zh: {
        line: "晚上好！欢迎光临，请问几位？有提前预订吗？",
        reading: "หว่านซ่างห่าว! ฮวนอิ๋ง กวงหลิน ฉิ่งเวิ่น จี่เว่ย? โหย่ว ถีเฉียน ยวี่ติ้ง มะ?",
        meaningTh: "สวัสดีตอนเย็นครับ/ค่ะ มากี่ท่านครับ และได้จองโต๊ะล่วงหน้าไว้ไหมครับ?",
      },
    },
    followUps: {
      en: [
        {
          line: "Great choice! Today's chef special is grilled salmon with herb butter. Any food allergies or spice preferences I should note?",
          reading: "เกรท ช้อยส์! ทูเดย์ส เชฟ สเปเชียล อิส กริลด์ แซลมอน วิท เฮิร์บ บัตเตอร์",
          meaningTh: "เยี่ยมเลยครับ! เมนูแนะนำวันนี้คือแซลมอนย่างซอสสมุนไพร มีอาหารที่แพ้หรือระดับความเผ็ดที่ต้องการแจ้งไหมครับ?",
        },
      ],
    },
    recommendedVocab: {
      en: [
        { term: "Could we have the bill?", reading: "คูด วี แฮฟ เดอะ บิล?", meaningTh: "รบกวนขอเช็กบิลหน่อยครับ/ค่ะ" },
        { term: "I'm allergic to...", reading: "แอม อะเลอร์จิก ทู...", meaningTh: "ฉันแพ้อาหารชนิด..." },
        { term: "What do you recommend?", reading: "วอท ดู ยู เรคคอมเมนด์?", meaningTh: "คุณมีเมนูไหนแนะนำบ้าง?" },
      ],
    },
  },
  {
    id: "school",
    emoji: "🏫",
    titleTh: "โรงเรียน มหาวิทยาลัย และการนำเสนอ",
    titleEn: "School, University & Class Discussion",
    descTh: "ฝึกสนทนากับอาจารย์ สอบถามการบ้าน และแลกเปลี่ยนความคิดเห็นในห้องเรียน",
    roleTitleTh: "อาจารย์ที่ปรึกษา / เพื่อนร่วมชั้น",
    keywords: {
      en: ["project", "class", "assignment", "homework", "deadline", "question", "group", "study", "presentation"],
      ja: ["授業", "課題", "質問", "発表", "グループ", "レポート", "先生", "勉強"],
      ko: ["수업", "과제", "질문", "발표", "교수님", "공부", "시험"],
      zh: ["作业", "课程", "问题", "演讲", "老师", "小组", "学习"],
    },
    openers: {
      en: {
        line: "Hi! Before next week's class presentation, what topic did your group decide to focus on?",
        reading: "ไฮ! บีฟอร์ เน็กซ์ วีคส์ คลาส พรีเซนเทชั่น วอท ท็อปปิก ดิด ยัวร์ กรุ๊ป ดีไซด์ ทู โฟกัส ออน?",
        meaningTh: "สวัสดี! ก่อนนำเสนอหน้าชั้นสัปดาห์หน้า กลุ่มของเธอเลือกทำหัวข้ออะไรกันไว้บ้าง?",
      },
      ja: {
        line: "こんにちは！来週の発表について、準備は進んでいますか？質問があれば聞いてくださいね。",
        reading: "คนนิจิวะ! ไรชู โนะ ฮัปเปียว นิ ซุยเตะ จุนบิ วะ ซุซุนเดะ อิมัสกะ?",
        meaningTh: "สวัสดี! เรื่องนำเสนอสัปดาห์หน้าเตรียมตัวไปถึงไหนแล้ว ถ้ามีคำถามถามได้เลยนะ",
      },
    },
    followUps: {
      en: [
        {
          line: "That sounds like a well-structured topic! Would you like to practice your opening summary or review key vocabulary first?",
          reading: "แดท ซาวด์ส ไลค์ อะ เวล-สตรักเจอร์ด ท็อปปิก!",
          meaningTh: "หัวข้อฟังดูน่าสนใจและเป็นระบบมาก! อยากลองซ้อมพูดเกริ่นนำ หรือทบทวนคำศัพท์สำคัญก่อนดี?",
        },
      ],
    },
    recommendedVocab: {
      en: [
        { term: "Could you clarify...", reading: "คูด ยู แคลริไฟ...", meaningTh: "รบกวนช่วยอธิบายเพิ่มเติม..." },
        { term: "Our key takeaway is...", reading: "เอาเออร์ คีย์ เทคอะเวย์ อิส...", meaningTh: "ประเด็นสำคัญของพวกเราคือ..." },
      ],
    },
  },
  {
    id: "interview",
    emoji: "💼",
    titleTh: "การสัมภาษณ์งานมืออาชีพ",
    titleEn: "Job Interview & Career Pitch",
    descTh: "ฝึกแนะนำตัว จุดแข็ง ประสบการณ์ทำงาน และตอบคำถามสัมภาษณ์อย่างมั่นใจ",
    roleTitleTh: "หัวหน้าฝ่ายบุคคล (Hiring Manager)",
    keywords: {
      en: ["experience", "team", "strength", "skill", "project", "role", "learn", "goal", "company", "work"],
      ja: ["経験", "強み", "チーム", "スキル", "目標", "仕事", "御社"],
      ko: ["경험", "강점", "팀", "직무", "목표", "회사", "지원"],
      zh: ["经验", "优势", "团队", "技能", "目标", "职位", "公司"],
    },
    openers: {
      en: {
        line: "Thank you for joining today's interview. To begin, could you briefly introduce yourself and tell me why this role excites you?",
        reading: "แธงกิ้ว ฟอร์ จอยนิ่ง ทูเดย์ส อินเทอร์วิว คูด ยู บรีฟลี อินโทรดิวส์ ยัวร์เซลฟ์?",
        meaningTh: "ขอบคุณที่มาร่วมสัมภาษณ์วันนี้ครับ เริ่มต้นช่วยแนะนำตัวสั้น ๆ และเล่าเหตุผลที่สนใจตำแหน่งนี้หน่อยครับ",
      },
      ja: {
        line: "本日は面接にお越しいただきありがとうございます。まず簡単に自己紹介と志望動機をお願いします。",
        reading: "ฮนจิตสึ วะ เม็นเซตสึ นิ โอะโคชิ อิตาดากิ อาริกาโตะ โกะไซมัส",
        meaningTh: "ขอบคุณที่มาสัมภาษณ์ในวันนี้ครับ เริ่มจากช่วยแนะนำตัวสั้น ๆ และเหตุผลที่สมัครตำแหน่งนี้ครับ",
      },
    },
    followUps: {
      en: [
        {
          line: "I appreciate that concrete example. How do you usually collaborate when your team faces a tight deadline?",
          reading: "ไอ แอพพรีชีเอท แดท คอนกรีต เอ็กแซมเพิล ฮาว ดู ยู ยูชวลลี คอลแลบอเรท?",
          meaningTh: "ชอบตัวอย่างที่ชัดเจนมากครับ ปกติคุณทำงานร่วมกับทีมอย่างไรเมื่อเจอเดดไลน์เร่งด่วน?",
        },
      ],
    },
    recommendedVocab: {
      en: [
        { term: "I specialize in...", reading: "ไอ สเปเชียลไลซ์ อิน...", meaningTh: "ฉันมีความเชี่ยวชาญด้าน..." },
        { term: "A key achievement was...", reading: "อะ คีย์ อะชีฟเมนต์ วอส...", meaningTh: "ผลงานสำคัญที่ทำได้คือ..." },
      ],
    },
  },
  {
    id: "hotel",
    emoji: "🏨",
    titleTh: "โรงแรมและการขอความช่วยเหลือ",
    titleEn: "Hotel Check-in & Concierge",
    descTh: "ฝึกเช็กอิน ขอ Wi-Fi เปลี่ยนห้อง และสอบถามเวลาอาหารเช้า",
    roleTitleTh: "พนักงานต้อนรับโรงแรม",
    keywords: {
      en: ["room", "check-in", "reservation", "key", "wifi", "breakfast", "night", "towel", "checkout"],
    },
    openers: {
      en: {
        line: "Welcome to Grand Horizon Hotel! Are you checking in today, and may I confirm the name on your booking?",
        reading: "เวลคัม ทู แกรนด์ ฮอไรซัน โฮเทล! อาร์ ยู เช็กกิ้ง อิน ทูเดย์?",
        meaningTh: "ยินดีต้อนรับสู่โรงแรม Grand Horizon ครับ วันนี้มาเช็กอินใช่ไหมครับ ขอทราบชื่อผู้จองหน่อยครับ?",
      },
    },
    followUps: {
      en: [
        {
          line: "Everything is confirmed. Breakfast is served from 6:30 to 10:00 AM on the 2nd floor. Anything else I can help you with?",
          reading: "เอฟวรีธิง อิส คอนเฟิร์มด์ เบรกฟาสต์ อิส เสิร์ฟด์ ฟรอม ซิกซ์ เทอร์ตี ทู เท็น เอเอ็ม",
          meaningTh: "ยืนยันเรียบร้อยแล้วครับ อาหารเช้าเสิร์ฟ 6:30–10:00 น. ที่ชั้น 2 มีอะไรให้ช่วยเพิ่มเติมไหมครับ?",
        },
      ],
    },
    recommendedVocab: {
      en: [
        { term: "late check-out", reading: "เลท เช็กเอาท์", meaningTh: "ขอเช็กเอาท์ช้ากว่าปกติ" },
        { term: "room key card", reading: "รูม คีย์ การ์ด", meaningTh: "คีย์การ์ดเข้าห้อง" },
      ],
    },
  },
  {
    id: "clinic",
    emoji: "🩺",
    titleTh: "คลินิกและการอธิบายอาการ",
    titleEn: "Clinic & Describing Symptoms",
    descTh: "ฝึกอธิบายอาการไม่สบาย แพ้ยา และสอบถามวิธีรับประทานยา",
    roleTitleTh: "แพทย์ / พยาบาลคลินิก",
    keywords: {
      en: ["fever", "headache", "cough", "pain", "medicine", "doctor", "days", "allergic", "symptom"],
    },
    openers: {
      en: {
        line: "Hello, I'm Dr. Lin. What symptoms have you been experiencing, and how many days has it lasted?",
        reading: "เฮลโล แอม ดอกเตอร์ ลิน วอท ซิมพ์ทัมส์ แฮฟ ยู บีน เอ็กซ์พีเรียนซิง?",
        meaningTh: "สวัสดีครับ หมอลินนะครับ มีอาการไม่สบายอย่างไรบ้าง และเป็นมากี่วันแล้วครับ?",
      },
    },
    followUps: {
      en: [
        {
          line: "Got it, thank you for explaining clearly. Are you allergic to any medications before I prescribe your treatment?",
          reading: "ก็อท อิท แธงกิ้ว ฟอร์ เอ็กซ์เพลนนิ่ง เคลียร์ลี",
          meaningTh: "เข้าใจแล้วครับ ขอบคุณที่อธิบายชัดเจน มีประวัติแพ้ยาตัวไหนก่อนหมอสั่งยาไหมครับ?",
        },
      ],
    },
    recommendedVocab: {
      en: [
        { term: "I've had a fever since...", reading: "ไอฟว์ แฮด อะ ฟีเวอร์ ซินซ์...", meaningTh: "ฉันมีไข้มาตั้งแต่..." },
        { term: "twice a day after meals", reading: "ทไวซ์ อะ เดย์ อาฟเตอร์ มีลส์", meaningTh: "วันละ 2 ครั้งหลังอาหาร" },
      ],
    },
  },
];

export function getScenarioById(id: string): AiScenario {
  return AI_SCENARIOS.find((s) => s.id === id) || AI_SCENARIOS[0];
}

export function getScenarioOpener(scenario: AiScenario, langCode: string) {
  return (
    scenario.openers[langCode] ||
    scenario.openers.en || {
      line: "Hello! Let's start our conversation practice.",
      reading: "",
      meaningTh: "สวัสดีครับ! เริ่มฝึกสนทนากันได้เลย",
    }
  );
}

const SCRIPT_CHECKS: Record<string, RegExp> = {
  ja: /[\u3040-\u30ff\u4e00-\u9faf]/,
  ko: /[\uac00-\ud7af\u1100-\u11ff]/,
  zh: /[\u4e00-\u9fff]/,
  th: /[\u0e00-\u0e7f]/,
};

function analyzeLocally(params: {
  scenario: AiScenario;
  langCode: string;
  cefrLevel: string;
  userText: string;
  turnNumber: number;
}): ConversationTurnAnalysis {
  const text = params.userText.trim();
  const mistakes: Array<{ issueTh: string; suggestion: string }> = [];
  let improvedVersion = text;

  const isLatin = ["en", "fr", "es", "de"].includes(params.langCode);
  const words = text.split(/\s+/).filter(Boolean);

  if (isLatin && words.length > 0 && /^[a-z]/.test(text)) {
    mistakes.push({
      issueTh: "ประโยคภาษาตระกูลยุโรปควรขึ้นต้นด้วยตัวพิมพ์ใหญ่",
      suggestion: text.charAt(0).toUpperCase() + text.slice(1),
    });
    improvedVersion = improvedVersion.charAt(0).toUpperCase() + improvedVersion.slice(1);
  }
  if (isLatin && !/[.!?]$/.test(improvedVersion)) {
    mistakes.push({
      issueTh: "แนะนำให้ใส่เครื่องหมายจบประโยค (. หรือ ?) เพื่อความชัดเจน",
      suggestion: `${improvedVersion}.`,
    });
    improvedVersion = `${improvedVersion}.`;
  }

  const expectedScript = SCRIPT_CHECKS[params.langCode];
  if (expectedScript && !expectedScript.test(text) && !/[a-zA-Z]/.test(text)) {
    mistakes.push({
      issueTh: "ลองพิมพ์ด้วยอักษรของภาษาเป้าหมายเพื่อฝึกการสะกดคำจริง",
      suggestion: "ใช้ตัวอักษรภาษาเป้าหมายในการตอบครั้งถัดไป",
    });
  } else if (expectedScript && !expectedScript.test(text)) {
    const sampleNative =
      getScenarioOpener(params.scenario, params.langCode).line;
    mistakes.push({
      issueTh: `คุณพิมพ์ด้วยตัวโรมัน/อังกฤษ แนะนำลองใช้ตัวอักษรเจ้าของภาษา (${params.langCode.toUpperCase()})`,
      suggestion: sampleNative,
    });
  }

  if (text.length < 10) {
    mistakes.push({
      issueTh: "คำตอบยังสั้นมาก ลองขยายประโยคให้เป็นธรรมชาติและสุภาพมากขึ้น",
      suggestion:
        params.langCode === "en"
          ? `Could you help me with ${text.toLowerCase()}, please?`
          : improvedVersion,
    });
    if (params.langCode === "en") {
      improvedVersion = `Excuse me, ${text.charAt(0).toLowerCase() + text.slice(1)} — could you help me with that, please?`;
    }
  }

  if (params.langCode === "en" && /\bi\b/.test(text)) {
    mistakes.push({
      issueTh: `สรรพนาม "I" ในภาษาอังกฤษต้องใช้ตัวพิมพ์ใหญ่เสมอ`,
      suggestion: improvedVersion.replace(/\bi\b/g, "I"),
    });
    improvedVersion = improvedVersion.replace(/\bi\b/g, "I");
  }

  const scenarioKeywords = params.scenario.keywords[params.langCode] || params.scenario.keywords.en || [];
  const lowerText = text.toLowerCase();
  const hitCount = scenarioKeywords.filter((kw) => lowerText.includes(kw.toLowerCase())).length;

  let naturalnessScore = 88;
  naturalnessScore -= mistakes.length * 10;
  if (hitCount > 0) naturalnessScore += Math.min(10, hitCount * 5);
  if (words.length >= 6) naturalnessScore += 4;
  naturalnessScore = Math.max(55, Math.min(98, naturalnessScore));

  const grammarStatus: ConversationTurnAnalysis["grammarStatus"] =
    mistakes.length === 0 ? "excellent" : mistakes.length === 1 ? "good" : "needs_polish";

  const followUps =
    params.scenario.followUps[params.langCode] ||
    params.scenario.followUps.en ||
    [getScenarioOpener(params.scenario, params.langCode)];
  const chosenFollowUp = followUps[params.turnNumber % followUps.length];

  const vocabPool =
    params.scenario.recommendedVocab[params.langCode] ||
    params.scenario.recommendedVocab.en ||
    [];

  return {
    naturalnessScore,
    grammarStatus,
    mistakes,
    improvedVersion,
    coachingTipTh:
      mistakes.length === 0
        ? `ยอดเยี่ยม! โครงสร้างประโยคของคุณสุภาพและเข้ากับสถานการณ์ "${params.scenario.titleTh}" ในระดับ ${params.cefrLevel}`
        : `ดีมากที่กล้าสื่อสาร! ปรับตามจุดแนะนำด้านบนแล้วลองพูดทวนประโยคแนะนำเพื่อจำให้คล่อง`,
    recommendedExpressions: vocabPool.map((v) => ({
      phrase: v.term,
      reading: v.reading,
      meaningTh: v.meaningTh,
    })),
    replyTarget: chosenFollowUp.line,
    replyReading: chosenFollowUp.reading,
    replyMeaningTh: chosenFollowUp.meaningTh,
    engineSource: "lingora_tutor",
  };
}

export async function generateAiConversationTurn(params: {
  scenarioId: string;
  langCode: string;
  cefrLevel: string;
  userText: string;
  history: Array<{ role: string; content: string }>;
  turnNumber: number;
}): Promise<ConversationTurnAnalysis> {
  const scenario = getScenarioById(params.scenarioId);
  const geminiKey = process.env.GEMINI_API_KEY;
  const openAiKey = process.env.OPENAI_API_KEY;

  const systemInstruction = `You are a native language tutor in roleplay scenario "${scenario.titleEn}" (${scenario.titleTh}).
Target language code: ${params.langCode}. Target CEFR level: ${params.cefrLevel}.
Evaluate the learner's latest message for grammar, naturalness, vocabulary, and politeness.
Respond ONLY as strict valid JSON with these exact keys:
{
  "naturalnessScore": number (0-100),
  "grammarStatus": "excellent" | "good" | "needs_polish",
  "mistakes": [{ "issueTh": string, "suggestion": string }],
  "improvedVersion": string,
  "coachingTipTh": string,
  "recommendedExpressions": [{ "phrase": string, "reading": string, "meaningTh": string }],
  "replyTarget": string (in target language ${params.langCode}),
  "replyReading": string (pronunciation reading for Thai learners),
  "replyMeaningTh": string (Thai translation of replyTarget)
}`;

  if (geminiKey) {
    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(geminiKey)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: AbortSignal.timeout(12000),
          body: JSON.stringify({
            contents: [
              {
                role: "user",
                parts: [
                  {
                    text: `${systemInstruction}\n\nRecent conversation:\n${params.history
                      .slice(-6)
                      .map((h) => `${h.role}: ${h.content}`)
                      .join("\n")}\n\nLatest learner message:\n${params.userText}`,
                  },
                ],
              },
            ],
            generationConfig: {
              responseMimeType: "application/json",
              temperature: 0.5,
            },
          }),
        }
      );
      if (res.ok) {
        const data = await res.json();
        const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (rawText) {
          const parsed = JSON.parse(rawText) as ConversationTurnAnalysis;
          if (parsed.replyTarget) {
            return { ...parsed, engineSource: "gemini" };
          }
        }
      }
    } catch {
      // Fall back safely to local contextual tutor engine
    }
  }

  if (openAiKey) {
    try {
      const res = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${openAiKey}`,
          "Content-Type": "application/json",
        },
        signal: AbortSignal.timeout(12000),
        body: JSON.stringify({
          model: "gpt-4o-mini",
          response_format: { type: "json_object" },
          messages: [
            { role: "system", content: systemInstruction },
            ...params.history.slice(-6).map((h) => ({
              role: h.role === "assistant" ? "assistant" : "user",
              content: h.content,
            })),
            { role: "user", content: params.userText },
          ],
        }),
      });
      if (res.ok) {
        const data = await res.json();
        const rawText = data?.choices?.[0]?.message?.content;
        if (rawText) {
          const parsed = JSON.parse(rawText) as ConversationTurnAnalysis;
          if (parsed.replyTarget) {
            return { ...parsed, engineSource: "openai" };
          }
        }
      }
    } catch {
      // Fall back safely
    }
  }

  return analyzeLocally({
    scenario,
    langCode: params.langCode,
    cefrLevel: params.cefrLevel,
    userText: params.userText,
    turnNumber: params.turnNumber,
  });
}
