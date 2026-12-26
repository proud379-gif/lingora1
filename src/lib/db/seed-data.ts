import type { CefrLevel, ExerciseType, LearningCategory } from "@/types/lingora";

export interface SeedLanguage {
  id: string;
  code: string;
  name: string;
  native_name: string;
  script_name: string;
  speech_locale: string;
  sort_order: number;
}

export interface SeedLevel {
  id: string;
  code: CefrLevel;
  name: string;
  description: string;
  sort_order: number;
}

export interface SeedVocab {
  id: string;
  language_id: string;
  lesson_id: string;
  level_code: CefrLevel;
  term: string;
  phonetic: string;
  translation: string;
  part_of_speech: string;
  example_sentence: string;
  example_translation: string;
}

export interface SeedAnswer {
  id: string;
  label: string;
  value: string;
  is_correct: boolean;
  match_pair?: string | null;
  sort_order: number;
}

export interface SeedQuestion {
  id: string;
  prompt: string;
  target_text: string;
  hint: string;
  explanation: string;
  audio_text: string;
  passage_text: string;
  points: number;
  sort_order: number;
  answers: SeedAnswer[];
}

export interface SeedExercise {
  id: string;
  lesson_id: string;
  title: string;
  exercise_type: ExerciseType;
  instructions: string;
  sort_order: number;
  questions: SeedQuestion[];
}

export interface SeedLesson {
  id: string;
  course_id: string;
  language_id: string;
  level_code: CefrLevel;
  category: LearningCategory;
  title: string;
  summary: string;
  grammar_notes: string;
  reading_passage: string;
  xp_reward: number;
  estimated_minutes: number;
  is_premium: boolean;
  sort_order: number;
}

export interface SeedCourse {
  id: string;
  language_id: string;
  level_id: string;
  level_code: CefrLevel;
  title: string;
  subtitle: string;
  description: string;
  is_premium: boolean;
  sort_order: number;
}

export const SEED_LEVELS: SeedLevel[] = [
  {
    id: "lvl-a1",
    code: "A1",
    name: "Beginner",
    description: "Understand and use everyday expressions and core conversational phrases.",
    sort_order: 1,
  },
  {
    id: "lvl-a2",
    code: "A2",
    name: "Elementary",
    description: "Communicate in routine tasks requiring direct exchange of information.",
    sort_order: 2,
  },
  {
    id: "lvl-b1",
    code: "B1",
    name: "Intermediate",
    description: "Handle travel, work discussions, and structured explanations independently.",
    sort_order: 3,
  },
  {
    id: "lvl-b2",
    code: "B2",
    name: "Upper Intermediate",
    description: "Interact fluently with native speakers and analyze complex arguments.",
    sort_order: 4,
  },
  {
    id: "lvl-c1",
    code: "C1",
    name: "Advanced",
    description: "Express ideas spontaneously with precision across professional contexts.",
    sort_order: 5,
  },
  {
    id: "lvl-c2",
    code: "C2",
    name: "Proficient",
    description: "Master nuanced academic, diplomatic, and literary expression.",
    sort_order: 6,
  },
];

export const SEED_LANGUAGES: SeedLanguage[] = [
  { id: "lang-en", code: "en", name: "English", native_name: "English", script_name: "Latin", speech_locale: "en-US", sort_order: 1 },
  { id: "lang-zh", code: "zh", name: "Chinese", native_name: "中文", script_name: "Hanzi", speech_locale: "zh-CN", sort_order: 2 },
  { id: "lang-ja", code: "ja", name: "Japanese", native_name: "日本語", script_name: "Kana & Kanji", speech_locale: "ja-JP", sort_order: 3 },
  { id: "lang-ko", code: "ko", name: "Korean", native_name: "한국어", script_name: "Hangul", speech_locale: "ko-KR", sort_order: 4 },
  { id: "lang-fr", code: "fr", name: "French", native_name: "Français", script_name: "Latin", speech_locale: "fr-FR", sort_order: 5 },
  { id: "lang-es", code: "es", name: "Spanish", native_name: "Español", script_name: "Latin", speech_locale: "es-ES", sort_order: 6 },
  { id: "lang-de", code: "de", name: "German", native_name: "Deutsch", script_name: "Latin", speech_locale: "de-DE", sort_order: 7 },
  { id: "lang-th", code: "th", name: "Thai", native_name: "ภาษาไทย", script_name: "Thai Script", speech_locale: "th-TH", sort_order: 8 },
];

export const SEED_ACHIEVEMENTS = [
  { id: "ach-first-lesson", slug: "first-lesson", title: "First Milestone", description: "Complete your first structured lesson.", category: "curriculum", threshold: 1, xp_bonus: 30, badge_code: "M1" },
  { id: "ach-five-lessons", slug: "five-lessons", title: "Steady Scholar", description: "Complete 5 lessons across any language.", category: "curriculum", threshold: 5, xp_bonus: 75, badge_code: "M5" },
  { id: "ach-streak-3", slug: "streak-3", title: "Three-Day Rhythm", description: "Maintain a 3-day continuous learning streak.", category: "consistency", threshold: 3, xp_bonus: 40, badge_code: "S3" },
  { id: "ach-streak-7", slug: "streak-7", title: "Weekly Discipline", description: "Maintain a 7-day continuous learning streak.", category: "consistency", threshold: 7, xp_bonus: 100, badge_code: "S7" },
  { id: "ach-xp-250", slug: "xp-250", title: "Rising Fluency", description: "Earn 250 total XP across exercises and reviews.", category: "xp", threshold: 250, xp_bonus: 50, badge_code: "X250" },
  { id: "ach-xp-1000", slug: "xp-1000", title: "Polyglot Momentum", description: "Earn 1,000 total XP on Lingora.", category: "xp", threshold: 1000, xp_bonus: 150, badge_code: "X1K" },
  { id: "ach-vocab-20", slug: "vocab-20", title: "Lexicon Builder", description: "Review 20 vocabulary items with spaced repetition.", category: "vocabulary", threshold: 20, xp_bonus: 60, badge_code: "V20" },
  { id: "ach-perfect-score", slug: "perfect-score", title: "Precision Mastery", description: "Achieve 100% accuracy in any lesson session.", category: "accuracy", threshold: 100, xp_bonus: 50, badge_code: "P100" },
];

interface LanguagePack {
  langId: string;
  code: string;
  name: string;
  greetingTerm: string;
  greetingPhonetic: string;
  greetingMeaning: string;
  greetingExample: string;
  greetingExampleEn: string;
  cafeTerm: string;
  cafePhonetic: string;
  cafeMeaning: string;
  cafeExample: string;
  cafeExampleEn: string;
  scheduleTerm: string;
  schedulePhonetic: string;
  scheduleMeaning: string;
  scheduleExample: string;
  scheduleExampleEn: string;
  strategyTerm: string;
  strategyPhonetic: string;
  strategyMeaning: string;
  strategyExample: string;
  strategyExampleEn: string;
  grammarRuleTitle: string;
  grammarNotes: string;
  fillBlankSentence: string;
  fillBlankAnswer: string;
  fillBlankDistractors: string[];
  sentenceTokens: string[];
  sentenceTarget: string;
  listeningPhrase: string;
  listeningMeaning: string;
  listeningDistractors: string[];
  speakingPhrase: string;
  speakingPhonetic: string;
  readingPassage: string;
  readingQuestion: string;
  readingCorrect: string;
  readingDistractors: string[];
  trueFalseStatement: string;
  trueFalseIsTrue: boolean;
  writingPrompt: string;
  writingAnswer: string;
}

const PACKS: LanguagePack[] = [
  {
    langId: "lang-en",
    code: "en",
    name: "English",
    greetingTerm: "Could you clarify that?",
    greetingPhonetic: "/kʊd juː ˈklærɪfaɪ ðæt/",
    greetingMeaning: "Polite request for clarification in conversation",
    greetingExample: "Could you clarify that timeline before we finalize the notes?",
    greetingExampleEn: "Polite workplace clarification question.",
    cafeTerm: "I would like to reserve a table",
    cafePhonetic: "/aɪ wʊd laɪk tuː rɪˈzɜːrv ə ˈteɪbəl/",
    cafeMeaning: "Standard polite booking phrase",
    cafeExample: "I would like to reserve a table for two at seven.",
    cafeExampleEn: "Polite restaurant reservation statement.",
    scheduleTerm: "Reschedule",
    schedulePhonetic: "/ˌriːˈskedʒuːl/",
    scheduleMeaning: "Move an event to a different time",
    scheduleExample: "We need to reschedule Tuesday's review to Thursday morning.",
    scheduleExampleEn: "Changing an appointment date cleanly.",
    strategyTerm: "Consensus",
    strategyPhonetic: "/kənˈsensəs/",
    strategyMeaning: "General agreement among a group",
    strategyExample: "The team reached consensus on the quarterly roadmap.",
    strategyExampleEn: "Shared agreement on a plan.",
    grammarRuleTitle: "Polite Modal Requests (Could / Would)",
    grammarNotes:
      "Use 'Could you + base verb' or 'Would you mind + -ing' to frame requests professionally. Avoid bare imperatives in formal or unfamiliar contexts.",
    fillBlankSentence: "Could you ___ the summary before the afternoon call?",
    fillBlankAnswer: "share",
    fillBlankDistractors: ["sharing", "shared", "shares"],
    sentenceTokens: ["We", "will", "review", "the", "proposal", "tomorrow"],
    sentenceTarget: "We will review the proposal tomorrow",
    listeningPhrase: "Please send the updated itinerary by noon.",
    listeningMeaning: "Send the revised travel schedule before 12:00 PM.",
    listeningDistractors: [
      "Cancel the hotel reservation immediately.",
      "Meet at the train station after midnight.",
    ],
    speakingPhrase: "Could you clarify the next steps for our project?",
    speakingPhonetic: "/kʊd juː ˈklærɪfaɪ ðə nekst steps fɔːr aʊər ˈprɒdʒekt/",
    readingPassage:
      "Every morning, Elena reviews her schedule at a quiet neighborhood café. She writes three clear priorities in her notebook before opening her laptop. This brief routine keeps her focused during busy project weeks.",
    readingQuestion: "What does Elena do before opening her laptop?",
    readingCorrect: "She writes three clear priorities in her notebook.",
    readingDistractors: [
      "She calls every client on her team.",
      "She leaves the café to catch a train.",
    ],
    trueFalseStatement: "In formal English, 'Could you send the file?' is more polite than 'Send the file now.'",
    trueFalseIsTrue: true,
    writingPrompt: "Translate into natural workplace English: 'กรุณาส่งเอกสารฉบับแก้ไขภายในวันพรุ่งนี้' / Request the revised document by tomorrow.",
    writingAnswer: "Please send the revised document by tomorrow.",
  },
  {
    langId: "lang-zh",
    code: "zh",
    name: "Chinese",
    greetingTerm: "请问",
    greetingPhonetic: "qǐng wèn",
    greetingMeaning: "Excuse me / May I ask",
    greetingExample: "请问，地铁站在哪里？",
    greetingExampleEn: "Excuse me, where is the subway station?",
    cafeTerm: "我要一杯咖啡",
    cafePhonetic: "wǒ yào yì bēi kāfēi",
    cafeMeaning: "I would like a cup of coffee",
    cafeExample: "你好，我要一杯热咖啡。",
    cafeExampleEn: "Hello, I would like one hot coffee.",
    scheduleTerm: "明天见",
    schedulePhonetic: "míng tiān jiàn",
    scheduleMeaning: "See you tomorrow",
    scheduleExample: "今天谢谢你，我们明天见。",
    scheduleExampleEn: "Thank you today; see you tomorrow.",
    strategyTerm: "安排",
    strategyPhonetic: "ān pái",
    strategyMeaning: "To arrange / schedule / plan",
    strategyExample: "我已经安排好下周的会议。",
    strategyExampleEn: "I have already arranged next week's meeting.",
    grammarRuleTitle: "Measure Words (量词) & Polite Questions with 请问",
    grammarNotes:
      "Mandarin requires a measure word between a number and a noun, such as 一杯咖啡 (one cup of coffee) or 两个人 (two people). Place 请问 (qǐng wèn) at the start of a question to sound courteous.",
    fillBlankSentence: "我要一 ___ 热茶。",
    fillBlankAnswer: "杯",
    fillBlankDistractors: ["个", "本", "张"],
    sentenceTokens: ["我", "明天", "去", "北京", "学习"],
    sentenceTarget: "我 明天 去 北京 学习",
    listeningPhrase: "请问，去图书馆怎么走？",
    listeningMeaning: "Excuse me, how do I get to the library?",
    listeningDistractors: [
      "What time does the bookstore close tonight?",
      "I already bought two tickets for the museum.",
    ],
    speakingPhrase: "请问，我可以坐这里吗？",
    speakingPhonetic: "qǐng wèn, wǒ kě yǐ zuò zhè lǐ ma?",
    readingPassage:
      "林先生每天早上八点坐地铁去公司。到办公室以后，他先喝一杯茶，然后查看今天的日程安排。中午他和同事一起吃午饭。",
    readingQuestion: "林先生到办公室以后先做什么？",
    readingCorrect: "先喝一杯茶，然后查看日程安排。",
    readingDistractors: ["先去图书馆看书。", "马上去吃晚饭。"],
    trueFalseStatement: "In Mandarin, '杯 (bēi)' is used as the measure word for cups or glasses of drinks.",
    trueFalseIsTrue: true,
    writingPrompt: "Write in Chinese: 'Excuse me, where is the station?'",
    writingAnswer: "请问，车站在哪里？",
  },
  {
    langId: "lang-ja",
    code: "ja",
    name: "Japanese",
    greetingTerm: "すみません",
    greetingPhonetic: "sumimasen",
    greetingMeaning: "Excuse me / Thank you / Sorry",
    greetingExample: "すみません、駅はどこですか。",
    greetingExampleEn: "Excuse me, where is the station?",
    cafeTerm: "お願いします",
    cafePhonetic: "onegaishimasu",
    cafeMeaning: "Please (when requesting or ordering)",
    cafeExample: "コーヒーを一つお願いします。",
    cafeExampleEn: "One coffee, please.",
    scheduleTerm: "予定",
    schedulePhonetic: "yotei",
    scheduleMeaning: "Plan / Schedule",
    scheduleExample: "明日の予定を確認しましょう。",
    scheduleExampleEn: "Let's check tomorrow's schedule.",
    strategyTerm: "確認する",
    strategyPhonetic: "kakunin suru",
    strategyMeaning: "To confirm / verify",
    strategyExample: "メールで時間を確認しました。",
    strategyExampleEn: "I confirmed the time by email.",
    grammarRuleTitle: "Polite Copula です (desu) and Topic Particle は (wa)",
    grammarNotes:
      "The particle は (pronounced 'wa') marks the sentence topic. Polite statements end with です (desu) or verbs in the ます (-masu) form.",
    fillBlankSentence: "わたし ___ 日本語を勉強しています。",
    fillBlankAnswer: "は",
    fillBlankDistractors: ["を", "に", "へ"],
    sentenceTokens: ["明日", "東京へ", "電車で", "行きます"],
    sentenceTarget: "明日 東京へ 電車で 行きます",
    listeningPhrase: "すみません、メニューをお願いします。",
    listeningMeaning: "Excuse me, the menu please.",
    listeningDistractors: [
      "The train departs in fifteen minutes.",
      "Please sign this form at the front desk.",
    ],
    speakingPhrase: "おはようございます。今日の予定を確認します。",
    speakingPhonetic: "Ohayō gozaimasu. Kyō no yotei o kakunin shimasu.",
    readingPassage:
      "田中さんは毎朝七時に起きます。朝ごはんを食べてから、電車で会社へ行きます。午前中は会議が多くて、とても忙しいです。",
    readingQuestion: "田中さんはどうやって会社へ行きますか。",
    readingCorrect: "電車で行きます。",
    readingDistractors: ["自転車で行きます。", "歩いて行きます。"],
    trueFalseStatement: "When used as the topic particle, the hiragana は is pronounced 'wa'.",
    trueFalseIsTrue: true,
    writingPrompt: "Write in polite Japanese: 'Excuse me, one tea please.'",
    writingAnswer: "すみません、お茶を一つお願いします。",
  },
  {
    langId: "lang-ko",
    code: "ko",
    name: "Korean",
    greetingTerm: "실례합니다",
    greetingPhonetic: "sillyehamnida",
    greetingMeaning: "Excuse me (polite formal)",
    greetingExample: "실례합니다, 지하철역이 어디예요?",
    greetingExampleEn: "Excuse me, where is the subway station?",
    cafeTerm: "주세요",
    cafePhonetic: "juseyo",
    cafeMeaning: "Please give me...",
    cafeExample: "따뜻한 아메리카노 한 잔 주세요.",
    cafeExampleEn: "Please give me one hot Americano.",
    scheduleTerm: "일정",
    schedulePhonetic: "iljeong",
    scheduleMeaning: "Schedule / Itinerary",
    scheduleExample: "이번 주 일정을 같이 확인해요.",
    scheduleExampleEn: "Let's check this week's schedule together.",
    strategyTerm: "준비하다",
    strategyPhonetic: "junbihada",
    strategyMeaning: "To prepare",
    strategyExample: "발표 자료를 미리 준비했습니다.",
    strategyExampleEn: "I prepared the presentation materials in advance.",
    grammarRuleTitle: "Polite Sentence Endings (-아요 / -어요) & Object Particle (을/를)",
    grammarNotes:
      "Korean sentences follow Subject-Object-Verb order. Attach 을 after consonant-ending nouns and 를 after vowel-ending nouns. Use 주세요 after a noun to make polite requests.",
    fillBlankSentence: "커피 한 잔 ___ .",
    fillBlankAnswer: "주세요",
    fillBlankDistractors: ["가요", "있어요", "읽어요"],
    sentenceTokens: ["저는", "오늘", "도서관에서", "공부해요"],
    sentenceTarget: "저는 오늘 도서관에서 공부해요",
    listeningPhrase: "실례합니다, 이 버스 시청에 가요?",
    listeningMeaning: "Excuse me, does this bus go to City Hall?",
    listeningDistractors: [
      "Where can I buy a museum ticket?",
      "My train arrives at half past nine.",
    ],
    speakingPhrase: "안녕하세요, 오늘 회의 일정을 확인하고 싶어요.",
    speakingPhonetic: "Annyeonghaseyo, oneul hoeui iljeongeul hwaginhago sipeoyo.",
    readingPassage:
      "민지 씨는 매일 아침 여덟 시에 집에서 출발합니다. 회사에 도착하면 먼저 이메일을 읽고 오늘 할 일을 정리합니다. 오후에는 팀원들과 회의를 합니다.",
    readingQuestion: "민지 씨는 회사에 도착하면 먼저 무엇을 합니까?",
    readingCorrect: "이메일을 읽고 오늘 할 일을 정리합니다.",
    readingDistractors: ["바로 점심을 먹습니다.", "집으로 돌아갑니다."],
    trueFalseStatement: "Korean standard sentences place the verb at the end of the clause.",
    trueFalseIsTrue: true,
    writingPrompt: "Write in polite Korean: 'Please give me water.'",
    writingAnswer: "물 주세요.",
  },
  {
    langId: "lang-fr",
    code: "fr",
    name: "French",
    greetingTerm: "Bonjour, comment allez-vous ?",
    greetingPhonetic: "/bɔ̃ʒuʁ kɔmɑ̃ tale vu/",
    greetingMeaning: "Hello, how are you? (formal)",
    greetingExample: "Bonjour Madame, comment allez-vous aujourd'hui ?",
    greetingExampleEn: "Hello Ma'am, how are you today?",
    cafeTerm: "Je voudrais un café",
    cafePhonetic: "/ʒə vudʁɛ œ̃ kafe/",
    cafeMeaning: "I would like a coffee",
    cafeExample: "Bonjour, je voudrais un café allongé, s'il vous plaît.",
    cafeExampleEn: "Hello, I would like an Americano, please.",
    scheduleTerm: "Rendez-vous",
    schedulePhonetic: "/ʁɑ̃devu/",
    scheduleMeaning: "Appointment / Meeting",
    scheduleExample: "J'ai un rendez-vous à quatorze heures.",
    scheduleExampleEn: "I have an appointment at 2:00 PM.",
    strategyTerm: "Collaborer",
    strategyPhonetic: "/kɔlabɔʁe/",
    strategyMeaning: "To collaborate",
    strategyExample: "Nous allons collaborer sur ce nouveau projet.",
    strategyExampleEn: "We are going to collaborate on this new project.",
    grammarRuleTitle: "Polite Conditional 'Je voudrais' & Definite Articles",
    grammarNotes:
      "Use 'Je voudrais...' (I would like) instead of 'Je veux' (I want) in shops, cafés, and meetings. Nouns take gendered articles: le (masc.), la (fem.), l' (before vowel), and les (plural).",
    fillBlankSentence: "Bonjour, je ___ un croissant, s'il vous plaît.",
    fillBlankAnswer: "voudrais",
    fillBlankDistractors: ["veux", "suis", "vais"],
    sentenceTokens: ["Nous", "avons", "une", "réunion", "à", "dix", "heures"],
    sentenceTarget: "Nous avons une réunion à dix heures",
    listeningPhrase: "Excusez-moi, où se trouve la gare centrale ?",
    listeningMeaning: "Excuse me, where is the central train station?",
    listeningDistractors: [
      "What time does the pharmacy open on Sunday?",
      "I would like to pay the bill by card.",
    ],
    speakingPhrase: "Je voudrais réserver une table pour deux personnes.",
    speakingPhonetic: "/ʒə vudʁɛ ʁezɛʁve yn tabl puʁ dø pɛʁsɔn/",
    readingPassage:
      "Chaque matin, Camille marche jusqu'à la boulangerie près de son bureau. Elle achète un pain au chocolat et lit les actualités pendant dix minutes avant de commencer sa journée.",
    readingQuestion: "Que fait Camille avant de commencer sa journée ?",
    readingCorrect: "Elle achète un pain au chocolat et lit les actualités.",
    readingDistractors: ["Elle prend le train pour Lyon.", "Elle téléphone à son médecin."],
    trueFalseStatement: "In French, 'Je voudrais' is the polite conditional form used for ordering or requesting.",
    trueFalseIsTrue: true,
    writingPrompt: "Translate into polite French: 'I would like a tea, please.'",
    writingAnswer: "Je voudrais un thé, s'il vous plaît.",
  },
  {
    langId: "lang-es",
    code: "es",
    name: "Spanish",
    greetingTerm: "Mucho gusto",
    greetingPhonetic: "/ˈmutʃo ˈɣusto/",
    greetingMeaning: "Nice to meet you",
    greetingExample: "Hola, soy Mateo. Mucho gusto en conocerte.",
    greetingExampleEn: "Hello, I am Mateo. Nice to meet you.",
    cafeTerm: "Quisiera un café",
    cafePhonetic: "/kiˈsjeɾa uŋ kaˈfe/",
    cafeMeaning: "I would like a coffee",
    cafeExample: "Buenos días, quisiera un café con leche, por favor.",
    cafeExampleEn: "Good morning, I would like a coffee with milk, please.",
    scheduleTerm: "Agenda",
    schedulePhonetic: "/aˈxenda/",
    scheduleMeaning: "Schedule / Planner",
    scheduleExample: "Vamos a revisar la agenda de la semana.",
    scheduleExampleEn: "Let's review the week's schedule.",
    strategyTerm: "Acuerdo",
    strategyPhonetic: "/aˈkweɾðo/",
    strategyMeaning: "Agreement",
    strategyExample: "Llegamos a un acuerdo muy positivo.",
    strategyExampleEn: "We reached a very positive agreement.",
    grammarRuleTitle: "Distinguishing Ser vs. Estar",
    grammarNotes:
      "Spanish uses 'ser' for identity, origin, time, and permanent traits, while 'estar' expresses location, temporary states, and ongoing actions.",
    fillBlankSentence: "La oficina ___ cerca de la estación central.",
    fillBlankAnswer: "está",
    fillBlankDistractors: ["es", "son", "tiene"],
    sentenceTokens: ["Mañana", "tenemos", "una", "reunión", "importante"],
    sentenceTarget: "Mañana tenemos una reunión importante",
    listeningPhrase: "Disculpe, ¿a qué hora sale el próximo tren?",
    listeningMeaning: "Excuse me, what time does the next train leave?",
    listeningDistractors: [
      "Where is the nearest post office?",
      "Could you bring us the dessert menu?",
    ],
    speakingPhrase: "Buenos días, quisiera confirmar mi cita para las tres.",
    speakingPhonetic: "/ˈbwenos ˈdias kiˈsjeɾa konfiɾˈmaɾ mi ˈsita/",
    readingPassage:
      "Cada martes, Sofía trabaja desde una biblioteca tranquila en el centro. Por la mañana responde correos electrónicos y por la tarde prepara sus presentaciones para el equipo.",
    readingQuestion: "¿Qué hace Sofía por la tarde los martes?",
    readingCorrect: "Prepara sus presentaciones para el equipo.",
    readingDistractors: ["Viaja al aeropuerto.", "Toma clases de natación."],
    trueFalseStatement: "In Spanish, 'estar' is used to describe physical location.",
    trueFalseIsTrue: true,
    writingPrompt: "Write in polite Spanish: 'I would like a glass of water, please.'",
    writingAnswer: "Quisiera un vaso de agua, por favor.",
  },
  {
    langId: "lang-de",
    code: "de",
    name: "German",
    greetingTerm: "Guten Tag",
    greetingPhonetic: "/ˈɡuːtn̩ taːk/",
    greetingMeaning: "Good day / Hello (polite)",
    greetingExample: "Guten Tag, schön Sie kennenzulernen.",
    greetingExampleEn: "Good day, nice to meet you.",
    cafeTerm: "Ich hätte gern einen Kaffee",
    cafePhonetic: "/ɪç ˈhɛtə ɡɛʁn ˈaɪ̯nən ˈkafe/",
    cafeMeaning: "I would like a coffee",
    cafeExample: "Entschuldigung, ich hätte gern einen Kaffee mit Milch.",
    cafeExampleEn: "Excuse me, I would like a coffee with milk.",
    scheduleTerm: "Termin",
    schedulePhonetic: "/tɛʁˈmiːn/",
    scheduleMeaning: "Appointment / Scheduled meeting",
    scheduleExample: "Können wir den Termin auf Freitag verschieben?",
    scheduleExampleEn: "Can we move the appointment to Friday?",
    strategyTerm: "Vereinbarung",
    strategyPhonetic: "/fɛɐ̯ˈʔaɪ̯nbaːʁʊŋ/",
    strategyMeaning: "Agreement / Arrangement",
    strategyExample: "Wir haben eine klare Vereinbarung getroffen.",
    strategyExampleEn: "We reached a clear agreement.",
    grammarRuleTitle: "V2 Verb Position & Polite Subjunctive 'Ich hätte gern'",
    grammarNotes:
      "In German main clauses, the conjugated verb always occupies the second grammatical position (V2), even when a time expression begins the sentence. Use 'Ich hätte gern...' for polite requests.",
    fillBlankSentence: "Morgen ___ wir das neue Projekt im Team.",
    fillBlankAnswer: "besprechen",
    fillBlankDistractors: ["bespricht", "besprachst", "besprochen"],
    sentenceTokens: ["Ich", "möchte", "einen", "Termin", "vereinbaren"],
    sentenceTarget: "Ich möchte einen Termin vereinbaren",
    listeningPhrase: "Entschuldigung, wie komme ich zum Hauptbahnhof?",
    listeningMeaning: "Excuse me, how do I get to the main train station?",
    listeningDistractors: [
      "What does this museum ticket cost?",
      "The meeting room is on the fourth floor.",
    ],
    speakingPhrase: "Guten Tag, ich möchte meinen Termin für Montag bestätigen.",
    speakingPhonetic: "/ˈɡuːtn̩ taːk ɪç ˈmœçtə ˈmaɪ̯nən tɛʁˈmiːn/",
    readingPassage:
      "Jeden Donnerstag fährt Lukas mit dem Fahrrad ins Büro. Zuerst trinkt er ein Glas Wasser und überprüft seinen Kalender. Danach beginnt er mit der ruhigen Projektarbeit.",
    readingQuestion: "Wie fährt Lukas jeden Donnerstag ins Büro?",
    readingCorrect: "Mit dem Fahrrad.",
    readingDistractors: ["Mit dem Flugzeug.", "Mit der Straßenbahn."],
    trueFalseStatement: "In a German main clause, the conjugated verb sits in the second position.",
    trueFalseIsTrue: true,
    writingPrompt: "Write in polite German: 'I would like a tea, please.'",
    writingAnswer: "Ich hätte gern einen Tee, bitte.",
  },
  {
    langId: "lang-th",
    code: "th",
    name: "Thai",
    greetingTerm: "สวัสดีครับ / ค่ะ",
    greetingPhonetic: "sa-wat-dee khrap / kha",
    greetingMeaning: "Hello / Good day (polite)",
    greetingExample: "สวัสดีครับ ยินดีที่ได้รู้จักครับ",
    greetingExampleEn: "Hello, nice to meet you.",
    cafeTerm: "ขอโทษนะครับ / คะ",
    cafePhonetic: "kho-thot na khrap / kha",
    cafeMeaning: "Excuse me (polite)",
    cafeExample: "ขอโทษนะครับ ขอเมนูหน่อยครับ",
    cafeExampleEn: "Excuse me, may I have the menu?",
    scheduleTerm: "พรุ่งนี้",
    schedulePhonetic: "phrung-nee",
    scheduleMeaning: "Tomorrow",
    scheduleExample: "เรามีนัดประชุมพรุ่งนี้เช้า",
    scheduleExampleEn: "We have a meeting tomorrow morning.",
    strategyTerm: "ขอบคุณครับ / ค่ะ",
    strategyPhonetic: "khop-khun khrap / kha",
    strategyMeaning: "Thank you very much",
    strategyExample: "ขอบคุณสำหรับความช่วยเหลือครับ",
    strategyExampleEn: "Thank you for your help.",
    grammarRuleTitle: "Polite Particles ครับ (khrap) & ค่ะ (kha)",
    grammarNotes:
      "End polite statements and questions with ครับ (male speakers) or ค่ะ (female speakers) to sound warm and respectful in daily Thai conversations.",
    fillBlankSentence: "สวัสดี ___ ยินดีที่ได้พบครับ",
    fillBlankAnswer: "ครับ",
    fillBlankDistractors: ["ไม่", "หรือ", "กิน"],
    sentenceTokens: ["ฉัน", "อยาก", "ดื่ม", "กาแฟ", "ร้อน"],
    sentenceTarget: "ฉัน อยาก ดื่ม กาแฟ ร้อน",
    listeningPhrase: "ขอโทษนะคะ สถานีรถไฟฟ้าไปทางไหนคะ",
    listeningMeaning: "Excuse me, which way is the skytrain station?",
    listeningDistractors: [
      "What time does the market open on Sunday?",
      "I would like to book a hotel room.",
    ],
    speakingPhrase: "สวัสดีค่ะ วันนี้อากาศดีมากเลยนะคะ",
    speakingPhonetic: "sa-wat-dee kha, wan-nee a-gat dee mak loei na kha",
    readingPassage:
      "ทุกเช้าวันจันทร์ คุณพลอยจะตื่นเวลาเจ็ดโมงเช้า เธอดื่มน้ำอุ่นหนึ่งแก้วแล้วเดินไปขึ้นรถไฟฟ้าเพื่อไปทำงานที่ออฟฟิศใจกลางเมือง",
    readingQuestion: "คุณพลอยเดินทางไปทำงานอย่างไร?",
    readingCorrect: "ขึ้นรถไฟฟ้าไปทำงาน",
    readingDistractors: ["ขับเรือไปทำงาน", "เดินไปสนามบิน"],
    trueFalseStatement: "In Thai, ending a sentence with ครับ or ค่ะ makes the tone polite.",
    trueFalseIsTrue: true,
    writingPrompt: "Write in polite Thai: 'Thank you very much.'",
    writingAnswer: "ขอบคุณมากครับ",
  },
];

export function buildSeedCurriculum(): {
  courses: SeedCourse[];
  lessons: SeedLesson[];
  vocabulary: SeedVocab[];
  exercises: SeedExercise[];
} {
  const courses: SeedCourse[] = [];
  const lessons: SeedLesson[] = [];
  const vocabulary: SeedVocab[] = [];
  const exercises: SeedExercise[] = [];

  for (const pack of PACKS) {
    for (const lvl of SEED_LEVELS) {
      const courseId = `course-${pack.code}-${lvl.code.toLowerCase()}`;
      const isPremiumLevel = lvl.code === "B2" || lvl.code === "C1" || lvl.code === "C2";
      courses.push({
        id: courseId,
        language_id: pack.langId,
        level_id: lvl.id,
        level_code: lvl.code,
        title: `${pack.name} ${lvl.code}: ${lvl.name}`,
        subtitle: `Structured CEFR ${lvl.code} track for ${pack.name}`,
        description: `${lvl.description} Covers vocabulary, grammar, listening, speaking, reading, and writing.`,
        is_premium: isPremiumLevel,
        sort_order: lvl.sort_order,
      });
    }

    const a1Course = `course-${pack.code}-a1`;
    const a2Course = `course-${pack.code}-a2`;
    const b1Course = `course-${pack.code}-b1`;
    const b2Course = `course-${pack.code}-b2`;

    const lessonSpecs: Array<{
      id: string;
      courseId: string;
      level: CefrLevel;
      category: LearningCategory;
      title: string;
      summary: string;
      grammarNotes: string;
      readingPassage: string;
      xp: number;
      minutes: number;
      isPremium: boolean;
      order: number;
    }> = [
      {
        id: `lesson-${pack.code}-1`,
        courseId: a1Course,
        level: "A1",
        category: "vocabulary",
        title: "Everyday Greetings & Polite Requests",
        summary: `Master essential ${pack.name} expressions for introductions, cafés, and polite daily interactions.`,
        grammarNotes: pack.grammarNotes,
        readingPassage: pack.readingPassage,
        xp: 45,
        minutes: 8,
        isPremium: false,
        order: 1,
      },
      {
        id: `lesson-${pack.code}-2`,
        courseId: a1Course,
        level: "A1",
        category: "grammar",
        title: pack.grammarRuleTitle,
        summary: `Build accurate ${pack.name} sentences using core word order and polite structures.`,
        grammarNotes: pack.grammarNotes,
        readingPassage: "",
        xp: 50,
        minutes: 10,
        isPremium: false,
        order: 2,
      },
      {
        id: `lesson-${pack.code}-3`,
        courseId: a2Course,
        level: "A2",
        category: "listening",
        title: "Transit & City Navigation Audio",
        summary: `Train your ear on natural ${pack.name} questions for directions, stations, and schedules.`,
        grammarNotes: "Focus on key question words and stressed time markers while listening.",
        readingPassage: "",
        xp: 50,
        minutes: 9,
        isPremium: false,
        order: 3,
      },
      {
        id: `lesson-${pack.code}-4`,
        courseId: a2Course,
        level: "A2",
        category: "speaking",
        title: "Clear Pronunciation & Spoken Requests",
        summary: `Practice spoken ${pack.name} rhythm and polite intonation with microphone recognition.`,
        grammarNotes: "Speak smoothly at natural conversational pace; pause briefly at commas.",
        readingPassage: "",
        xp: 55,
        minutes: 8,
        isPremium: false,
        order: 4,
      },
      {
        id: `lesson-${pack.code}-5`,
        courseId: b1Course,
        level: "B1",
        category: "reading",
        title: "Daily Routines & Workplace Context",
        summary: `Read structured ${pack.name} passages and verify factual comprehension.`,
        grammarNotes: "Scan first for time anchors, then verify the actor and main action.",
        readingPassage: pack.readingPassage,
        xp: 60,
        minutes: 11,
        isPremium: false,
        order: 5,
      },
      {
        id: `lesson-${pack.code}-6`,
        courseId: b2Course,
        level: "B2",
        category: "writing",
        title: "Professional Written Correspondence",
        summary: `Construct accurate, courteous ${pack.name} messages for formal coordination.`,
        grammarNotes: pack.grammarNotes,
        readingPassage: pack.readingPassage,
        xp: 75,
        minutes: 12,
        isPremium: true,
        order: 6,
      },
    ];

    for (const ls of lessonSpecs) {
      lessons.push({
        id: ls.id,
        course_id: ls.courseId,
        language_id: pack.langId,
        level_code: ls.level,
        category: ls.category,
        title: ls.title,
        summary: ls.summary,
        grammar_notes: ls.grammarNotes,
        reading_passage: ls.readingPassage,
        xp_reward: ls.xp,
        estimated_minutes: ls.minutes,
        is_premium: ls.isPremium,
        sort_order: ls.order,
      });
    }

    // Vocabulary items per language (4 core words tied to lessons 1 & 2 & 5)
    vocabulary.push(
      {
        id: `voc-${pack.code}-1`,
        language_id: pack.langId,
        lesson_id: `lesson-${pack.code}-1`,
        level_code: "A1",
        term: pack.greetingTerm,
        phonetic: pack.greetingPhonetic,
        translation: pack.greetingMeaning,
        part_of_speech: "phrase",
        example_sentence: pack.greetingExample,
        example_translation: pack.greetingExampleEn,
      },
      {
        id: `voc-${pack.code}-2`,
        language_id: pack.langId,
        lesson_id: `lesson-${pack.code}-1`,
        level_code: "A1",
        term: pack.cafeTerm,
        phonetic: pack.cafePhonetic,
        translation: pack.cafeMeaning,
        part_of_speech: "phrase",
        example_sentence: pack.cafeExample,
        example_translation: pack.cafeExampleEn,
      },
      {
        id: `voc-${pack.code}-3`,
        language_id: pack.langId,
        lesson_id: `lesson-${pack.code}-2`,
        level_code: "A2",
        term: pack.scheduleTerm,
        phonetic: pack.schedulePhonetic,
        translation: pack.scheduleMeaning,
        part_of_speech: "noun/verb",
        example_sentence: pack.scheduleExample,
        example_translation: pack.scheduleExampleEn,
      },
      {
        id: `voc-${pack.code}-4`,
        language_id: pack.langId,
        lesson_id: `lesson-${pack.code}-5`,
        level_code: "B1",
        term: pack.strategyTerm,
        phonetic: pack.strategyPhonetic,
        translation: pack.strategyMeaning,
        part_of_speech: "noun/verb",
        example_sentence: pack.strategyExample,
        example_translation: pack.strategyExampleEn,
      }
    );

    // Lesson 1 Exercises: multiple_choice + word_matching + true_false
    exercises.push({
      id: `ex-${pack.code}-1-mc`,
      lesson_id: `lesson-${pack.code}-1`,
      title: "Core Meaning Recognition",
      exercise_type: "multiple_choice",
      instructions: "Select the accurate meaning for the target expression.",
      sort_order: 1,
      questions: [
        {
          id: `q-${pack.code}-1-mc`,
          prompt: `What does "${pack.greetingTerm}" (${pack.greetingPhonetic}) mean?`,
          target_text: pack.greetingMeaning,
          hint: "Used when politely initiating a conversation or inquiry.",
          explanation: `"${pack.greetingTerm}" translates to: ${pack.greetingMeaning}.`,
          audio_text: pack.greetingTerm,
          passage_text: "",
          points: 15,
          sort_order: 1,
          answers: [
            { id: `a-${pack.code}-1-1`, label: pack.greetingMeaning, value: pack.greetingMeaning, is_correct: true, sort_order: 1 },
            { id: `a-${pack.code}-1-2`, label: "The invoice is overdue", value: "The invoice is overdue", is_correct: false, sort_order: 2 },
            { id: `a-${pack.code}-1-3`, label: "Close the window immediately", value: "Close the window immediately", is_correct: false, sort_order: 3 },
          ],
        },
      ],
    });

    exercises.push({
      id: `ex-${pack.code}-1-wm`,
      lesson_id: `lesson-${pack.code}-1`,
      title: "Vocabulary Pair Matching",
      exercise_type: "word_matching",
      instructions: "Match each expression to its meaning.",
      sort_order: 2,
      questions: [
        {
          id: `q-${pack.code}-1-wm`,
          prompt: "Pair each phrase with its accurate translation.",
          target_text: "matched",
          hint: "Listen to each phrase if you need a phonetic cue.",
          explanation: "Matching expressions with real contexts strengthens recall.",
          audio_text: "",
          passage_text: "",
          points: 20,
          sort_order: 1,
          answers: [
            { id: `a-${pack.code}-wm-1`, label: pack.greetingTerm, value: pack.greetingTerm, is_correct: true, match_pair: pack.greetingMeaning, sort_order: 1 },
            { id: `a-${pack.code}-wm-2`, label: pack.cafeTerm, value: pack.cafeTerm, is_correct: true, match_pair: pack.cafeMeaning, sort_order: 2 },
            { id: `a-${pack.code}-wm-3`, label: pack.scheduleTerm, value: pack.scheduleTerm, is_correct: true, match_pair: pack.scheduleMeaning, sort_order: 3 },
          ],
        },
      ],
    });

    exercises.push({
      id: `ex-${pack.code}-1-tf`,
      lesson_id: `lesson-${pack.code}-1`,
      title: "Pragmatics Check",
      exercise_type: "true_false",
      instructions: "Decide whether the linguistic statement is true or false.",
      sort_order: 3,
      questions: [
        {
          id: `q-${pack.code}-1-tf`,
          prompt: pack.trueFalseStatement,
          target_text: pack.trueFalseIsTrue ? "true" : "false",
          hint: "Review the lesson grammar notes if unsure.",
          explanation: pack.grammarNotes,
          audio_text: "",
          passage_text: "",
          points: 10,
          sort_order: 1,
          answers: [
            { id: `a-${pack.code}-tf-1`, label: "True", value: "true", is_correct: pack.trueFalseIsTrue, sort_order: 1 },
            { id: `a-${pack.code}-tf-2`, label: "False", value: "false", is_correct: !pack.trueFalseIsTrue, sort_order: 2 },
          ],
        },
      ],
    });

    exercises.push({
      id: `ex-${pack.code}-1-so`,
      lesson_id: `lesson-${pack.code}-1`,
      title: "Interactive Word Ordering",
      exercise_type: "sentence_ordering",
      instructions: "Drag or tap the word cards into the box to build a natural sentence.",
      sort_order: 4,
      questions: [
        {
          id: `q-${pack.code}-1-so`,
          prompt: `Arrange the words in ${pack.name} word order.`,
          target_text: pack.sentenceTarget,
          hint: "Start with the time or subject expression, then place the action.",
          explanation: `Natural word order: "${pack.sentenceTarget}"`,
          audio_text: pack.sentenceTarget,
          passage_text: "",
          points: 20,
          sort_order: 1,
          answers: pack.sentenceTokens.map((tok, idx) => ({
            id: `a-${pack.code}-1-so-${idx + 1}`,
            label: tok,
            value: tok,
            is_correct: true,
            sort_order: idx + 1,
          })),
        },
      ],
    });

    exercises.push({
      id: `ex-${pack.code}-1-pr`,
      lesson_id: `lesson-${pack.code}-1`,
      title: "AI Speaking Check",
      exercise_type: "pronunciation",
      instructions: "Listen to the native audio cue, then read the phrase aloud into your microphone.",
      sort_order: 5,
      questions: [
        {
          id: `q-${pack.code}-1-pr`,
          prompt: pack.cafeExample,
          target_text: pack.cafeExample,
          hint: pack.cafePhonetic,
          explanation: `"${pack.cafeExample}" — ${pack.cafeExampleEn}`,
          audio_text: pack.cafeExample,
          passage_text: "",
          points: 25,
          sort_order: 1,
          answers: [
            { id: `a-${pack.code}-1-pr-1`, label: pack.cafeExample, value: pack.cafeExample, is_correct: true, sort_order: 1 },
          ],
        },
      ],
    });

    exercises.push({
      id: `ex-${pack.code}-1-qz`,
      lesson_id: `lesson-${pack.code}-1`,
      title: "Quick Quiz: Unit 1 Checkpoint",
      exercise_type: "quick_quiz",
      instructions: "Lock in what you learned in this lesson with two rapid-fire questions.",
      sort_order: 6,
      questions: [
        {
          id: `q-${pack.code}-1-qz-1`,
          prompt: `Which expression politely means "${pack.cafeMeaning}"?`,
          target_text: pack.cafeTerm,
          hint: `Phonetic clue: ${pack.cafePhonetic}`,
          explanation: `"${pack.cafeTerm}" (${pack.cafePhonetic}) means "${pack.cafeMeaning}".`,
          audio_text: pack.cafeTerm,
          passage_text: "",
          points: 15,
          sort_order: 1,
          answers: [
            { id: `a-${pack.code}-1-qz1-1`, label: pack.cafeTerm, value: pack.cafeTerm, is_correct: true, sort_order: 1 },
            { id: `a-${pack.code}-1-qz1-2`, label: pack.scheduleTerm, value: pack.scheduleTerm, is_correct: false, sort_order: 2 },
            { id: `a-${pack.code}-1-qz1-3`, label: pack.strategyTerm, value: pack.strategyTerm, is_correct: false, sort_order: 3 },
          ],
        },
        {
          id: `q-${pack.code}-1-qz-2`,
          prompt: `Choose the word for "${pack.scheduleMeaning}":`,
          target_text: pack.scheduleTerm,
          hint: `Starts or sounds like: ${pack.schedulePhonetic}`,
          explanation: `"${pack.scheduleTerm}" means ${pack.scheduleMeaning}. Example: ${pack.scheduleExample}`,
          audio_text: pack.scheduleTerm,
          passage_text: "",
          points: 15,
          sort_order: 2,
          answers: [
            { id: `a-${pack.code}-1-qz2-1`, label: pack.scheduleTerm, value: pack.scheduleTerm, is_correct: true, sort_order: 1 },
            { id: `a-${pack.code}-1-qz2-2`, label: pack.greetingTerm, value: pack.greetingTerm, is_correct: false, sort_order: 2 },
            { id: `a-${pack.code}-1-qz2-3`, label: pack.cafeTerm, value: pack.cafeTerm, is_correct: false, sort_order: 3 },
          ],
        },
      ],
    });

    // Lesson 2 Exercises: fill_blank + sentence_ordering
    exercises.push({
      id: `ex-${pack.code}-2-fb`,
      lesson_id: `lesson-${pack.code}-2`,
      title: "Structure Completion",
      exercise_type: "fill_blank",
      instructions: "Fill in the missing element to complete the grammatical pattern.",
      sort_order: 1,
      questions: [
        {
          id: `q-${pack.code}-2-fb`,
          prompt: pack.fillBlankSentence,
          target_text: pack.fillBlankAnswer,
          hint: pack.grammarRuleTitle,
          explanation: `The correct completion is "${pack.fillBlankAnswer}". ${pack.grammarNotes}`,
          audio_text: pack.fillBlankSentence.replace("___", pack.fillBlankAnswer),
          passage_text: "",
          points: 20,
          sort_order: 1,
          answers: [
            { id: `a-${pack.code}-fb-1`, label: pack.fillBlankAnswer, value: pack.fillBlankAnswer, is_correct: true, sort_order: 1 },
            ...pack.fillBlankDistractors.map((d, idx) => ({
              id: `a-${pack.code}-fb-${idx + 2}`,
              label: d,
              value: d,
              is_correct: false,
              sort_order: idx + 2,
            })),
          ],
        },
      ],
    });

    exercises.push({
      id: `ex-${pack.code}-2-so`,
      lesson_id: `lesson-${pack.code}-2`,
      title: "Sentence Construction",
      exercise_type: "sentence_ordering",
      instructions: "Arrange the tokens into a natural, grammatically sound sentence.",
      sort_order: 2,
      questions: [
        {
          id: `q-${pack.code}-2-so`,
          prompt: "Order the segments to form a complete sentence.",
          target_text: pack.sentenceTarget,
          hint: "Start with the time or subject frame.",
          explanation: `Correct sentence: "${pack.sentenceTarget}"`,
          audio_text: pack.sentenceTarget,
          passage_text: "",
          points: 25,
          sort_order: 1,
          answers: pack.sentenceTokens.map((tok, idx) => ({
            id: `a-${pack.code}-so-${idx + 1}`,
            label: tok,
            value: tok,
            is_correct: true,
            sort_order: idx + 1,
          })),
        },
      ],
    });

    exercises.push({
      id: `ex-${pack.code}-2-pr`,
      lesson_id: `lesson-${pack.code}-2`,
      title: "Grammar Rhythm Speaking",
      exercise_type: "pronunciation",
      instructions: "Say the example sentence aloud using natural pacing and polite intonation.",
      sort_order: 3,
      questions: [
        {
          id: `q-${pack.code}-2-pr`,
          prompt: pack.greetingExample,
          target_text: pack.greetingExample,
          hint: pack.grammarRuleTitle,
          explanation: `${pack.greetingExample} — ${pack.greetingExampleEn}`,
          audio_text: pack.greetingExample,
          passage_text: "",
          points: 25,
          sort_order: 1,
          answers: [
            { id: `a-${pack.code}-2-pr-1`, label: pack.greetingExample, value: pack.greetingExample, is_correct: true, sort_order: 1 },
          ],
        },
      ],
    });

    exercises.push({
      id: `ex-${pack.code}-2-qz`,
      lesson_id: `lesson-${pack.code}-2`,
      title: "Quick Quiz: Grammar Check",
      exercise_type: "quick_quiz",
      instructions: "Confirm your mastery of today's sentence patterns.",
      sort_order: 4,
      questions: [
        {
          id: `q-${pack.code}-2-qz-1`,
          prompt: `Complete the sentence: "${pack.fillBlankSentence}"`,
          target_text: pack.fillBlankAnswer,
          hint: pack.grammarRuleTitle,
          explanation: `Use "${pack.fillBlankAnswer}" to follow ${pack.grammarRuleTitle}.`,
          audio_text: pack.fillBlankSentence.replace("___", pack.fillBlankAnswer),
          passage_text: "",
          points: 15,
          sort_order: 1,
          answers: [
            { id: `a-${pack.code}-2-qz1-1`, label: pack.fillBlankAnswer, value: pack.fillBlankAnswer, is_correct: true, sort_order: 1 },
            ...pack.fillBlankDistractors.slice(0, 2).map((d, idx) => ({
              id: `a-${pack.code}-2-qz1-${idx + 2}`,
              label: d,
              value: d,
              is_correct: false,
              sort_order: idx + 2,
            })),
          ],
        },
        {
          id: `q-${pack.code}-2-qz-2`,
          prompt: `Which translation matches "${pack.sentenceTarget}"?`,
          target_text: pack.listeningMeaning,
          hint: "Check the topic and polite verb ending.",
          explanation: pack.grammarNotes,
          audio_text: pack.listeningPhrase,
          passage_text: "",
          points: 15,
          sort_order: 2,
          answers: [
            { id: `a-${pack.code}-2-qz2-1`, label: pack.listeningMeaning, value: pack.listeningMeaning, is_correct: true, sort_order: 1 },
            ...pack.listeningDistractors.map((d, idx) => ({
              id: `a-${pack.code}-2-qz2-${idx + 2}`,
              label: d,
              value: d,
              is_correct: false,
              sort_order: idx + 2,
            })),
          ],
        },
      ],
    });

    // Lesson 3 Exercises: listening_comprehension + translation
    exercises.push({
      id: `ex-${pack.code}-3-lc`,
      lesson_id: `lesson-${pack.code}-3`,
      title: "Audio Comprehension",
      exercise_type: "listening_comprehension",
      instructions: "Play the audio prompt and choose the accurate interpretation.",
      sort_order: 1,
      questions: [
        {
          id: `q-${pack.code}-3-lc`,
          prompt: "Listen carefully and select what the speaker is asking or stating.",
          target_text: pack.listeningMeaning,
          hint: "Replay the audio at slower speed if needed.",
          explanation: `Audio transcript: "${pack.listeningPhrase}" — ${pack.listeningMeaning}`,
          audio_text: pack.listeningPhrase,
          passage_text: "",
          points: 25,
          sort_order: 1,
          answers: [
            { id: `a-${pack.code}-lc-1`, label: pack.listeningMeaning, value: pack.listeningMeaning, is_correct: true, sort_order: 1 },
            ...pack.listeningDistractors.map((d, idx) => ({
              id: `a-${pack.code}-lc-${idx + 2}`,
              label: d,
              value: d,
              is_correct: false,
              sort_order: idx + 2,
            })),
          ],
        },
      ],
    });

    exercises.push({
      id: `ex-${pack.code}-3-tr`,
      lesson_id: `lesson-${pack.code}-3`,
      title: "Audio Transcription & Translation",
      exercise_type: "translation",
      instructions: "Listen to the phrase and write it in the target language or confirm the exact expression.",
      sort_order: 2,
      questions: [
        {
          id: `q-${pack.code}-3-tr`,
          prompt: `Write the ${pack.name} phrase meaning: "${pack.greetingMeaning}"`,
          target_text: pack.greetingTerm,
          hint: `Phonetic guide: ${pack.greetingPhonetic}`,
          explanation: `Standard expression: "${pack.greetingTerm}" (${pack.greetingPhonetic}).`,
          audio_text: pack.greetingTerm,
          passage_text: "",
          points: 25,
          sort_order: 1,
          answers: [
            { id: `a-${pack.code}-tr-1`, label: pack.greetingTerm, value: pack.greetingTerm, is_correct: true, sort_order: 1 },
          ],
        },
      ],
    });

    exercises.push({
      id: `ex-${pack.code}-3-wm`,
      lesson_id: `lesson-${pack.code}-3`,
      title: "Transit & Schedule Matching",
      exercise_type: "word_matching",
      instructions: "Match each spoken expression to its practical meaning.",
      sort_order: 3,
      questions: [
        {
          id: `q-${pack.code}-3-wm`,
          prompt: "Pair these key phrases accurately.",
          target_text: "matched",
          hint: "Use the speaker buttons to compare pronunciation.",
          explanation: "Audio + visual association builds fast listening comprehension.",
          audio_text: "",
          passage_text: "",
          points: 20,
          sort_order: 1,
          answers: [
            { id: `a-${pack.code}-3-wm-1`, label: pack.listeningPhrase, value: pack.listeningPhrase, is_correct: true, match_pair: pack.listeningMeaning, sort_order: 1 },
            { id: `a-${pack.code}-3-wm-2`, label: pack.scheduleExample, value: pack.scheduleExample, is_correct: true, match_pair: pack.scheduleExampleEn, sort_order: 2 },
            { id: `a-${pack.code}-3-wm-3`, label: pack.strategyTerm, value: pack.strategyTerm, is_correct: true, match_pair: pack.strategyMeaning, sort_order: 3 },
          ],
        },
      ],
    });

    exercises.push({
      id: `ex-${pack.code}-3-qz`,
      lesson_id: `lesson-${pack.code}-3`,
      title: "Quick Quiz: Listening Recall",
      exercise_type: "quick_quiz",
      instructions: "Listen once more and verify key vocabulary recall.",
      sort_order: 4,
      questions: [
        {
          id: `q-${pack.code}-3-qz-1`,
          prompt: "Listen to the clip. What is the speaker asking?",
          target_text: pack.listeningMeaning,
          hint: "Try 0.7x slow playback to catch question words.",
          explanation: `"${pack.listeningPhrase}" means: ${pack.listeningMeaning}.`,
          audio_text: pack.listeningPhrase,
          passage_text: "",
          points: 15,
          sort_order: 1,
          answers: [
            { id: `a-${pack.code}-3-qz1-1`, label: pack.listeningMeaning, value: pack.listeningMeaning, is_correct: true, sort_order: 1 },
            ...pack.listeningDistractors.map((d, idx) => ({
              id: `a-${pack.code}-3-qz1-${idx + 2}`,
              label: d,
              value: d,
              is_correct: false,
              sort_order: idx + 2,
            })),
          ],
        },
        {
          id: `q-${pack.code}-3-qz-2`,
          prompt: `What does "${pack.scheduleTerm}" mean in English?`,
          target_text: pack.scheduleMeaning,
          hint: `Pronounced: ${pack.schedulePhonetic}`,
          explanation: `"${pack.scheduleTerm}" means "${pack.scheduleMeaning}".`,
          audio_text: pack.scheduleTerm,
          passage_text: "",
          points: 15,
          sort_order: 2,
          answers: [
            { id: `a-${pack.code}-3-qz2-1`, label: pack.scheduleMeaning, value: pack.scheduleMeaning, is_correct: true, sort_order: 1 },
            { id: `a-${pack.code}-3-qz2-2`, label: pack.greetingMeaning, value: pack.greetingMeaning, is_correct: false, sort_order: 2 },
            { id: `a-${pack.code}-3-qz2-3`, label: "Flight departure gate", value: "Flight departure gate", is_correct: false, sort_order: 3 },
          ],
        },
      ],
    });

    // Lesson 4 Exercise: pronunciation
    exercises.push({
      id: `ex-${pack.code}-4-pr`,
      lesson_id: `lesson-${pack.code}-4`,
      title: "Spoken Pronunciation Practice",
      exercise_type: "pronunciation",
      instructions: "Listen to the model phrase, then record your voice or submit spoken practice.",
      sort_order: 1,
      questions: [
        {
          id: `q-${pack.code}-4-pr`,
          prompt: pack.speakingPhrase,
          target_text: pack.speakingPhrase,
          hint: pack.speakingPhonetic,
          explanation: `Target pronunciation (${pack.speakingPhonetic}): "${pack.speakingPhrase}"`,
          audio_text: pack.speakingPhrase,
          passage_text: "",
          points: 30,
          sort_order: 1,
          answers: [
            { id: `a-${pack.code}-pr-1`, label: pack.speakingPhrase, value: pack.speakingPhrase, is_correct: true, sort_order: 1 },
          ],
        },
      ],
    });

    exercises.push({
      id: `ex-${pack.code}-4-lc`,
      lesson_id: `lesson-${pack.code}-4`,
      title: "Listen & Respond in Context",
      exercise_type: "listening_comprehension",
      instructions: "Play the prompt and choose the accurate interpretation.",
      sort_order: 2,
      questions: [
        {
          id: `q-${pack.code}-4-lc`,
          prompt: "Listen to the spoken request and pick the matching meaning.",
          target_text: pack.cafeExampleEn,
          hint: `Listen for "${pack.cafeTerm}"`,
          explanation: `Spoken: "${pack.cafeExample}" (${pack.cafeExampleEn}).`,
          audio_text: pack.cafeExample,
          passage_text: "",
          points: 20,
          sort_order: 1,
          answers: [
            { id: `a-${pack.code}-4-lc-1`, label: pack.cafeExampleEn, value: pack.cafeExampleEn, is_correct: true, sort_order: 1 },
            { id: `a-${pack.code}-4-lc-2`, label: "The office is closed until next Monday.", value: "The office is closed until next Monday.", is_correct: false, sort_order: 2 },
            { id: `a-${pack.code}-4-lc-3`, label: "Please leave your luggage by the exit.", value: "Please leave your luggage by the exit.", is_correct: false, sort_order: 3 },
          ],
        },
      ],
    });

    exercises.push({
      id: `ex-${pack.code}-4-qz`,
      lesson_id: `lesson-${pack.code}-4`,
      title: "Quick Quiz: Speaking Etiquette",
      exercise_type: "quick_quiz",
      instructions: "Check polite spoken usage before finishing.",
      sort_order: 3,
      questions: [
        {
          id: `q-${pack.code}-4-qz-1`,
          prompt: pack.trueFalseStatement,
          target_text: pack.trueFalseIsTrue ? "true" : "false",
          hint: pack.grammarRuleTitle,
          explanation: pack.grammarNotes,
          audio_text: "",
          passage_text: "",
          points: 15,
          sort_order: 1,
          answers: [
            { id: `a-${pack.code}-4-qz1-1`, label: "True", value: "true", is_correct: pack.trueFalseIsTrue, sort_order: 1 },
            { id: `a-${pack.code}-4-qz1-2`, label: "False", value: "false", is_correct: !pack.trueFalseIsTrue, sort_order: 2 },
          ],
        },
      ],
    });

    // Lesson 5 Exercise: reading_comprehension
    exercises.push({
      id: `ex-${pack.code}-5-rc`,
      lesson_id: `lesson-${pack.code}-5`,
      title: "Passage Comprehension",
      exercise_type: "reading_comprehension",
      instructions: "Read the passage carefully and answer the comprehension question.",
      sort_order: 1,
      questions: [
        {
          id: `q-${pack.code}-5-rc`,
          prompt: pack.readingQuestion,
          target_text: pack.readingCorrect,
          hint: "Check the sequence of actions in the passage.",
          explanation: `Based on the passage, the correct answer is: ${pack.readingCorrect}`,
          audio_text: pack.readingPassage,
          passage_text: pack.readingPassage,
          points: 30,
          sort_order: 1,
          answers: [
            { id: `a-${pack.code}-rc-1`, label: pack.readingCorrect, value: pack.readingCorrect, is_correct: true, sort_order: 1 },
            ...pack.readingDistractors.map((d, idx) => ({
              id: `a-${pack.code}-rc-${idx + 2}`,
              label: d,
              value: d,
              is_correct: false,
              sort_order: idx + 2,
            })),
          ],
        },
      ],
    });

    exercises.push({
      id: `ex-${pack.code}-5-fb`,
      lesson_id: `lesson-${pack.code}-5`,
      title: "Contextual Vocabulary Slot",
      exercise_type: "fill_blank",
      instructions: "Choose the right word to complete the sentence.",
      sort_order: 2,
      questions: [
        {
          id: `q-${pack.code}-5-fb`,
          prompt: pack.fillBlankSentence,
          target_text: pack.fillBlankAnswer,
          hint: pack.grammarRuleTitle,
          explanation: `"${pack.fillBlankAnswer}" completes the clause accurately.`,
          audio_text: pack.fillBlankSentence.replace("___", pack.fillBlankAnswer),
          passage_text: "",
          points: 20,
          sort_order: 1,
          answers: [
            { id: `a-${pack.code}-5-fb-1`, label: pack.fillBlankAnswer, value: pack.fillBlankAnswer, is_correct: true, sort_order: 1 },
            ...pack.fillBlankDistractors.map((d, idx) => ({
              id: `a-${pack.code}-5-fb-${idx + 2}`,
              label: d,
              value: d,
              is_correct: false,
              sort_order: idx + 2,
            })),
          ],
        },
      ],
    });

    exercises.push({
      id: `ex-${pack.code}-5-pr`,
      lesson_id: `lesson-${pack.code}-5`,
      title: "Read Aloud Fluently",
      exercise_type: "pronunciation",
      instructions: "Practice reading a B1 workplace sentence smoothly into the microphone.",
      sort_order: 3,
      questions: [
        {
          id: `q-${pack.code}-5-pr`,
          prompt: pack.strategyExample,
          target_text: pack.strategyExample,
          hint: pack.strategyPhonetic,
          explanation: `"${pack.strategyExample}" — ${pack.strategyExampleEn}`,
          audio_text: pack.strategyExample,
          passage_text: "",
          points: 25,
          sort_order: 1,
          answers: [
            { id: `a-${pack.code}-5-pr-1`, label: pack.strategyExample, value: pack.strategyExample, is_correct: true, sort_order: 1 },
          ],
        },
      ],
    });

    exercises.push({
      id: `ex-${pack.code}-5-qz`,
      lesson_id: `lesson-${pack.code}-5`,
      title: "Quick Quiz: Reading Synthesis",
      exercise_type: "quick_quiz",
      instructions: "Verify key vocabulary and meaning from the passage.",
      sort_order: 4,
      questions: [
        {
          id: `q-${pack.code}-5-qz-1`,
          prompt: `What does "${pack.strategyTerm}" mean?`,
          target_text: pack.strategyMeaning,
          hint: `Example: ${pack.strategyExample}`,
          explanation: `"${pack.strategyTerm}" (${pack.strategyPhonetic}) means "${pack.strategyMeaning}".`,
          audio_text: pack.strategyTerm,
          passage_text: "",
          points: 20,
          sort_order: 1,
          answers: [
            { id: `a-${pack.code}-5-qz1-1`, label: pack.strategyMeaning, value: pack.strategyMeaning, is_correct: true, sort_order: 1 },
            { id: `a-${pack.code}-5-qz1-2`, label: pack.greetingMeaning, value: pack.greetingMeaning, is_correct: false, sort_order: 2 },
            { id: `a-${pack.code}-5-qz1-3`, label: "Depart on an overnight flight", value: "Depart on an overnight flight", is_correct: false, sort_order: 3 },
          ],
        },
      ],
    });

    // Lesson 6 (Premium B2) Exercise: translation / writing + ordering + quick quiz
    exercises.push({
      id: `ex-${pack.code}-6-wr`,
      lesson_id: `lesson-${pack.code}-6`,
      title: "Written Production",
      exercise_type: "translation",
      instructions: "Compose a natural, grammatically accurate response.",
      sort_order: 1,
      questions: [
        {
          id: `q-${pack.code}-6-wr`,
          prompt: pack.writingPrompt,
          target_text: pack.writingAnswer,
          hint: "Keep the register polite and clear.",
          explanation: `Model response: "${pack.writingAnswer}"`,
          audio_text: pack.writingAnswer,
          passage_text: "",
          points: 40,
          sort_order: 1,
          answers: [
            { id: `a-${pack.code}-wr-1`, label: pack.writingAnswer, value: pack.writingAnswer, is_correct: true, sort_order: 1 },
          ],
        },
      ],
    });

    exercises.push({
      id: `ex-${pack.code}-6-qz`,
      lesson_id: `lesson-${pack.code}-6`,
      title: "Quick Quiz: Executive Register",
      exercise_type: "quick_quiz",
      instructions: "Select the highest-clarity formal option.",
      sort_order: 2,
      questions: [
        {
          id: `q-${pack.code}-6-qz-1`,
          prompt: "Which phrase delivers a polite, formal request?",
          target_text: pack.writingAnswer,
          hint: "Review formal phrasing from this lesson.",
          explanation: `Model formal phrasing: "${pack.writingAnswer}".`,
          audio_text: pack.writingAnswer,
          passage_text: "",
          points: 20,
          sort_order: 1,
          answers: [
            { id: `a-${pack.code}-6-qz1-1`, label: pack.writingAnswer, value: pack.writingAnswer, is_correct: true, sort_order: 1 },
            { id: `a-${pack.code}-6-qz1-2`, label: pack.greetingTerm, value: pack.greetingTerm, is_correct: false, sort_order: 2 },
            { id: `a-${pack.code}-6-qz1-3`, label: pack.scheduleTerm, value: pack.scheduleTerm, is_correct: false, sort_order: 3 },
          ],
        },
      ],
    });
  }

  return { courses, lessons, vocabulary, exercises };
}
