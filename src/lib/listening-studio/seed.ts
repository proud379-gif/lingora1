import fs from "node:fs";
import path from "node:path";
import type { DatabaseSync } from "node:sqlite";
import type { StudioLevelCode, StudioThemeColor } from "./types";

interface SeedCategoryDef {
  id: string;
  slug: string;
  nameTh: string;
  nameEn: string;
  descTh: string;
  emoji: string;
  color: StudioThemeColor;
  sortOrder: number;
}

type LangCode = "en" | "ja" | "ko" | "zh" | "fr" | "es" | "de" | "th";

interface WordTuple {
  term: string;
  thaiReading: string;
  example?: string;
  exampleTh?: string;
}

interface ConceptSeed {
  key: string;
  categoryId: string;
  emoji: string;
  meaningTh: string;
  meaningEn: string;
  langs: Record<LangCode, WordTuple>;
}

export const SEED_STUDIO_CATEGORIES: SeedCategoryDef[] = [
  { id: "ls-cat-body", slug: "body", nameTh: "ร่างกาย", nameEn: "Body", descTh: "อวัยวะและส่วนต่าง ๆ ของร่างกาย", emoji: "🫀", color: "pink", sortOrder: 1 },
  { id: "ls-cat-food", slug: "food", nameTh: "อาหาร", nameEn: "Food", descTh: "อาหาร ผลไม้ และเครื่องดื่มยอดนิยม", emoji: "🍜", color: "amber", sortOrder: 2 },
  { id: "ls-cat-animals", slug: "animals", nameTh: "สัตว์", nameEn: "Animals", descTh: "สัตว์เลี้ยงและสัตว์ป่าหลากหลายชนิด", emoji: "🐾", color: "mint", sortOrder: 3 },
  { id: "ls-cat-objects", slug: "objects", nameTh: "สิ่งของ", nameEn: "Objects", descTh: "ของใช้ในบ้านและชีวิตประจำวัน", emoji: "🎒", color: "blue", sortOrder: 4 },
  { id: "ls-cat-jobs", slug: "jobs", nameTh: "อาชีพ", nameEn: "Jobs", descTh: "สายอาชีพและบทบาทการทำงาน", emoji: "👩‍⚕️", color: "violet", sortOrder: 5 },
  { id: "ls-cat-nature", slug: "nature", nameTh: "ธรรมชาติ", nameEn: "Nature", descTh: "สภาพอากาศ ภูมิประเทศ และสิ่งแวดล้อม", emoji: "🌿", color: "mint", sortOrder: 6 },
  { id: "ls-cat-school", slug: "school", nameTh: "โรงเรียน", nameEn: "School", descTh: "อุปกรณ์การเรียนและชีวิตในห้องเรียน", emoji: "📚", color: "blue", sortOrder: 7 },
  { id: "ls-cat-technology", slug: "technology", nameTh: "เทคโนโลยี", nameEn: "Technology", descTh: "อุปกรณ์ดิจิทัลและคำศัพท์ไอที", emoji: "💻", color: "violet", sortOrder: 8 },
  { id: "ls-cat-sports", slug: "sports", nameTh: "กีฬา", nameEn: "Sports", descTh: "กีฬายอดนิยมและการออกกำลังกาย", emoji: "⚽", color: "amber", sortOrder: 9 },
  { id: "ls-cat-travel", slug: "travel", nameTh: "การเดินทาง", nameEn: "Travel", descTh: "ยานพาหนะและสถานที่สำคัญสำหรับเดินทาง", emoji: "✈️", color: "pink", sortOrder: 10 },
  { id: "ls-cat-medical", slug: "medical", nameTh: "การแพทย์", nameEn: "Medical", descTh: "อาการเจ็บป่วย ยา การรักษา และสุขภาพ", emoji: "🏥", color: "pink", sortOrder: 11 },
  { id: "ls-cat-business", slug: "business", nameTh: "ธุรกิจ", nameEn: "Business", descTh: "การบริหาร การตลาด สัญญา และกลยุทธ์องค์กร", emoji: "💼", color: "blue", sortOrder: 12 },
  { id: "ls-cat-finance", slug: "finance", nameTh: "การเงิน", nameEn: "Finance", descTh: "การธนาคาร การลงทุน บัญชี และเศรษฐศาสตร์", emoji: "💰", color: "amber", sortOrder: 13 },
  { id: "ls-cat-science", slug: "science", nameTh: "วิทยาศาสตร์", nameEn: "Science", descTh: "ฟิสิกส์ เคมี ชีววิทยา ดาราศาสตร์ และการวิจัย", emoji: "🔬", color: "mint", sortOrder: 14 },
  { id: "ls-cat-music", slug: "music", nameTh: "ดนตรี", nameEn: "Music", descTh: "เครื่องดนตรี ทฤษฎีดนตรี การร้อง และคอนเสิร์ต", emoji: "🎵", color: "violet", sortOrder: 15 },
  { id: "ls-cat-art", slug: "art", nameTh: "ศิลปะ", nameEn: "Art", descTh: "จิตรกรรม ประติมากรรม การออกแบบ และประวัติศิลป์", emoji: "🎨", color: "pink", sortOrder: 16 },
  { id: "ls-cat-emotions", slug: "emotions", nameTh: "อารมณ์", nameEn: "Emotions", descTh: "ความรู้สึก ทัศนคติ และสุขภาวะทางจิตใจ", emoji: "😊", color: "amber", sortOrder: 17 },
  { id: "ls-cat-relationships", slug: "relationships", nameTh: "ความสัมพันธ์", nameEn: "Relationships", descTh: "ครอบครัว มิตรภาพ ความรัก และการเข้าสังคม", emoji: "🤝", color: "violet", sortOrder: 18 },
  { id: "ls-cat-daily-life", slug: "daily-life", nameTh: "ชีวิตประจำวัน", nameEn: "Daily Life", descTh: "กิจวัตร งานบ้าน การช้อปปิ้ง และทักษะชีวิต", emoji: "🏡", color: "mint", sortOrder: 19 },
];

export const SEED_STUDIO_CONCEPTS: ConceptSeed[] = [
  // 1. BODY
  {
    key: "eye", categoryId: "ls-cat-body", emoji: "👁️", meaningTh: "ดวงตา", meaningEn: "Eye",
    langs: {
      en: { term: "Eye", thaiReading: "อาย", example: "Close your eyes and listen carefully.", exampleTh: "หลับตาแล้วตั้งใจฟังนะ" },
      ja: { term: "目", thaiReading: "เมะ", example: "目を開けてください。", exampleTh: "กรุณาลืมตาครับ/ค่ะ" },
      ko: { term: "눈", thaiReading: "นุน", example: "눈이 정말 맑아요.", exampleTh: "ดวงตาสดใสมากเลย" },
      zh: { term: "眼睛", thaiReading: "เหยี่ยน-จิง", example: "请保护你的眼睛。", exampleTh: "กรุณาถนอมสายตาของคุณ" },
      fr: { term: "Œil", thaiReading: "เออย", example: "Il a les yeux bleus.", exampleTh: "เขามีดวงตาสีฟ้า" },
      es: { term: "Ojo", thaiReading: "โอ-โฮ", example: "Abre los ojos despacio.", exampleTh: "ลืมตาช้า ๆ" },
      de: { term: "Auge", thaiReading: "เอา-เกอะ", example: "Das Auge sieht viele Farben.", exampleTh: "ดวงตามองเห็นได้หลายสี" },
      th: { term: "ดวงตา", thaiReading: "ดวง-ตา", example: "ดวงตาคู่นี้มองเห็นได้ชัดเจน", exampleTh: "ดวงตาคู่นี้มองเห็นได้ชัดเจน" },
    },
  },
  {
    key: "heart", categoryId: "ls-cat-body", emoji: "❤️", meaningTh: "หัวใจ", meaningEn: "Heart",
    langs: {
      en: { term: "Heart", thaiReading: "ฮาร์ท", example: "My heart beats faster when I run.", exampleTh: "หัวใจฉันเต้นเร็วขึ้นตอนวิ่ง" },
      ja: { term: "心臓", thaiReading: "ชิน-โซ", example: "心臓がドキドキしています。", exampleTh: "หัวใจกำลังเต้นตึกตัก" },
      ko: { term: "심장", thaiReading: "ชิม-จัง", example: "심장이 건강합니다.", exampleTh: "หัวใจแข็งแรงดีครับ/ค่ะ" },
      zh: { term: "心脏", thaiReading: "ซิน-จ้าง", example: "运动对心脏有益。", exampleTh: "การออกกำลังกายดีต่อหัวใจ" },
      fr: { term: "Cœur", thaiReading: "เคอร์", example: "Le cœur bat vite.", exampleTh: "หัวใจเต้นเร็ว" },
      es: { term: "Corazón", thaiReading: "โค-รา-ซอน", example: "Escucha tu corazón.", exampleTh: "ฟังเสียงหัวใจของคุณ" },
      de: { term: "Herz", thaiReading: "แฮร์ทซ์", example: "Mein Herz schlägt ruhig.", exampleTh: "หัวใจของฉันเต้นสม่ำเสมอ" },
      th: { term: "หัวใจ", thaiReading: "หัว-ใจ", example: "การเดินทุกวันช่วยให้หัวใจแข็งแรง", exampleTh: "การเดินทุกวันช่วยให้หัวใจแข็งแรง" },
    },
  },
  {
    key: "hand", categoryId: "ls-cat-body", emoji: "✋", meaningTh: "มือ", meaningEn: "Hand",
    langs: {
      en: { term: "Hand", thaiReading: "แฮนด์", example: "Please raise your hand.", exampleTh: "กรุณายกมือขึ้นครับ/ค่ะ" },
      ja: { term: "手", thaiReading: "เทะ", example: "手を洗いましょう。", exampleTh: "มาล้างมือกันเถอะ" },
      ko: { term: "손", thaiReading: "ซน", example: "손을 깨끗이 씻으세요.", exampleTh: "กรุณาล้างมือให้สะอาด" },
      zh: { term: "手", thaiReading: "โส่ว", example: "吃饭前要洗手。", exampleTh: "ต้องล้างมือก่อนกินข้าว" },
      fr: { term: "Main", thaiReading: "แมง", example: "Lavez-vous les mains.", exampleTh: "ล้างมือของคุณ" },
      es: { term: "Mano", thaiReading: "มา-โน", example: "Levanta la mano.", exampleTh: "ยกมือขึ้น" },
      de: { term: "Hand", thaiReading: "ฮันท์", example: "Wasch dir die Hände.", exampleTh: "ล้างมือของคุณนะ" },
      th: { term: "มือ", thaiReading: "มือ", example: "ควรล้างมือให้สะอาดก่อนรับประทานอาหาร", exampleTh: "ควรล้างมือให้สะอาดก่อนรับประทานอาหาร" },
    },
  },
  {
    key: "brain", categoryId: "ls-cat-body", emoji: "🧠", meaningTh: "สมอง", meaningEn: "Brain",
    langs: {
      en: { term: "Brain", thaiReading: "เบรน", example: "Good sleep helps your brain remember.", exampleTh: "การนอนที่ดีช่วยให้สมองจดจำ" },
      ja: { term: "脳", thaiReading: "โน", example: "睡眠は脳を休ませます。", exampleTh: "การนอนช่วยให้สมองได้พักผ่อน" },
      ko: { term: "뇌", thaiReading: "นเว", example: "독서는 뇌를 활발하게 합니다.", exampleTh: "การอ่านช่วยกระตุ้นสมอง" },
      zh: { term: "大脑", thaiReading: "ต้า-เหน่า", example: "充足睡眠保护大脑。", exampleTh: "การนอนเพียงพอช่วยดูแลสมอง" },
      fr: { term: "Cerveau", thaiReading: "แซร์-โว", example: "Le cerveau adore apprendre.", exampleTh: "สมองชอบการเรียนรู้" },
      es: { term: "Cerebro", thaiReading: "เซ-เร-โบร", example: "El cerebro necesita descanso.", exampleTh: "สมองต้องการการพักผ่อน" },
      de: { term: "Gehirn", thaiReading: "เกอ-เฮิร์น", example: "Das Gehirn lernt durch Übung.", exampleTh: "สมองเรียนรู้ผ่านการฝึกฝน" },
      th: { term: "สมอง", thaiReading: "สะ-หมอง", example: "การพักผ่อนเพียงพอทำให้สมองปลอดโปร่ง", exampleTh: "การพักผ่อนเพียงพอทำให้สมองปลอดโปร่ง" },
    },
  },

  // 2. FOOD
  {
    key: "apple", categoryId: "ls-cat-food", emoji: "🍎", meaningTh: "แอปเปิล", meaningEn: "Apple",
    langs: {
      en: { term: "Apple", thaiReading: "แอป-เปิล", example: "I eat a fresh apple every morning.", exampleTh: "ฉันกินแอปเปิลสดทุกเช้า" },
      ja: { term: "りんご", thaiReading: "ริง-โงะ", example: "赤いりんごを買いました。", exampleTh: "ซื้อแอปเปิลสีแดงมาแล้ว" },
      ko: { term: "사과", thaiReading: "ซา-กวา", example: "이 사과는 아주 달아요.", exampleTh: "แอปเปิลลูกนี้หวานมาก" },
      zh: { term: "苹果", thaiReading: "ผิง-กั่ว", example: "我想买两个苹果。", exampleTh: "ฉันอยากซื้อแอปเปิลสองลูก" },
      fr: { term: "Pomme", thaiReading: "ปอม", example: "Je mange une pomme verte.", exampleTh: "ฉันกินแอปเปิลเขียว" },
      es: { term: "Manzana", thaiReading: "มัน-ซา-นา", example: "La manzana está deliciosa.", exampleTh: "แอปเปิลลูกนี้อร่อยมาก" },
      de: { term: "Apfel", thaiReading: "อัป-เฟิล", example: "Der Apfel ist sehr frisch.", exampleTh: "แอปเปิลลูกนี้สดมาก" },
      th: { term: "แอปเปิล", thaiReading: "แอป-เปิล", example: "แอปเปิลสีแดงรสหวานกรอบอร่อย", exampleTh: "แอปเปิลสีแดงรสหวานกรอบอร่อย" },
    },
  },
  {
    key: "noodles", categoryId: "ls-cat-food", emoji: "🍜", meaningTh: "ก๋วยเตี๋ยว / บะหมี่", meaningEn: "Noodles",
    langs: {
      en: { term: "Noodles", thaiReading: "นู-เดิลส์", example: "This bowl of noodles smells amazing.", exampleTh: "บะหมี่ชามนี้หอมมาก" },
      ja: { term: "ラーメン", thaiReading: "รา-เม็ง", example: "温かいラーメンを食べたいです。", exampleTh: "อยากกินราเม็งร้อน ๆ" },
      ko: { term: "국수", thaiReading: "กุก-ซู", example: "따뜻한 국수 한 그릇 주세요.", exampleTh: "ขอก๋วยเตี๋ยวร้อน ๆ หนึ่งชามครับ/ค่ะ" },
      zh: { term: "面条", thaiReading: "เมี่ยน-เถียว", example: "这碗面条真好吃。", exampleTh: "บะหมี่ชามนี้อร่อยจริง ๆ" },
      fr: { term: "Nouilles", thaiReading: "นุย", example: "Les nouilles sont bien chaudes.", exampleTh: "บะหมี่ยังร้อนดีอยู่" },
      es: { term: "Fideos", thaiReading: "ฟิ-เด-โอส", example: "Comemos sopa de fideos.", exampleTh: "พวกเรากินซุปก๋วยเตี๋ยว" },
      de: { term: "Nudeln", thaiReading: "นู-เดิลน์", example: "Ich koche heute Nudeln.", exampleTh: "วันนี้ฉันทำเมนูเส้น" },
      th: { term: "ก๋วยเตี๋ยว", thaiReading: "ก๋วย-เตี๋ยว", example: "เที่ยงนี้ไปกินก๋วยเตี๋ยวร้านเดิมกันไหม", exampleTh: "เที่ยงนี้ไปกินก๋วยเตี๋ยวร้านเดิมกันไหม" },
    },
  },
  {
    key: "coffee", categoryId: "ls-cat-food", emoji: "☕", meaningTh: "กาแฟ", meaningEn: "Coffee",
    langs: {
      en: { term: "Coffee", thaiReading: "คอฟ-ฟี", example: "Could I have a cup of coffee?", exampleTh: "ขอกาแฟหนึ่งแก้วได้ไหมครับ/คะ" },
      ja: { term: "コーヒー", thaiReading: "โค-ฮี", example: "朝はブラックコーヒーを飲みます。", exampleTh: "ตอนเช้าดื่มกาแฟดำ" },
      ko: { term: "커피", thaiReading: "คอ-พี", example: "아이스 커피 한 잔 주세요.", exampleTh: "ขอกาแฟเย็นหนึ่งแก้วค่ะ" },
      zh: { term: "咖啡", thaiReading: "คา-เฟย", example: "请给我一杯热咖啡。", exampleTh: "ขอกาแฟร้อนหนึ่งแก้วครับ/ค่ะ" },
      fr: { term: "Café", thaiReading: "กา-เฟ", example: "Un café s'il vous plaît.", exampleTh: "ขอกาแฟหนึ่งแก้วครับ/ค่ะ" },
      es: { term: "Café", thaiReading: "กา-เฟ", example: "Tomo café por la mañana.", exampleTh: "ฉันดื่มกาแฟตอนเช้า" },
      de: { term: "Kaffee", thaiReading: "คา-เฟ", example: "Möchten Sie einen Kaffee?", exampleTh: "รับกาแฟไหมครับ/คะ" },
      th: { term: "กาแฟ", thaiReading: "กา-แฟ", example: "กาแฟหอมกรุ่นช่วยให้ตื่นตัวในตอนเช้า", exampleTh: "กาแฟหอมกรุ่นช่วยให้ตื่นตัวในตอนเช้า" },
    },
  },
  {
    key: "bread", categoryId: "ls-cat-food", emoji: "🥐", meaningTh: "ขนมปัง", meaningEn: "Bread",
    langs: {
      en: { term: "Bread", thaiReading: "เบรด", example: "The bakery makes warm bread.", exampleTh: "ร้านเบเกอรีทำขนมปังอุ่น ๆ" },
      ja: { term: "パン", thaiReading: "ปัง", example: "朝ごはんにパンを食べました。", exampleTh: "กินขนมปังเป็นมื้อเช้าแล้ว" },
      ko: { term: "빵", thaiReading: "ปัง", example: "갓 구운 빵이 맛있어요.", exampleTh: "ขนมปังอบใหม่อร่อยมาก" },
      zh: { term: "面包", thaiReading: "เมี่ยน-เปา", example: "早餐我吃面包和鸡蛋。", exampleTh: "มื้อเช้าฉันกินขนมปังกับไข่" },
      fr: { term: "Pain", thaiReading: "แปง", example: "Le pain français est croustillant.", exampleTh: "ขนมปังฝรั่งเศสกรอบอร่อย" },
      es: { term: "Pan", thaiReading: "ปัน", example: "Compramos pan fresco.", exampleTh: "พวกเราซื้อขนมปังสดใหม่" },
      de: { term: "Brot", thaiReading: "โบรท", example: "Das Brot ist noch warm.", exampleTh: "ขนมปังยังอุ่นอยู่เลย" },
      th: { term: "ขนมปัง", thaiReading: "ขะ-หนม-ปัง", example: "ขนมปังอบใหม่ส่งกลิ่นหอมไปทั่วร้าน", exampleTh: "ขนมปังอบใหม่ส่งกลิ่นหอมไปทั่วร้าน" },
    },
  },

  // 3. ANIMALS
  {
    key: "cat", categoryId: "ls-cat-animals", emoji: "🐱", meaningTh: "แมว", meaningEn: "Cat",
    langs: {
      en: { term: "Cat", thaiReading: "แคท", example: "The cat is sleeping by the window.", exampleTh: "แมวกำลังหลับอยู่ริมหน้าต่าง" },
      ja: { term: "猫", thaiReading: "เนะ-โกะ", example: "かわいい猫が寝ています。", exampleTh: "แมวน่ารักกำลังนอนอยู่" },
      ko: { term: "고양이", thaiReading: "โค-ยัง-อี", example: "고양이가 창가에 있어요.", exampleTh: "แมวอยู่ตรงริมหน้าต่าง" },
      zh: { term: "猫", thaiReading: "เมา", example: "这只小猫非常可爱。", exampleTh: "ลูกแมวตัวนี้น่ารักมาก" },
      fr: { term: "Chat", thaiReading: "ชา", example: "Le chat dort sur le canapé.", exampleTh: "แมวนอนหลับบนโซฟา" },
      es: { term: "Gato", thaiReading: "กา-โต", example: "El gato juega con la pelota.", exampleTh: "แมวกำลังเล่นลูกบอล" },
      de: { term: "Katze", thaiReading: "คัท-เซอะ", example: "Die Katze trinkt Wasser.", exampleTh: "แมวกำลังดื่มน้ำ" },
      th: { term: "แมว", thaiReading: "แมว", example: "แมวน้อยชอบนอนอาบแดดยามเช้า", exampleTh: "แมวน้อยชอบนอนอาบแดดยามเช้า" },
    },
  },
  {
    key: "dog", categoryId: "ls-cat-animals", emoji: "🐶", meaningTh: "สุนัข / หมา", meaningEn: "Dog",
    langs: {
      en: { term: "Dog", thaiReading: "ด็อก", example: "Our dog loves walking in the park.", exampleTh: "สุนัขของเราชอบเดินเล่นในสวน" },
      ja: { term: "犬", thaiReading: "อิ-นุ", example: "犬と一緒に散歩します。", exampleTh: "เดินเล่นด้วยกันกับสุนัข" },
      ko: { term: "강아지", thaiReading: "คัง-อา-จี", example: "강아지가 공원에서 뛰어요.", exampleTh: "ลูกหมาวิ่งเล่นในสวน" },
      zh: { term: "狗", thaiReading: "โก่ว", example: "小狗很喜欢散步。", exampleTh: "สุนัขน้อยชอบเดินเล่นมาก" },
      fr: { term: "Chien", thaiReading: "เชียง", example: "Le chien est très fidèle.", exampleTh: "สุนัขซื่อสัตย์มาก" },
      es: { term: "Perro", thaiReading: "เปร์-โร", example: "El perro corre feliz.", exampleTh: "สุนัขวิ่งอย่างมีความสุข" },
      de: { term: "Hund", thaiReading: "ฮุนท์", example: "Der Hund spielt im Garten.", exampleTh: "สุนัขเล่นอยู่ในสวน" },
      th: { term: "สุนัข", thaiReading: "สุ-นัก", example: "สุนัขตัวนี้ฉลาดและเป็นมิตรมาก", exampleTh: "สุนัขตัวนี้ฉลาดและเป็นมิตรมาก" },
    },
  },
  {
    key: "elephant", categoryId: "ls-cat-animals", emoji: "🐘", meaningTh: "ช้าง", meaningEn: "Elephant",
    langs: {
      en: { term: "Elephant", thaiReading: "เอ-เลอ-เฟินท์", example: "Elephants have amazing memories.", exampleTh: "ช้างมีความจำที่ยอดเยี่ยมมาก" },
      ja: { term: "象", thaiReading: "โซ", example: "象はとても大きな動物です。", exampleTh: "ช้างเป็นสัตว์ที่ตัวใหญ่มาก" },
      ko: { term: "코끼리", thaiReading: "โค-กี-รี", example: "코끼리는 코가 길어요.", exampleTh: "ช้างมีงวงยาว" },
      zh: { term: "大象", thaiReading: "ต้า-เซี่ยง", example: "大象是陆地上最大的动物。", exampleTh: "ช้างเป็นสัตว์บกที่ใหญ่ที่สุด" },
      fr: { term: "Éléphant", thaiReading: "เอ-เล-ฟ็อง", example: "L'éléphant vit en groupe.", exampleTh: "ช้างอาศัยอยู่รวมเป็นฝูง" },
      es: { term: "Elefante", thaiReading: "เอ-เล-ฟัน-เต", example: "El elefante es inteligente.", exampleTh: "ช้างเป็นสัตว์ฉลาด" },
      de: { term: "Elefant", thaiReading: "เอ-เล-ฟันท์", example: "Der Elefant badet im Fluss.", exampleTh: "ช้างเล่นน้ำในแม่น้ำ" },
      th: { term: "ช้าง", thaiReading: "ช้าง", example: "ช้างเป็นสัตว์คู่บ้านคู่เมืองของไทย", exampleTh: "ช้างเป็นสัตว์คู่บ้านคู่เมืองของไทย" },
    },
  },
  {
    key: "dolphin", categoryId: "ls-cat-animals", emoji: "🐬", meaningTh: "โลมา", meaningEn: "Dolphin",
    langs: {
      en: { term: "Dolphin", thaiReading: "ดอล-ฟิน", example: "A dolphin jumped above the wave.", exampleTh: "โลมากระโดดเหนือคลื่น" },
      ja: { term: "イルカ", thaiReading: "อิ-รุ-กะ", example: "イルカが海で泳いでいます。", exampleTh: "โลมากำลังว่ายในทะเล" },
      ko: { term: "돌고래", thaiReading: "ดล-โก-แร", example: "돌고래는 매우 똑똑해요.", exampleTh: "โลมาฉลาดมาก ๆ" },
      zh: { term: "海豚", thaiReading: "ไห่-ถุน", example: "海豚喜欢成群游泳。", exampleTh: "โลมาชอบว่ายน้ำเป็นฝูง" },
      fr: { term: "Dauphin", thaiReading: "โด-แฟง", example: "Le dauphin nage très vite.", exampleTh: "โลมาว่ายน้ำเร็วมาก" },
      es: { term: "Delfín", thaiReading: "เดล-ฟิน", example: "El delfín salta sobre el mar.", exampleTh: "โลมากระโดดเหนือทะเล" },
      de: { term: "Delfin", thaiReading: "เดล-ฟีน", example: "Der Delfin ist freundlich.", exampleTh: "โลมาเป็นมิตรมาก" },
      th: { term: "โลมา", thaiReading: "โล-มา", example: "โลมาสีชมพูพบได้ในทะเลอ่าวไทย", exampleTh: "โลมาสีชมพูพบได้ในทะเลอ่าวไทย" },
    },
  },

  // 4. OBJECTS
  {
    key: "umbrella", categoryId: "ls-cat-objects", emoji: "☂️", meaningTh: "ร่ม", meaningEn: "Umbrella",
    langs: {
      en: { term: "Umbrella", thaiReading: "อัม-เบรล-ลา", example: "Take an umbrella, it might rain.", exampleTh: "พกร่มไปด้วยนะ ฝนอาจจะตก" },
      ja: { term: "傘", thaiReading: "คะ-สะ", example: "傘を忘れないでください。", exampleTh: "อย่าลืมร่มนะครับ/ค่ะ" },
      ko: { term: "우산", thaiReading: "อู-ซัน", example: "비가 오니 우산을 챙기세요.", exampleTh: "ฝนตก พกร่มด้วยนะ" },
      zh: { term: "雨伞", thaiReading: "อวี่-ซั่น", example: "出门记得带雨伞。", exampleTh: "ออกจากบ้านอย่าลืมพกร่ม" },
      fr: { term: "Parapluie", thaiReading: "ปา-รา-ปลุย", example: "J'ai pris mon parapluie.", exampleTh: "ฉันหยิบร่มมาแล้ว" },
      es: { term: "Paraguas", thaiReading: "ปา-รา-กวัส", example: "Necesito un paraguas hoy.", exampleTh: "วันนี้ฉันต้องใช้ร่ม" },
      de: { term: "Regenschirm", thaiReading: "เร-เกิน-เชิร์ม", example: "Nimm den Regenschirm mit.", exampleTh: "เอาร่มติดตัวไปด้วยนะ" },
      th: { term: "ร่ม", thaiReading: "ร่ม", example: "หน้าฝนควรพกร่มไว้ในกระเป๋าเสมอ", exampleTh: "หน้าฝนควรพกร่มไว้ในกระเป๋าเสมอ" },
    },
  },
  {
    key: "watch", categoryId: "ls-cat-objects", emoji: "⌚", meaningTh: "นาฬิกาข้อมือ", meaningEn: "Watch",
    langs: {
      en: { term: "Watch", thaiReading: "วอตช์", example: "She checked her watch before boarding.", exampleTh: "เธอดูนาฬิกาก่อนขึ้นเครื่อง" },
      ja: { term: "腕時計", thaiReading: "อุ-เดะ-โดะ-เก", example: "新しい腕時計を買いました。", exampleTh: "ซื้อนาฬิกาข้อมือเรือนใหม่แล้ว" },
      ko: { term: "손목시계", thaiReading: "ซน-มก-ชี-เก", example: "이 손목시계는 정확해요.", exampleTh: "นาฬิกาเรือนนี้เดินตรงมาก" },
      zh: { term: "手表", thaiReading: "โส่ว-เปี่ยว", example: "这块手表设计很简洁。", exampleTh: "นาฬิกาเรือนนี้ดีไซน์เรียบง่ายมาก" },
      fr: { term: "Montre", thaiReading: "มอง-เทรอะ", example: "Ma montre indique neuf heures.", exampleTh: "นาฬิกาฉันบอกเวลาเก้าโมง" },
      es: { term: "Reloj", thaiReading: "เร-โลค", example: "Mi reloj funciona perfecto.", exampleTh: "นาฬิกาฉันทำงานได้แม่นยำ" },
      de: { term: "Armbanduhr", thaiReading: "อาร์ม-บันท์-อูร์", example: "Die Armbanduhr ist wasserdicht.", exampleTh: "นาฬิกาเรือนนี้กันน้ำ" },
      th: { term: "นาฬิกาข้อมือ", thaiReading: "นา-ลิ-กา-ข้อ-มือ", example: "เขาสวมนาฬิกาข้อมือเพื่อดูเวลาให้ตรงนัด", exampleTh: "เขาสวมนาฬิกาข้อมือเพื่อดูเวลาให้ตรงนัด" },
    },
  },
  {
    key: "key", categoryId: "ls-cat-objects", emoji: "🔑", meaningTh: "กุญแจ", meaningEn: "Key",
    langs: {
      en: { term: "Key", thaiReading: "คีย์", example: "Where did I put my house key?", exampleTh: "ฉันวางกุญแจบ้านไว้ที่ไหนนะ" },
      ja: { term: "鍵", thaiReading: "คะ-งิ", example: "部屋の鍵を閉めました。", exampleTh: "ล็อกกุญแจห้องแล้ว" },
      ko: { term: "열쇠", thaiReading: "ยอล-ซเว", example: "집 열쇠를 찾고 있어요.", exampleTh: "กำลังหากุญแจบ้านอยู่" },
      zh: { term: "钥匙", thaiReading: "เหย้า-ซือ", example: "请把钥匙放在桌上。", exampleTh: "กรุณาวางกุญแจไว้บนโต๊ะ" },
      fr: { term: "Clé", thaiReading: "เคล", example: "Voici la clé de la chambre.", exampleTh: "นี่คือกุญแจห้องครับ/ค่ะ" },
      es: { term: "Llave", thaiReading: "ยา-เบ", example: "No encuentro mi llave.", exampleTh: "ฉันหากุญแจไม่เจอ" },
      de: { term: "Schlüssel", thaiReading: "ชลุส-เซิล", example: "Der Schlüssel liegt im Flur.", exampleTh: "กุญแจวางอยู่ที่โถงทางเดิน" },
      th: { term: "กุญแจ", thaiReading: "กุน-แจ", example: "อย่าลืมเก็บกุญแจไว้ในที่ปลอดภัย", exampleTh: "อย่าลืมเก็บกุญแจไว้ในที่ปลอดภัย" },
    },
  },
  {
    key: "lamp", categoryId: "ls-cat-objects", emoji: "💡", meaningTh: "โคมไฟ / หลอดไฟ", meaningEn: "Lamp",
    langs: {
      en: { term: "Lamp", thaiReading: "แลมป์", example: "Turn on the desk lamp to read.", exampleTh: "เปิดโคมไฟตั้งโต๊ะเพื่ออ่านหนังสือ" },
      ja: { term: "ランプ", thaiReading: "รัม-ปุ", example: "机のランプをつけました。", exampleTh: "เปิดโคมไฟบนโต๊ะแล้ว" },
      ko: { term: "스탠드", thaiReading: "ซือ-แทน-ดือ", example: "책상 스탠드를 켜 주세요.", exampleTh: "ช่วยเปิดโคมไฟตั้งโต๊ะหน่อย" },
      zh: { term: "台灯", thaiReading: "ไถ-เติง", example: "这盏台灯光线很柔和。", exampleTh: "โคมไฟนี้แสงนุ่มสบายตา" },
      fr: { term: "Lampe", thaiReading: "ล็อมป์", example: "Allume la lampe du bureau.", exampleTh: "เปิดโคมไฟโต๊ะทำงาน" },
      es: { term: "Lámpara", thaiReading: "ลัม-ปา-รา", example: "La lámpara da buena luz.", exampleTh: "โคมไฟให้แสงสว่างดีมาก" },
      de: { term: "Lampe", thaiReading: "ลัม-เพอะ", example: "Die Lampe ist sehr hell.", exampleTh: "โคมไฟสว่างมาก" },
      th: { term: "โคมไฟ", thaiReading: "โคม-ไฟ", example: "โคมไฟแสงสีเหลืองช่วยให้ห้องดูอบอุ่น", exampleTh: "โคมไฟแสงสีเหลืองช่วยให้ห้องดูอบอุ่น" },
    },
  },

  // 5. JOBS
  {
    key: "doctor", categoryId: "ls-cat-jobs", emoji: "👨‍⚕️", meaningTh: "แพทย์ / หมอ", meaningEn: "Doctor",
    langs: {
      en: { term: "Doctor", thaiReading: "ด็อก-เทอร์", example: "The doctor explained the treatment clearly.", exampleTh: "คุณหมออธิบายการรักษาอย่างชัดเจน" },
      ja: { term: "医者", thaiReading: "อิ-ชะ", example: "医者に相談してみましょう。", exampleTh: "ลองปรึกษาคุณหมอดูกันเถอะ" },
      ko: { term: "의사", thaiReading: "อึย-ซา", example: "의사 선생님이 친절하세요.", exampleTh: "คุณหมอใจดีมาก" },
      zh: { term: "医生", thaiReading: "อี-เซิง", example: "医生建议我多喝水。", exampleTh: "คุณหมอแนะนำให้ดื่มน้ำเยอะ ๆ" },
      fr: { term: "Médecin", thaiReading: "เม-เดอ-แซง", example: "Le médecin est très attentif.", exampleTh: "คุณหมอใส่ใจมาก" },
      es: { term: "Médico", thaiReading: "เม-ดิ-โก", example: "El médico revisó mi salud.", exampleTh: "คุณหมอตรวจสุขภาพฉันแล้ว" },
      de: { term: "Arzt", thaiReading: "อาร์ทซ์ท", example: "Der Arzt nimmt sich Zeit.", exampleTh: "คุณหมอให้เวลาตรวจอย่างละเอียด" },
      th: { term: "แพทย์", thaiReading: "แพด", example: "แพทย์ตรวจอาการผู้ป่วยด้วยความใส่ใจ", exampleTh: "แพทย์ตรวจอาการผู้ป่วยด้วยความใส่ใจ" },
    },
  },
  {
    key: "engineer", categoryId: "ls-cat-jobs", emoji: "👩‍💻", meaningTh: "วิศวกร", meaningEn: "Engineer",
    langs: {
      en: { term: "Engineer", thaiReading: "เอน-จิ-เนียร์", example: "She works as a software engineer.", exampleTh: "เธอทำงานเป็นวิศวกรซอฟต์แวร์" },
      ja: { term: "エンジニア", thaiReading: "เอน-จิ-เนีย", example: "兄はシステムエンジニアです。", exampleTh: "พี่ชายเป็นวิศวกรระบบ" },
      ko: { term: "엔지니어", thaiReading: "เอน-จี-นี-ออ", example: "엔지니어가 문제를 해결했어요.", exampleTh: "วิศวกรแก้ไขปัญหาเรียบร้อยแล้ว" },
      zh: { term: "工程师", thaiReading: "กง-เฉิง-ซือ", example: "他是一名优秀的工程师。", exampleTh: "เขาเป็นวิศวกรที่เก่งมาก" },
      fr: { term: "Ingénieur", thaiReading: "แอง-เช-เนียร์", example: "Elle est ingénieure en robotique.", exampleTh: "เธอเป็นวิศวกรหุ่นยนต์" },
      es: { term: "Ingeniero", thaiReading: "อิน-เฮ-เนีย-โร", example: "El ingeniero diseñó el puente.", exampleTh: "วิศวกรออกแบบสะพาน" },
      de: { term: "Ingenieur", thaiReading: "อิน-เจ-เนียร์", example: "Der Ingenieur testet das System.", exampleTh: "วิศวกรกำลังทดสอบระบบ" },
      th: { term: "วิศวกร", thaiReading: "วิด-สะ-วะ-กอน", example: "วิศวกรออกแบบโครงสร้างให้ปลอดภัยและยั่งยืน", exampleTh: "วิศวกรออกแบบโครงสร้างให้ปลอดภัยและยั่งยืน" },
    },
  },
  {
    key: "chef", categoryId: "ls-cat-jobs", emoji: "👨‍🍳", meaningTh: "เชฟ / พ่อครัว", meaningEn: "Chef",
    langs: {
      en: { term: "Chef", thaiReading: "เชฟ", example: "The chef prepares fresh dishes daily.", exampleTh: "เชฟปรุงอาหารสดใหม่ทุกวัน" },
      ja: { term: "シェフ", thaiReading: "เช-ฟุ", example: "シェフの料理は絶品です。", exampleTh: "อาหารของเชฟอร่อยเลิศมาก" },
      ko: { term: "요리사", thaiReading: "โย-รี-ซา", example: "요리사가 새 메뉴를 만들었어요.", exampleTh: "เชฟสร้างสรรค์เมนูใหม่" },
      zh: { term: "厨师", thaiReading: "ฉู-ซือ", example: "这家餐厅的厨师很有名。", exampleTh: "เชฟร้านนี้มีชื่อเสียงมาก" },
      fr: { term: "Chef cuisinier", thaiReading: "เชฟ กุย-ซิ-เนีย", example: "Le chef choisit des produits frais.", exampleTh: "เชฟเลือกวัตถุดิบสดใหม่" },
      es: { term: "Cocinero", thaiReading: "โค-ซิ-เน-โร", example: "El cocinero cocina con pasión.", exampleTh: "เชฟทำอาหารด้วยความตั้งใจ" },
      de: { term: "Koch", thaiReading: "คอค", example: "Der Koch bereitet die Suppe zu.", exampleTh: "เชฟกำลังปรุงซุป" },
      th: { term: "เชฟ", thaiReading: "เชฟ", example: "เชฟคัดสรรวัตถุดิบท้องถิ่นอย่างพิถีพิถัน", exampleTh: "เชฟคัดสรรวัตถุดิบท้องถิ่นอย่างพิถีพิถัน" },
    },
  },
  {
    key: "teacher", categoryId: "ls-cat-jobs", emoji: "👩‍🏫", meaningTh: "ครู / อาจารย์", meaningEn: "Teacher",
    langs: {
      en: { term: "Teacher", thaiReading: "ทีช-เชอร์", example: "A great teacher inspires curiosity.", exampleTh: "ครูที่ยอดเยี่ยมช่วยจุดประกายความอยากรู้" },
      ja: { term: "先生", thaiReading: "เซ็น-เซ", example: "先生の説明はとても分かりやすいです。", exampleTh: "คำอธิบายของคุณครูเข้าใจง่ายมาก" },
      ko: { term: "선생님", thaiReading: "ซอน-แซง-นิม", example: "선생님께서 천천히 알려 주셨어요.", exampleTh: "คุณครูสอนให้อย่างใจเย็น" },
      zh: { term: "老师", thaiReading: "เหลา-ซือ", example: "老师耐心解答了问题。", exampleTh: "คุณครูตอบคำถามอย่างใจเย็น" },
      fr: { term: "Professeur", thaiReading: "โปร-เฟ-เซอร์", example: "Notre professeur parle clairement.", exampleTh: "อาจารย์ของเราพูดชัดเจนมาก" },
      es: { term: "Profesor", thaiReading: "โปร-เฟ-ซอร์", example: "El profesor explica con calma.", exampleTh: "คุณครูอธิบายอย่างใจเย็น" },
      de: { term: "Lehrer", thaiReading: "เล-เรอร์", example: "Der Lehrer hilft den Schülern.", exampleTh: "คุณครูช่วยเหลือนักเรียน" },
      th: { term: "คุณครู", thaiReading: "คุณ-ครู", example: "คุณครูอธิบายบทเรียนอย่างเป็นลำดับขั้นตอน", exampleTh: "คุณครูอธิบายบทเรียนอย่างเป็นลำดับขั้นตอน" },
    },
  },

  // 6. NATURE
  {
    key: "mountain", categoryId: "ls-cat-nature", emoji: "⛰️", meaningTh: "ภูเขา", meaningEn: "Mountain",
    langs: {
      en: { term: "Mountain", thaiReading: "เมา-เทิน", example: "Snow covered the mountain peak.", exampleTh: "หิมะปกคลุมยอดเขา" },
      ja: { term: "山", thaiReading: "ยะ-มะ", example: "週末に山へ登ります。", exampleTh: "สุดสัปดาห์จะไปปีนเขา" },
      ko: { term: "산", thaiReading: "ซัน", example: "아침 산 공기가 상쾌해요.", exampleTh: "อากาศบนเขาตอนเช้าสดชื่นมาก" },
      zh: { term: "山", thaiReading: "ซัน", example: "山上的风景真美。", exampleTh: "ทิวทัศน์บนภูเขาสวยจริง ๆ" },
      fr: { term: "Montagne", thaiReading: "มอง-ตาญ", example: "La montagne est calme en hiver.", exampleTh: "ภูเขาสงบมากในฤดูหนาว" },
      es: { term: "Montaña", thaiReading: "มอน-ตา-ญ่า", example: "Subimos a la montaña temprano.", exampleTh: "พวกเราขึ้นภูเขาตั้งแต่เช้า" },
      de: { term: "Berg", thaiReading: "แบร์ก", example: "Der Berg ist sehr hoch.", exampleTh: "ภูเขาลูกนี้สูงมาก" },
      th: { term: "ภูเขา", thaiReading: "ภู-เขา", example: "ยามเช้าบนยอดเขามีทะเลหมอกสวยงาม", exampleTh: "ยามเช้าบนยอดเขามีทะเลหมอกสวยงาม" },
    },
  },
  {
    key: "rainbow", categoryId: "ls-cat-nature", emoji: "🌈", meaningTh: "รุ้งกินน้ำ", meaningEn: "Rainbow",
    langs: {
      en: { term: "Rainbow", thaiReading: "เรน-โบว์", example: "A bright rainbow appeared after the rain.", exampleTh: "รุ้งกินน้ำปรากฏขึ้นหลังฝนตก" },
      ja: { term: "虹", thaiReading: "นิ-จิ", example: "空に大きな虹が出ています。", exampleTh: "มีรุ้งกินน้ำเส้นใหญ่บนท้องฟ้า" },
      ko: { term: "무지개", thaiReading: "มู-จี-แก", example: "비 온 뒤 무지개가 떴어요.", exampleTh: "รุ้งขึ้นหลังฝนตก" },
      zh: { term: "彩虹", thaiReading: "ไฉ่-หง", example: "雨后天空出现了彩虹。", exampleTh: "หลังฝนตกมีรุ้งกินน้ำบนท้องฟ้า" },
      fr: { term: "Arc-en-ciel", thaiReading: "อาร์ก-อ็อง-เซียล", example: "Regarde ce bel arc-en-ciel !", exampleTh: "ดูรุ้งกินน้ำสวย ๆ นั่นสิ" },
      es: { term: "Arcoíris", thaiReading: "อาร์-โก-อี-ริส", example: "Vimos un arcoíris en el cielo.", exampleTh: "พวกเราเห็นรุ้งกินน้ำบนฟ้า" },
      de: { term: "Regenbogen", thaiReading: "เร-เกิน-โบ-เกิน", example: "Ein Regenbogen leuchtet hell.", exampleTh: "รุ้งกินน้ำส่องแสงสดใส" },
      th: { term: "รุ้งกินน้ำ", thaiReading: "รุ้ง-กิน-น้ำ", example: "รุ้งกินน้ำเจ็ดสีพาดผ่านท้องฟ้าหลังฝนหยุด", exampleTh: "รุ้งกินน้ำเจ็ดสีพาดผ่านท้องฟ้าหลังฝนหยุด" },
    },
  },
  {
    key: "ocean", categoryId: "ls-cat-nature", emoji: "🌊", meaningTh: "มหาสมุทร / ทะเล", meaningEn: "Ocean",
    langs: {
      en: { term: "Ocean", thaiReading: "โอ-เชิน", example: "The ocean breeze feels cool today.", exampleTh: "ลมทะเลวันนี้เย็นสบาย" },
      ja: { term: "海", thaiReading: "อุ-มิ", example: "青い海がとてもきれいです。", exampleTh: "ทะเลสีฟ้าสวยงามมาก" },
      ko: { term: "바다", thaiReading: "บา-ดา", example: "여름에는 바다에 가고 싶어요.", exampleTh: "หน้าร้อนอยากไปเที่ยวทะเล" },
      zh: { term: "海洋", thaiReading: "ไห่-หยาง", example: "我们应该保护海洋生态。", exampleTh: "เราควรอนุรักษ์ระบบนิเวศทางทะเล" },
      fr: { term: "Océan", thaiReading: "โอ-เซ-อ็อง", example: "L'océan est immense.", exampleTh: "มหาสมุทรกว้างใหญ่ไพศาล" },
      es: { term: "Océano", thaiReading: "โอ-เซ-อา-โน", example: "El océano brilla al sol.", exampleTh: "มหาสมุทรส่องประกายใต้แสงแดด" },
      de: { term: "Ozean", thaiReading: "โอ-เซ-อาน", example: "Der Ozean ist tiefblau.", exampleTh: "มหาสมุทรมีสีน้ำเงินเข้ม" },
      th: { term: "มหาสมุทร", thaiReading: "มะ-หา-สะ-หมุด", example: "มหาสมุทรเป็นบ้านของสิ่งมีชีวิตหลากหลายสายพันธุ์", exampleTh: "มหาสมุทรเป็นบ้านของสิ่งมีชีวิตหลากหลายสายพันธุ์" },
    },
  },
  {
    key: "forest", categoryId: "ls-cat-nature", emoji: "🌲", meaningTh: "ป่าไม้", meaningEn: "Forest",
    langs: {
      en: { term: "Forest", thaiReading: "ฟอ-เรสต์", example: "Birds sing peacefully in the forest.", exampleTh: "นกร้องเพลงอย่างสงบในป่า" },
      ja: { term: "森", thaiReading: "โมะ-ริ", example: "森の中を歩くと落ち着きます。", exampleTh: "เดินเล่นในป่าแล้วรู้สึกสงบใจ" },
      ko: { term: "숲", thaiReading: "ซุป", example: "숲속 길이 조용하고 시원해요.", exampleTh: "ทางเดินในป่าเงียบสงบและเย็นสบาย" },
      zh: { term: "森林", thaiReading: "เซิน-หลิน", example: "这片森林空气清新。", exampleTh: "ป่าผืนนี้อากาศบริสุทธิ์มาก" },
      fr: { term: "Forêt", thaiReading: "โฟ-เร", example: "Nous marchons dans la forêt.", exampleTh: "พวกเราเดินเล่นในป่า" },
      es: { term: "Bosque", thaiReading: "บอส-เก", example: "El bosque está lleno de vida.", exampleTh: "ป่าเต็มไปด้วยชีวิตชีวา" },
      de: { term: "Wald", thaiReading: "วัลท์", example: "Im Wald ist es ruhig.", exampleTh: "ในป่าสงบมาก" },
      th: { term: "ป่าไม้", thaiReading: "ป่า-ไม้", example: "ป่าไม้ช่วยดูดซับก๊าซคาร์บอนและสร้างออกซิเจน", exampleTh: "ป่าไม้ช่วยดูดซับก๊าซคาร์บอนและสร้างออกซิเจน" },
    },
  },

  // 7. SCHOOL
  {
    key: "library", categoryId: "ls-cat-school", emoji: "🏛️", meaningTh: "ห้องสมุด", meaningEn: "Library",
    langs: {
      en: { term: "Library", thaiReading: "ไล-เบรอะ-รี", example: "Let's study in the library.", exampleTh: "ไปอ่านหนังสือที่ห้องสมุดกันเถอะ" },
      ja: { term: "図書館", thaiReading: "โท-โช-กัง", example: "図書館で本を借りました。", exampleTh: "ยืมหนังสือที่ห้องสมุดแล้ว" },
      ko: { term: "도서관", thaiReading: "โด-ซอ-กวัน", example: "도서관은 조용해서 좋아요.", exampleTh: "ห้องสมุดเงียบดีมาก" },
      zh: { term: "图书馆", thaiReading: "ถู-ซู-ก่วน", example: "我下午去图书馆复习。", exampleTh: "ตอนบ่ายฉันจะไปทบทวนที่ห้องสมุด" },
      fr: { term: "Bibliothèque", thaiReading: "บี-บลี-โอ-แต็ก", example: "La bibliothèque ouvre à huit heures.", exampleTh: "ห้องสมุดเปิดแปดโมง" },
      es: { term: "Biblioteca", thaiReading: "บิ-บลิ-โอ-เต-กา", example: "Estudio en la biblioteca.", exampleTh: "ฉันเรียนหนังสือที่ห้องสมุด" },
      de: { term: "Bibliothek", thaiReading: "บี-บลี-โอ-เทค", example: "Die Bibliothek hat viele Bücher.", exampleTh: "ห้องสมุดมีหนังสือเยอะมาก" },
      th: { term: "ห้องสมุด", thaiReading: "ห้อง-สะ-หมุด", example: "ห้องสมุดเป็นแหล่งเรียนรู้ที่เงียบสงบ", exampleTh: "ห้องสมุดเป็นแหล่งเรียนรู้ที่เงียบสงบ" },
    },
  },
  {
    key: "notebook", categoryId: "ls-cat-school", emoji: "📓", meaningTh: "สมุดบันทึก", meaningEn: "Notebook",
    langs: {
      en: { term: "Notebook", thaiReading: "โน้ต-บุ๊ก", example: "Write new words in your notebook.", exampleTh: "จดคำศัพท์ใหม่ลงในสมุดบันทึก" },
      ja: { term: "ノート", thaiReading: "โน-โตะ", example: "ノートにメモを取りました。", exampleTh: "จดบันทึกไว้ในสมุดแล้ว" },
      ko: { term: "공책", thaiReading: "คง-แชก", example: "공책에 예문을 적으세요.", exampleTh: "จดประโยคตัวอย่างลงสมุดนะ" },
      zh: { term: "笔记本", thaiReading: "ปี่-จี้-เปิ่น", example: "请打开你的笔记本。", exampleTh: "กรุณาเปิดสมุดบันทึกของคุณ" },
      fr: { term: "Cahier", thaiReading: "กา-เย", example: "J'écris dans mon cahier.", exampleTh: "ฉันเขียนลงในสมุด" },
      es: { term: "Cuaderno", thaiReading: "กวา-เดร์-โน", example: "Guardo el cuaderno en la mochila.", exampleTh: "ฉันเก็บสมุดไว้ในเป้" },
      de: { term: "Heft", thaiReading: "เฮฟท์", example: "Mein Heft ist fast voll.", exampleTh: "สมุดของฉันใกล้เต็มแล้ว" },
      th: { term: "สมุดบันทึก", thaiReading: "สะ-หมุด-บัน-ทึก", example: "การจดสรุปลงสมุดบันทึกช่วยให้จำได้นานขึ้น", exampleTh: "การจดสรุปลงสมุดบันทึกช่วยให้จำได้นานขึ้น" },
    },
  },
  {
    key: "dictionary", categoryId: "ls-cat-school", emoji: "📖", meaningTh: "พจนานุกรม", meaningEn: "Dictionary",
    langs: {
      en: { term: "Dictionary", thaiReading: "ดิก-ชัน-นะ-รี", example: "Check the pronunciation in the dictionary.", exampleTh: "ตรวจคำอ่านได้ในพจนานุกรม" },
      ja: { term: "辞書", thaiReading: "จิ-โช", example: "辞書で意味を調べました。", exampleTh: "ค้นความหมายจากพจนานุกรมแล้ว" },
      ko: { term: "사전", thaiReading: "ซา-จอน", example: "사전에서 단어를 찾아봤어요.", exampleTh: "ค้นหาคำศัพท์ในพจนานุกรมแล้ว" },
      zh: { term: "词典", thaiReading: "ฉือ-เตี่ยน", example: "这本词典非常实用。", exampleTh: "พจนานุกรมเล่มนี้ใช้ดีมาก" },
      fr: { term: "Dictionnaire", thaiReading: "ดิก-ซี-โอ-แนร์", example: "Consulte le dictionnaire.", exampleTh: "เปิดดูพจนานุกรมสิ" },
      es: { term: "Diccionario", thaiReading: "ดิก-ซิ-โอ-นา-ริ-โอ", example: "Uso el diccionario cada día.", exampleTh: "ฉันใช้พจนานุกรมทุกวัน" },
      de: { term: "Wörterbuch", thaiReading: "เวิร์ท-เทอร์-บุค", example: "Das Wörterbuch hilft beim Lesen.", exampleTh: "พจนานุกรมช่วยเวลาอ่านได้ดี" },
      th: { term: "พจนานุกรม", thaiReading: "พด-จะ-นา-นุ-กรม", example: "เปิดพจนานุกรมเพื่อตรวจสอบความหมายที่ถูกต้อง", exampleTh: "เปิดพจนานุกรมเพื่อตรวจสอบความหมายที่ถูกต้อง" },
    },
  },
  {
    key: "exam", categoryId: "ls-cat-school", emoji: "📝", meaningTh: "การสอบ", meaningEn: "Exam",
    langs: {
      en: { term: "Exam", thaiReading: "อิก-แซม", example: "She passed the final exam with pride.", exampleTh: "เธอสอบปลายภาคผ่านอย่างภาคภูมิใจ" },
      ja: { term: "試験", thaiReading: "ชิ-เค็ง", example: "来週、大切な試験があります。", exampleTh: "สัปดาห์หน้ามีการสอบสำคัญ" },
      ko: { term: "시험", thaiReading: "ชี-ฮอม", example: "시험 준비가 잘 되고 있어요.", exampleTh: "เตรียมสอบไปได้ด้วยดีเลย" },
      zh: { term: "考试", thaiReading: "เข่า-ซื่อ", example: "祝你考试顺利。", exampleTh: "ขอให้สอบผ่านอย่างราบรื่นนะ" },
      fr: { term: "Examen", thaiReading: "เอ็ก-ซา-แมง", example: "L'examen commence à dix heures.", exampleTh: "การสอบเริ่มสิบโมง" },
      es: { term: "Examen", thaiReading: "เอก-ซา-เมน", example: "Repasamos para el examen.", exampleTh: "พวกเราทบทวนเพื่อเตรียมสอบ" },
      de: { term: "Prüfung", thaiReading: "พรือ-ฟุง", example: "Die Prüfung lief sehr gut.", exampleTh: "การสอบเป็นไปได้ด้วยดีมาก" },
      th: { term: "การสอบ", thaiReading: "กาน-สอบ", example: "ทบทวนสม่ำเสมอช่วยให้มั่นใจในวันสอบ", exampleTh: "ทบทวนสม่ำเสมอช่วยให้มั่นใจในวันสอบ" },
    },
  },

  // 8. TECHNOLOGY
  {
    key: "laptop", categoryId: "ls-cat-technology", emoji: "💻", meaningTh: "โน้ตบุ๊ก / แล็ปท็อป", meaningEn: "Laptop",
    langs: {
      en: { term: "Laptop", thaiReading: "แล็ป-ท็อป", example: "I carry my laptop to every class.", exampleTh: "ฉันพกแล็ปท็อปไปเรียนทุกวิชา" },
      ja: { term: "ノートパソコン", thaiReading: "โน-โตะ-ปะ-โซะ-กง", example: "ノートパソコンで作業します。", exampleTh: "ทำงานด้วยแล็ปท็อป" },
      ko: { term: "노트북", thaiReading: "โน-ทือ-บุก", example: "노트북 배터리가 충분해요.", exampleTh: "แบตเตอรี่โน้ตบุ๊กยังเหลือเพียงพอ" },
      zh: { term: "笔记本电脑", thaiReading: "ปี่-จี้-เปิ่น เตี้ยน-เหน่า", example: "这台笔记本电脑很轻。", exampleTh: "แล็ปท็อปเครื่องนี้เบามาก" },
      fr: { term: "Ordinateur portable", thaiReading: "ออร์-ดิ-นา-เตอร์ ปอร์-ตา-เบิล", example: "Mon ordinateur est chargé.", exampleTh: "คอมพิวเตอร์ฉันชาร์จเต็มแล้ว" },
      es: { term: "Portátil", thaiReading: "ปอร์-ตา-ติล", example: "Trabajo con mi portátil.", exampleTh: "ฉันทำงานด้วยแล็ปท็อป" },
      de: { term: "Laptop", thaiReading: "แล็ป-ท็อป", example: "Der Laptop startet schnell.", exampleTh: "แล็ปท็อปเปิดเครื่องเร็วมาก" },
      th: { term: "แล็ปท็อป", thaiReading: "แล็ป-ท็อป", example: "แล็ปท็อปช่วยให้เรียนรู้ได้จากทุกที่", exampleTh: "แล็ปท็อปช่วยให้เรียนรู้ได้จากทุกที่" },
    },
  },
  {
    key: "headphones", categoryId: "ls-cat-technology", emoji: "🎧", meaningTh: "หูฟัง", meaningEn: "Headphones",
    langs: {
      en: { term: "Headphones", thaiReading: "เฮด-โฟนส์", example: "Put on your headphones for Audio Only mode.", exampleTh: "ใส่หูฟังเพื่อฝึกโหมดฟังอย่างเดียว" },
      ja: { term: "ヘッドホン", thaiReading: "เฮด-โดะ-ฮง", example: "ヘッドホンで音声を聞きます。", exampleTh: "ฟังเสียงผ่านหูฟัง" },
      ko: { term: "헤드폰", thaiReading: "เฮ-ดือ-พน", example: "헤드폰을 쓰고 발음을 들어요.", exampleTh: "ใส่หูฟังแล้วฝึกฟังเสียงออกเสียง" },
      zh: { term: "耳机", thaiReading: "เอ่อร์-จี", example: "戴上耳机练习听力。", exampleTh: "ใส่หูฟังเพื่อฝึกการฟัง" },
      fr: { term: "Casque audio", thaiReading: "กัสก์ โอ-ดิ-โอ", example: "Le casque a un son clair.", exampleTh: "หูฟังให้เสียงคมชัดมาก" },
      es: { term: "Auriculares", thaiReading: "เอา-ริ-คู-ลา-เรส", example: "Uso auriculares para estudiar.", exampleTh: "ฉันใส่หูฟังตอนเรียน" },
      de: { term: "Kopfhörer", thaiReading: "ค็อพฟ์-เฮอ-เรอร์", example: "Die Kopfhörer sind bequem.", exampleTh: "หูฟังใส่สบายมาก" },
      th: { term: "หูฟัง", thaiReading: "หู-ฟัง", example: "ใส่หูฟังจะช่วยให้ได้ยินสำเนียงชัดเจนขึ้น", exampleTh: "ใส่หูฟังจะช่วยให้ได้ยินสำเนียงชัดเจนขึ้น" },
    },
  },
  {
    key: "cloud", categoryId: "ls-cat-technology", emoji: "☁️", meaningTh: "คลาวด์ / พื้นที่เก็บข้อมูลออนไลน์", meaningEn: "Cloud Storage",
    langs: {
      en: { term: "Cloud", thaiReading: "คลาวด์", example: "Your notes sync safely to the cloud.", exampleTh: "บันทึกของคุณซิงค์บนคลาวด์อย่างปลอดภัย" },
      ja: { term: "クラウド", thaiReading: "คุ-รา-อุ-โดะ", example: "データをクラウドに保存します。", exampleTh: "บันทึกข้อมูลไว้บนคลาวด์" },
      ko: { term: "클라우드", thaiReading: "คือล-รา-อู-ดือ", example: "클라우드에 자동으로 백업돼요.", exampleTh: "สำรองข้อมูลบนคลาวด์อัตโนมัติ" },
      zh: { term: "云端", thaiReading: "อวิ๋น-ตวน", example: "文件已同步到云端。", exampleTh: "ไฟล์ซิงค์ไปยังคลาวด์เรียบร้อยแล้ว" },
      fr: { term: "Nuage", thaiReading: "นู-อาช", example: "Les fichiers sont sauvegardés dans le cloud.", exampleTh: "ไฟล์ถูกสำรองไว้บนคลาวด์" },
      es: { term: "Nube", thaiReading: "นู-เบ", example: "Guardo todo en la nube.", exampleTh: "ฉันเก็บข้อมูลทั้งหมดบนคลาวด์" },
      de: { term: "Cloud", thaiReading: "คลาวด์", example: "Alles wird in der Cloud gesichert.", exampleTh: "ข้อมูลทั้งหมดเก็บไว้บนคลาวด์" },
      th: { term: "คลาวด์", thaiReading: "คลาวด์", example: "ระบบคลาวด์ช่วยให้เปิดงานต่อได้จากหลายอุปกรณ์", exampleTh: "ระบบคลาวด์ช่วยให้เปิดงานต่อได้จากหลายอุปกรณ์" },
    },
  },
  {
    key: "camera", categoryId: "ls-cat-technology", emoji: "📷", meaningTh: "กล้องถ่ายรูป", meaningEn: "Camera",
    langs: {
      en: { term: "Camera", thaiReading: "แคม-เมอ-รา", example: "This camera takes sharp photos.", exampleTh: "กล้องนี้ถ่ายภาพได้คมชัดมาก" },
      ja: { term: "カメラ", thaiReading: "คะ-เมะ-ระ", example: "旅行にカメラを持っていきます。", exampleTh: "พกกล้องไปเที่ยวด้วย" },
      ko: { term: "카메라", thaiReading: "คา-เม-รา", example: "카메라 화질이 정말 좋아요.", exampleTh: "ความคมชัดของกล้องดีมาก" },
      zh: { term: "相机", thaiReading: "เซี่ยง-จี", example: "我用相机记录风景。", exampleTh: "ฉันใช้กล้องเก็บภาพทิวทัศน์" },
      fr: { term: "Appareil photo", thaiReading: "อัป-ปา-เรย์ โฟ-โต", example: "Mon appareil photo est prêt.", exampleTh: "กล้องของฉันพร้อมแล้ว" },
      es: { term: "Cámara", thaiReading: "กา-มา-รา", example: "La cámara captura buenos detalles.", exampleTh: "กล้องเก็บรายละเอียดได้ดี" },
      de: { term: "Kamera", thaiReading: "คา-เม-รา", example: "Die Kamera liegt im Rucksack.", exampleTh: "กล้องอยู่ในกระเป๋าเป้" },
      th: { term: "กล้องถ่ายรูป", thaiReading: "กล้อง-ถ่าย-รูป", example: "พกกล้องถ่ายรูปเก็บความทรงจำระหว่างเดินทาง", exampleTh: "พกกล้องถ่ายรูปเก็บความทรงจำระหว่างเดินทาง" },
    },
  },

  // 9. SPORTS
  {
    key: "football", categoryId: "ls-cat-sports", emoji: "⚽", meaningTh: "ฟุตบอล", meaningEn: "Football / Soccer",
    langs: {
      en: { term: "Football", thaiReading: "ฟุต-บอล", example: "They play football every Saturday.", exampleTh: "พวกเขาเล่นฟุตบอลทุกวันเสาร์" },
      ja: { term: "サッカー", thaiReading: "ซัก-กา", example: "週末にサッカーをします。", exampleTh: "วันหยุดสุดสัปดาห์เล่นฟุตบอล" },
      ko: { term: "축구", thaiReading: "ชุก-กู", example: "친구들과 축구를 했어요.", exampleTh: "เล่นฟุตบอลกับเพื่อน ๆ มา" },
      zh: { term: "足球", thaiReading: "จู๋-ฉิว", example: "他很喜欢踢足球。", exampleTh: "เขาชอบเตะฟุตบอลมาก" },
      fr: { term: "Football", thaiReading: "ฟุต-บอล", example: "Le match de football est passionnant.", exampleTh: "เกมฟุตบอลน่าตื่นเต้นมาก" },
      es: { term: "Fútbol", thaiReading: "ฟุต-บอล", example: "Jugamos al fútbol en equipo.", exampleTh: "พวกเราเล่นฟุตบอลเป็นทีม" },
      de: { term: "Fußball", thaiReading: "ฟุส-บัล", example: "Fußball ist in Deutschland beliebt.", exampleTh: "ฟุตบอลเป็นที่นิยมมากในเยอรมนี" },
      th: { term: "ฟุตบอล", thaiReading: "ฟุต-บอล", example: "ฟุตบอลเป็นกีฬาที่ฝึกการทำงานเป็นทีม", exampleTh: "ฟุตบอลเป็นกีฬาที่ฝึกการทำงานเป็นทีม" },
    },
  },
  {
    key: "badminton", categoryId: "ls-cat-sports", emoji: "🏸", meaningTh: "แบดมินตัน", meaningEn: "Badminton",
    langs: {
      en: { term: "Badminton", thaiReading: "แบด-มิน-เทิน", example: "Badminton improves speed and reflexes.", exampleTh: "แบดมินตันช่วยฝึกความไวและปฏิกิริยา" },
      ja: { term: "バドミントン", thaiReading: "บะ-โดะ-มิน-ตง", example: "体育館でバドミントンをします。", exampleTh: "เล่นแบดมินตันที่โรงยิม" },
      ko: { term: "배드민턴", thaiReading: "แบ-ดือ-มิน-ทอน", example: "저녁에 배드민턴을 쳤어요.", exampleTh: "ตอนเย็นไปตีแบดมินตันมา" },
      zh: { term: "羽毛球", thaiReading: "อวี่-เหมา-ฉิว", example: "我们常一起打羽毛球。", exampleTh: "พวกเราชอบตีแบดมินตันด้วยกัน" },
      fr: { term: "Badminton", thaiReading: "แบด-มิน-ต็อง", example: "Le badminton est très rapide.", exampleTh: "แบดมินตันเป็นกีฬาที่เร็วมาก" },
      es: { term: "Bádminton", thaiReading: "บัด-มิน-ตอน", example: "Jugamos bádminton el domingo.", exampleTh: "พวกเราเล่นแบดมินตันวันอาทิตย์" },
      de: { term: "Badminton", thaiReading: "แบด-มิน-ทัน", example: "Badminton macht großen Spaß.", exampleTh: "แบดมินตันสนุกมาก" },
      th: { term: "แบดมินตัน", thaiReading: "แบด-มิน-ตัน", example: "ช่วงเย็นคนนิยมออกมาตีแบดมินตันเพื่อสุขภาพ", exampleTh: "ช่วงเย็นคนนิยมออกมาตีแบดมินตันเพื่อสุขภาพ" },
    },
  },
  {
    key: "swimming", categoryId: "ls-cat-sports", emoji: "🏊", meaningTh: "ว่ายน้ำ", meaningEn: "Swimming",
    langs: {
      en: { term: "Swimming", thaiReading: "สวิม-มิง", example: "Swimming is a gentle full-body workout.", exampleTh: "ว่ายน้ำเป็นการออกกำลังกายทั้งตัวที่ดี" },
      ja: { term: "水泳", thaiReading: "ซุย-เอ", example: "週に二回、水泳に通っています。", exampleTh: "ไปว่ายน้ำสัปดาห์ละสองครั้ง" },
      ko: { term: "수영", thaiReading: "ซู-ยอง", example: "수영은 건강에 정말 좋아요.", exampleTh: "ว่ายน้ำดีต่อสุขภาพมาก" },
      zh: { term: "游泳", thaiReading: "โหยว-หย่ง", example: "夏天游泳非常凉快。", exampleTh: "หน้าร้อนว่ายน้ำเย็นสบายมาก" },
      fr: { term: "Natation", thaiReading: "นา-ตา-ซิ-ยง", example: "La natation renforce le dos.", exampleTh: "ว่ายน้ำช่วยเสริมความแข็งแรงหลัง" },
      es: { term: "Natación", thaiReading: "นา-ตา-ซิ-ออน", example: "Practico natación los martes.", exampleTh: "ฉันฝึกว่ายน้ำทุกวันอังคาร" },
      de: { term: "Schwimmen", thaiReading: "ชวิม-เมิน", example: "Schwimmen trainiert alle Muskeln.", exampleTh: "ว่ายน้ำช่วยฝึกกล้ามเนื้อทุกส่วน" },
      th: { term: "ว่ายน้ำ", thaiReading: "ว่าย-น้ำ", example: "การว่ายน้ำช่วยให้ร่างกายแข็งแรงและสดชื่น", exampleTh: "การว่ายน้ำช่วยให้ร่างกายแข็งแรงและสดชื่น" },
    },
  },
  {
    key: "running", categoryId: "ls-cat-sports", emoji: "🏃", meaningTh: "วิ่ง", meaningEn: "Running",
    langs: {
      en: { term: "Running", thaiReading: "รัน-นิง", example: "Morning running boosts your energy.", exampleTh: "การวิ่งตอนเช้าช่วยเพิ่มพลัง" },
      ja: { term: "ランニング", thaiReading: "รัน-นิน-กุ", example: "毎朝ランニングをしています。", exampleTh: "วิ่งออกกำลังกายทุกเช้า" },
      ko: { term: "달리기", thaiReading: "ดัล-รี-กี", example: "아침 달리기가 상쾌해요.", exampleTh: "การวิ่งตอนเช้าสดชื่นมาก" },
      zh: { term: "跑步", thaiReading: "เผ่า-ปู้", example: "每天跑步半小时。", exampleTh: "วิ่งทุกวันวันละครึ่งชั่วโมง" },
      fr: { term: "Course à pied", thaiReading: "กูร์ส อา ปี-เอ", example: "La course améliore l'endurance.", exampleTh: "การวิ่งช่วยเพิ่มความอึด" },
      es: { term: "Correr", thaiReading: "กอร์-เรร์", example: "Me gusta correr en el parque.", exampleTh: "ฉันชอบวิ่งในสวนสาธารณะ" },
      de: { term: "Laufen", thaiReading: "เลา-เฟิน", example: "Laufen am Morgen macht wach.", exampleTh: "การวิ่งตอนเช้าช่วยให้สดชื่น" },
      th: { term: "วิ่ง", thaiReading: "วิ่ง", example: "ออกไปวิ่งที่สวนสาธารณะทุกเช้าเพื่อสุขภาพที่ดี", exampleTh: "ออกไปวิ่งที่สวนสาธารณะทุกเช้าเพื่อสุขภาพที่ดี" },
    },
  },

  // 10. TRAVEL
  {
    key: "airport", categoryId: "ls-cat-travel", emoji: "🛫", meaningTh: "สนามบิน", meaningEn: "Airport",
    langs: {
      en: { term: "Airport", thaiReading: "แอร์-พอร์ต", example: "Arrive at the airport two hours early.", exampleTh: "ไปถึงสนามบินก่อนเวลาสองชั่วโมง" },
      ja: { term: "空港", thaiReading: "คู-โก", example: "空港まで電車で行きます。", exampleTh: "เดินทางไปสนามบินด้วยรถไฟ" },
      ko: { term: "공항", thaiReading: "คง-ฮัง", example: "공항 버스를 타고 이동했어요.", exampleTh: "นั่งรถบัสสนามบินเดินทางไป" },
      zh: { term: "机场", thaiReading: "จี-ฉ่าง", example: "我们提前两小时到机场。", exampleTh: "พวกเราไปถึงสนามบินก่อนสองชั่วโมง" },
      fr: { term: "Aéroport", thaiReading: "อา-เอ-โร-ปอร์", example: "L'aéroport est à vingt minutes.", exampleTh: "สนามบินอยู่ห่างออกไปยี่สิบนาที" },
      es: { term: "Aeropuerto", thaiReading: "อา-เอ-โร-ปวยร์-โต", example: "Llegamos al aeropuerto a tiempo.", exampleTh: "พวกเรามาถึงสนามบินตรงเวลา" },
      de: { term: "Flughafen", thaiReading: "ฟลูค-ฮา-เฟิน", example: "Der Flughafen ist sehr modern.", exampleTh: "สนามบินทันสมัยมาก" },
      th: { term: "สนามบิน", thaiReading: "สะ-หนาม-บิน", example: "ควรเผื่อเวลาเดินทางไปยังสนามบินล่วงหน้า", exampleTh: "ควรเผื่อเวลาเดินทางไปยังสนามบินล่วงหน้า" },
    },
  },
  {
    key: "passport", categoryId: "ls-cat-travel", emoji: "🛂", meaningTh: "หนังสือเดินทาง / พาสปอร์ต", meaningEn: "Passport",
    langs: {
      en: { term: "Passport", thaiReading: "พาส-พอร์ต", example: "Keep your passport safe when traveling.", exampleTh: "เก็บรักษาหนังสือเดินทางให้ปลอดภัย" },
      ja: { term: "パスポート", thaiReading: "ปะ-ซุ-โป-โตะ", example: "パスポートを見せてください。", exampleTh: "กรุณาแสดงพาสปอร์ตครับ/ค่ะ" },
      ko: { term: "여권", thaiReading: "ยอ-กวอน", example: "출국 전에 여권을 확인하세요.", exampleTh: "ตรวจเช็กพาสปอร์ตก่อนออกเดินทาง" },
      zh: { term: "护照", thaiReading: "ฮู่-เจ้า", example: "请随身携带护照。", exampleTh: "กรุณาพกหนังสือเดินทางติดตัวไว้" },
      fr: { term: "Passeport", thaiReading: "ปัส-ปอร์", example: "Votre passeport est valide.", exampleTh: "หนังสือเดินทางของคุณยังไม่หมดอายุ" },
      es: { term: "Pasaporte", thaiReading: "ปา-ซา-ปอร์-เต", example: "Guarda bien tu pasaporte.", exampleTh: "เก็บรักษาพาสปอร์ตของคุณให้ดี" },
      de: { term: "Reisepass", thaiReading: "ไร-เซอ-พัส", example: "Bitte zeigen Sie den Reisepass.", exampleTh: "กรุณาแสดงหนังสือเดินทางครับ/ค่ะ" },
      th: { term: "หนังสือเดินทาง", thaiReading: "หนัง-สือ-เดิน-ทาง", example: "ตรวจสอบวันหมดอายุของหนังสือเดินทางก่อนจองตั๋ว", exampleTh: "ตรวจสอบวันหมดอายุของหนังสือเดินทางก่อนจองตั๋ว" },
    },
  },
  {
    key: "train", categoryId: "ls-cat-travel", emoji: "🚄", meaningTh: "รถไฟ", meaningEn: "Train",
    langs: {
      en: { term: "Train", thaiReading: "เทรน", example: "The high-speed train departs on time.", exampleTh: "รถไฟความเร็วสูงออกตรงเวลา" },
      ja: { term: "電車", thaiReading: "เด็น-ชะ", example: "次の電車は五分後に来ます。", exampleTh: "รถไฟขบวนถัดไปมาในอีกห้านาที" },
      ko: { term: "기차", thaiReading: "คี-ชา", example: "기차 여행은 정말 즐거워요.", exampleTh: "การเดินทางด้วยรถไฟสนุกมาก" },
      zh: { term: "火车", thaiReading: "หั่ว-เชอ", example: "坐火车去看风景。", exampleTh: "นั่งรถไฟออกไปชมวิวกัน" },
      fr: { term: "Train", thaiReading: "แตรง", example: "Le train arrive à quai.", exampleTh: "รถไฟกำลังเข้าชานชาลา" },
      es: { term: "Tren", thaiReading: "เทรน", example: "El tren sale a las ocho.", exampleTh: "รถไฟออกเวลาแปดโมง" },
      de: { term: "Zug", thaiReading: "ซูก", example: "Der Zug fährt pünktlich ab.", exampleTh: "รถไฟออกตรงเวลามาก" },
      th: { term: "รถไฟ", thaiReading: "รด-ไฟ", example: "การนั่งรถไฟช่วยให้ได้ชมทิวทัศน์ระหว่างทาง", exampleTh: "การนั่งรถไฟช่วยให้ได้ชมทิวทัศน์ระหว่างทาง" },
    },
  },
  {
    key: "hotel", categoryId: "ls-cat-travel", emoji: "🏨", meaningTh: "โรงแรม", meaningEn: "Hotel",
    langs: {
      en: { term: "Hotel", thaiReading: "โฮ-เทล", example: "The hotel is near the station.", exampleTh: "โรงแรมอยู่ใกล้สถานีรถไฟ" },
      ja: { term: "ホテル", thaiReading: "โฮะ-เตะ-รุ", example: "駅の近くのホテルを予約しました。", exampleTh: "จองโรงแรมใกล้สถานีไว้แล้ว" },
      ko: { term: "호텔", thaiReading: "โฮ-เทล", example: "호텔 체크인은 오후 세 시예요.", exampleTh: "เช็กอินโรงแรมบ่ายสามโมง" },
      zh: { term: "酒店", thaiReading: "จิ่ว-เตี้ยน", example: "这家酒店环境很好。", exampleTh: "โรงแรมนี้บรรยากาศดีมาก" },
      fr: { term: "Hôtel", thaiReading: "โอ-แตล", example: "L'hôtel est très confortable.", exampleTh: "โรงแรมสะดวกสบายมาก" },
      es: { term: "Hotel", thaiReading: "โอ-เตล", example: "El hotel tiene buena vista.", exampleTh: "โรงแรมนี้วิวสวยมาก" },
      de: { term: "Hotel", thaiReading: "โฮ-เทล", example: "Das Hotel liegt im Zentrum.", exampleTh: "โรงแรมตั้งอยู่ใจกลางเมือง" },
      th: { term: "โรงแรม", thaiReading: "โรง-แรม", example: "โรงแรมแห่งนี้เดินทางสะดวกและใกล้แหล่งอาหาร", exampleTh: "โรงแรมแห่งนี้เดินทางสะดวกและใกล้แหล่งอาหาร" },
    },
  },
];

interface PackConcept {
  key: string;
  emoji: string;
  level: StudioLevelCode;
  meaningTh: string;
  meaningEn: string;
  langs: Record<LangCode, [string, string]>;
}

const EXPANSION_MIGRATION_ID = "v2_19cats_100plus_pack_2026_12";

function buildContextualExample(
  lang: LangCode,
  term: string,
  meaningTh: string,
  catNameEn: string,
  catNameTh: string,
  level: StudioLevelCode
): { sentence: string; meaningTh: string } {
  const isAdvanced = level === "B2" || level === "C1";
  switch (lang) {
    case "en":
      return {
        sentence: isAdvanced
          ? `Understanding "${term}" is essential when discussing ${catNameEn.toLowerCase()} in depth.`
          : `Today we practice the word "${term}" in the ${catNameEn.toLowerCase()} category.`,
        meaningTh: isAdvanced
          ? `การเข้าใจคำว่า "${meaningTh}" เป็นสิ่งสำคัญเมื่อพูดถึงหัวข้อ${catNameTh}เชิงลึก`
          : `วันนี้เราฝึกฟังและออกเสียงคำว่า "${meaningTh}" ในหมวด${catNameTh}`,
      };
    case "ja":
      return {
        sentence: isAdvanced
          ? `「${term}」は${catNameEn}の専門的な会話でよく使われます。`
          : `今日は「${term}」という発音を練習します。`,
        meaningTh: isAdvanced
          ? `คำว่า "${meaningTh}" มักใช้ในบทสนทนาระดับสูงเกี่ยวกับ${catNameTh}`
          : `วันนี้เราฝึกฟังการออกเสียงคำว่า "${meaningTh}"`,
      };
    case "ko":
      return {
        sentence: isAdvanced
          ? `“${term}” 표현은 심화 대화에서 매우 중요합니다.`
          : `오늘 연습할 단어는 “${term}”입니다.`,
        meaningTh: isAdvanced
          ? `คำว่า "${meaningTh}" มีความสำคัญมากในการสนทนาระดับสูง`
          : `คำศัพท์ที่ฝึกวันนี้คือ "${meaningTh}"`,
      };
    case "zh":
      return {
        sentence: isAdvanced
          ? `在深入讨论时，“${term}”是一个非常关键的词汇。`
          : `今天我们来学习“${term}”这个词。`,
        meaningTh: isAdvanced
          ? `เมื่อสนทนาเชิงลึก คำว่า "${meaningTh}" เป็นคำศัพท์สำคัญมาก`
          : `วันนี้เรามาเรียนรู้คำว่า "${meaningTh}"`,
      };
    case "fr":
      return {
        sentence: isAdvanced
          ? `Le terme « ${term} » est essentiel pour approfondir le thème ${catNameEn.toLowerCase()}.`
          : `Aujourd'hui, nous écoutons le mot « ${term} ».`,
        meaningTh: isAdvanced
          ? `คำว่า "${meaningTh}" จำเป็นมากเมื่อพูดคุยเรื่อง${catNameTh}เชิงลึก`
          : `วันนี้เราฝึกฟังคำว่า "${meaningTh}"`,
      };
    case "es":
      return {
        sentence: isAdvanced
          ? `El término "${term}" es clave para conversar sobre ${catNameEn.toLowerCase()} con precisión.`
          : `Hoy practicamos la pronunciación de "${term}".`,
        meaningTh: isAdvanced
          ? `คำว่า "${meaningTh}" เป็นคำสำคัญในการสนทนาเกี่ยวกับ${catNameTh}อย่างแม่นยำ`
          : `วันนี้เราฝึกออกเสียงคำว่า "${meaningTh}"`,
      };
    case "de":
      return {
        sentence: isAdvanced
          ? `Der Begriff „${term}“ ist in anspruchsvollen Gesprächen besonders wichtig.`
          : `Heute üben wir die Aussprache von „${term}“.`,
        meaningTh: isAdvanced
          ? `คำว่า "${meaningTh}" สำคัญมากในการสนทนาระดับสูง`
          : `วันนี้เราฝึกการออกเสียงคำว่า "${meaningTh}"`,
      };
    case "th":
    default:
      return {
        sentence: isAdvanced
          ? `คำว่า "${term}" ใช้สื่อความหมายเชิงลึกในหมวด${catNameTh}`
          : `ฝึกฟังและออกเสียงคำว่า "${term}" ให้ชัดเจน`,
        meaningTh: isAdvanced
          ? `คำว่า "${meaningTh}" ใช้สื่อความหมายเชิงลึกในหมวด${catNameTh}`
          : `ฝึกฟังและออกเสียงคำว่า "${meaningTh}" ให้ชัดเจน`,
      };
  }
}

export function syncListeningStudioSeed(db: DatabaseSync): void {
  const catCount = (
    db.prepare(`SELECT COUNT(*) as c FROM listening_studio_categories`).get() as { c: number }
  ).c;

  const insertCat = db.prepare(
    `INSERT OR IGNORE INTO listening_studio_categories (id, slug, name_th, name_en, description_th, emoji, theme_color, sort_order)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  );
  const insertWord = db.prepare(
    `INSERT OR IGNORE INTO listening_studio_words (id, category_id, language_code, level_code, term, thai_reading, meaning_th, meaning_en, visual_emoji, image_url, example_sentence, example_meaning_th)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, ?, ?)`
  );

  // Initial starter seed when DB is brand new
  if (catCount === 0) {
    db.exec("BEGIN TRANSACTION");
    try {
      for (const cat of SEED_STUDIO_CATEGORIES) {
        insertCat.run(cat.id, cat.slug, cat.nameTh, cat.nameEn, cat.descTh, cat.emoji, cat.color, cat.sortOrder);
      }
      for (const concept of SEED_STUDIO_CONCEPTS) {
        for (const [langCode, tuple] of Object.entries(concept.langs)) {
          const wordId = `ls-w-${concept.key}-${langCode}`;
          insertWord.run(
            wordId,
            concept.categoryId,
            langCode,
            "A1",
            tuple.term,
            tuple.thaiReading,
            concept.meaningTh,
            concept.meaningEn,
            concept.emoji,
            tuple.example || "",
            tuple.exampleTh || ""
          );
        }
      }
      db.exec("COMMIT");
    } catch (err) {
      db.exec("ROLLBACK");
      throw err;
    }
  }

  // Safe additive expansion migration: inserts all 9 new categories + 19 x 100 x 8 = 15,200 curated words ONCE
  const migrationDone = db
    .prepare(`SELECT id FROM listening_studio_migrations WHERE id = ?`)
    .get(EXPANSION_MIGRATION_ID);

  if (migrationDone) return;

  const dataDir = path.join(process.cwd(), "src", "lib", "listening-studio", "data");
  if (!fs.existsSync(dataDir)) return;

  // Build duplicate-guard map of existing (category_id|lang|term_lower)
  const existingRows = db
    .prepare(`SELECT category_id, language_code, LOWER(TRIM(term)) as t FROM listening_studio_words`)
    .all() as Array<{ category_id: string; language_code: string; t: string }>;
  const existingSet = new Set(existingRows.map((r) => `${r.category_id}|${r.language_code}|${r.t}`));

  const langs: LangCode[] = ["en", "ja", "ko", "zh", "fr", "es", "de", "th"];

  db.exec("BEGIN TRANSACTION");
  try {
    // Ensure all 19 categories exist without overwriting admin-edited ones
    for (const cat of SEED_STUDIO_CATEGORIES) {
      insertCat.run(cat.id, cat.slug, cat.nameTh, cat.nameEn, cat.descTh, cat.emoji, cat.color, cat.sortOrder);
    }

    for (const cat of SEED_STUDIO_CATEGORIES) {
      const jsonPath = path.join(dataDir, `${cat.slug}.json`);
      if (!fs.existsSync(jsonPath)) continue;

      const concepts = JSON.parse(fs.readFileSync(jsonPath, "utf8")) as PackConcept[];
      if (!Array.isArray(concepts)) continue;

      for (const concept of concepts) {
        const safeLevel: StudioLevelCode = ["A1", "A2", "B1", "B2", "C1"].includes(concept.level)
          ? concept.level
          : "A1";
        for (const langCode of langs) {
          const pair = concept.langs?.[langCode];
          if (!pair || !pair[0] || !pair[1]) continue;

          const term = String(pair[0]).trim();
          const thaiReading = String(pair[1]).trim();
          const dedupKey = `${cat.id}|${langCode}|${term.toLowerCase()}`;
          if (existingSet.has(dedupKey)) continue;
          existingSet.add(dedupKey);

          const wordId = `ls-w2-${cat.slug}-${concept.key}-${langCode}`;
          const ex = buildContextualExample(
            langCode,
            term,
            concept.meaningTh,
            cat.nameEn,
            cat.nameTh,
            safeLevel
          );
          insertWord.run(
            wordId,
            cat.id,
            langCode,
            safeLevel,
            term,
            thaiReading,
            concept.meaningTh,
            concept.meaningEn,
            concept.emoji || cat.emoji,
            ex.sentence,
            ex.meaningTh
          );
        }
      }
    }

    db.prepare(`INSERT INTO listening_studio_migrations (id) VALUES (?)`).run(EXPANSION_MIGRATION_ID);
    db.exec("COMMIT");
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
}
