const BASE_URL = process.env.QA_BASE_URL || "http://127.0.0.1:3000";

function extractCookie(res) {
  const setCookie = res.headers.get("set-cookie");
  if (!setCookie) return "";
  return setCookie.split(";")[0];
}

async function req(path, { method = "GET", body, cookie = "" } = {}) {
  const headers = { "Content-Type": "application/json" };
  if (cookie) headers["Cookie"] = cookie;
  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    json = { raw: text };
  }
  return { status: res.status, json, cookie: extractCookie(res) || cookie };
}

function assert(cond, msg) {
  if (!cond) throw new Error(`QA ASSERTION FAILED: ${msg}`);
}

async function run() {
  console.log(`Running LINGORA end-to-end QA suite against ${BASE_URL}...`);

  // 1. Health check
  const health = await req("/api/health");
  assert(health.status === 200 && health.json.ok && health.json.languagesCount >= 7, "Health check & seeded languages");
  console.log(`✓ Health check & ${health.json.languagesCount} languages verified`);

  // 2. Register new learner
  const uniqueEmail = `qa.learner.${Date.now()}@lingora.test`;
  const reg = await req("/api/auth/register", {
    method: "POST",
    body: {
      fullName: "QA Learner",
      email: uniqueEmail,
      password: "Password123",
      confirmPassword: "Password123",
      acceptTerms: true,
    },
  });
  assert(reg.status === 201 && reg.cookie.includes("lingora_session"), "Registration sets session cookie");
  const learnerCookie = reg.cookie;
  console.log("✓ Registration & session cookie verified");

  // 3. Verify email using dev verificationUrl token
  if (reg.json.verificationUrl) {
    const token = new URLSearchParams(reg.json.verificationUrl.split("?")[1]).get("token");
    const ver = await req("/api/auth/verify-email", {
      method: "POST",
      body: { action: "verify", token },
      cookie: learnerCookie,
    });
    assert(ver.status === 200 && ver.json.ok, "Email verification succeeds");
    console.log("✓ Email verification verified");
  }

  // 4. Onboarding persistence (single active track + multiple enrolled languages)
  const ob = await req("/api/onboarding", {
    method: "POST",
    cookie: learnerCookie,
    body: {
      preferredInterfaceLanguage: "en",
      activeLanguageId: "lang-fr",
      learningLanguageIds: ["lang-en", "lang-fr", "lang-ja"],
      activeCefrLevel: "A1",
      learningGoals: ["career", "conversation"],
      dailyGoalMinutes: 15,
    },
  });
  assert(
    ob.status === 200 &&
      ob.json.user.onboarding_completed === true &&
      Array.isArray(ob.json.user.learning_languages) &&
      ob.json.user.learning_languages.length === 3,
    "Onboarding multi-language selection saved",
  );
  console.log("✓ Onboarding multi-language persistence verified");

  // 5. Curriculum check across all 8 languages (including Thai)
  for (const code of ["en", "zh", "ja", "ko", "fr", "es", "de", "th"]) {
    const cur = await req(`/api/curriculum?language=${code}`, { cookie: learnerCookie });
    assert(cur.status === 200 && cur.json.lessons.length >= 6, `Curriculum loaded for ${code}`);
  }
  console.log("✓ 8-language CEFR curriculum verified (including Thai)");

  // 5b. Adventure Curriculum richness & CMS + completion check
  const advCur = await req("/api/adventure/curriculum", { cookie: learnerCookie });
  assert(
    advCur.status === 200 &&
      Array.isArray(advCur.json.tracks) &&
      advCur.json.tracks.length >= 8 &&
      advCur.json.tracks.every(
        (t) =>
          Array.isArray(t.units) &&
          t.units.length >= 7 &&
          t.units.every(
            (u) =>
              Array.isArray(u.stages) &&
              u.stages.length >= 2 &&
              u.stages.every((st) => Array.isArray(st.vocab) && st.vocab.length >= 5)
          )
      ),
    "All 8 languages have >= 7 Units, >= 2 stages per Unit, and >= 5 vocab cards per stage"
  );
  console.log("✓ 8-language 7-Unit Adventure curriculum (5-8 vocab/stage) verified");

  const advComp = await req("/api/adventure/complete", {
    method: "POST",
    cookie: learnerCookie,
    body: { langCode: "ja", stageId: "adv-ja-u1-s1", xpEarned: 15, accuracyPct: 100, exercisesCompleted: 4, minutesSpent: 5 },
  });
  assert(
    advComp.status === 200 &&
      advComp.json.earnedXp >= 15 &&
      advComp.json.user.total_xp >= 15 &&
      Array.isArray(advComp.json.completedStageIdsForLang) &&
      advComp.json.completedStageIdsForLang.includes("adv-ja-u1-s1"),
    "Adventure stage completion & user_adventure_progress saved"
  );
  console.log("✓ Adventure Map stage completion & Mission XP award verified");

  // 6. Pro lesson gating check (Free user cannot open lesson-fr-6)
  const lockedRes = await req("/api/lessons/lesson-fr-6", { cookie: learnerCookie });
  assert(lockedRes.status === 403 && lockedRes.json.code === "PREMIUM_REQUIRED", "Free user blocked from Pro lesson");
  console.log("✓ Subscription entitlement gate verified");

  // 7. Lesson fetch + Multi-activity validation (MC, Word Matching, Sentence Ordering, AI Speaking, Quick Quiz) + Lesson completion
  const lessonRes = await req("/api/lessons/lesson-fr-1", { cookie: learnerCookie });
  assert(
    lessonRes.status === 200 &&
      lessonRes.json.exercises.length >= 6 &&
      lessonRes.json.exercises.some((e) => e.exercise_type === "pronunciation") &&
      lessonRes.json.exercises.some((e) => e.exercise_type === "quick_quiz"),
    "Lesson-fr-1 loaded with interactive activity deck + Quick Quiz"
  );

  const mcQ = lessonRes.json.exercises[0].questions[0];
  const mcCheck = await req("/api/exercises/check", {
    method: "POST",
    cookie: learnerCookie,
    body: { questionId: mcQ.id, response: "Hello, how are you? (formal)" },
  });
  assert(mcCheck.status === 200 && mcCheck.json.isCorrect === true, "Multiple choice server validation");

  const wmQ = lessonRes.json.exercises[1].questions[0];
  const wmCheck = await req("/api/exercises/check", {
    method: "POST",
    cookie: learnerCookie,
    body: {
      questionId: wmQ.id,
      response: {
        "Bonjour, comment allez-vous ?": "Hello, how are you? (formal)",
        "Je voudrais un café": "I would like a coffee",
        "Rendez-vous": "Appointment / Meeting",
      },
    },
  });
  assert(wmCheck.status === 200 && wmCheck.json.isCorrect === true, "Word matching server validation");

  const soEx = lessonRes.json.exercises.find((e) => e.exercise_type === "sentence_ordering");
  const soCheck = await req("/api/exercises/check", {
    method: "POST",
    cookie: learnerCookie,
    body: {
      questionId: soEx.questions[0].id,
      response: ["Nous", "avons", "une", "réunion", "à", "dix", "heures"],
    },
  });
  assert(soCheck.status === 200 && soCheck.json.isCorrect === true, "Word ordering server validation");

  const prEx = lessonRes.json.exercises.find((e) => e.exercise_type === "pronunciation");
  const prCheck = await req("/api/exercises/check", {
    method: "POST",
    cookie: learnerCookie,
    body: {
      questionId: prEx.questions[0].id,
      response: prEx.questions[0].target_text,
    },
  });
  assert(
    prCheck.status === 200 &&
      prCheck.json.isCorrect === true &&
      prCheck.json.pronunciation?.score >= 90,
    "AI Pronunciation scoring & breakdown verified"
  );

  const qzEx = lessonRes.json.exercises.find((e) => e.exercise_type === "quick_quiz");
  const qzCheck = await req("/api/exercises/check", {
    method: "POST",
    cookie: learnerCookie,
    body: {
      questionId: qzEx.questions[0].id,
      response: qzEx.questions[0].target_text,
    },
  });
  assert(qzCheck.status === 200 && qzCheck.json.isCorrect === true, "Quick Quiz server validation");

  const comp = await req("/api/lessons/lesson-fr-1/complete", {
    method: "POST",
    cookie: learnerCookie,
    body: { score: 85, maxScore: 85, exercisesCompleted: 7, minutesSpent: 15, comboBonusXp: 15 },
  });
  assert(
    comp.status === 200 &&
      comp.json.earnedXp > 0 &&
      comp.json.streak >= 1 &&
      Array.isArray(comp.json.completedLessonIds) &&
      comp.json.completedLessonIds.includes("lesson-fr-1"),
    "Lesson completion, combo bonus, mission rewards & XP award"
  );
  console.log("✓ Interactive exercises, AI Speaking, Quick Quiz & lesson completion verified");

  // 8. Dashboard & Vocabulary SRS review
  const dash = await req("/api/dashboard", { cookie: learnerCookie });
  assert(dash.status === 200 && dash.json.user.total_xp >= comp.json.earnedXp, "Dashboard reflects saved XP");

  const vocabList = await req("/api/vocabulary?language=fr", { cookie: learnerCookie });
  assert(vocabList.status === 200 && vocabList.json.items.length >= 4, "French vocabulary loaded");

  const srsRes = await req("/api/vocabulary/review", {
    method: "POST",
    cookie: learnerCookie,
    body: { vocabularyId: vocabList.json.items[0].id, quality: 5 },
  });
  assert(srsRes.status === 200 && srsRes.json.intervalDays >= 1, "SM-2 SRS review saved");
  console.log("✓ Dashboard telemetry & SM-2 spaced repetition verified");

  // 8b. Notifications API check
  const notifs = await req("/api/notifications", { cookie: learnerCookie });
  assert(
    notifs.status === 200 &&
      Array.isArray(notifs.json.notifications) &&
      typeof notifs.json.unreadCount === "number",
    "Notifications GET returns array and unreadCount"
  );
  const markRead = await req("/api/notifications", {
    method: "PATCH",
    cookie: learnerCookie,
    body: {},
  });
  assert(markRead.status === 200 && markRead.json.ok, "Notifications PATCH mark all read succeeds");
  console.log("✓ Notifications API (GET & PATCH mark-read) verified");

  // 9. Learner RBAC guard against Admin API
  const forbiddenAdmin = await req("/api/admin/overview", { cookie: learnerCookie });
  assert(forbiddenAdmin.status === 403, "Regular learner blocked from Admin overview");
  const forbiddenAdvAdmin = await req("/api/admin/adventure", { cookie: learnerCookie });
  assert(forbiddenAdvAdmin.status === 403, "Regular learner blocked from Admin Adventure CMS");
  console.log("✓ Learner RBAC guard (403) verified");

  // 10. Billing configuration check (no fake upgrades) & Firebase ID token guard
  const billingCheck = await req("/api/billing", {
    method: "POST",
    cookie: learnerCookie,
    body: { planCode: "pro_monthly" },
  });
  assert(billingCheck.status === 503 && billingCheck.json.code === "STRIPE_NOT_CONFIGURED", "Stripe gating enforced without fake upgrade");
  console.log("✓ Subscription Stripe gate verified");

  const forgedFirebase = await req("/api/auth/firebase", {
    method: "POST",
    body: { idToken: "eyJhbGciOiJSUzI1NiIsImtpZCI6ImZha2UifQ.eyJzdWIiOiIxMjMifQ.ZmFrZQ" },
  });
  assert(forgedFirebase.status === 401 || forgedFirebase.status === 503, "Forged Firebase token rejected");
  const fbCfg = await req("/api/auth/firebase/config");
  assert(fbCfg.status === 200 && typeof fbCfg.json.configured === "boolean", "Firebase public runtime config endpoint OK");
  console.log("✓ Firebase token cryptographic verification gate & public config endpoint verified");

  // 11. Logout + Email Magic Link login + Admin login + Admin operations
  await req("/api/auth/logout", { method: "POST", cookie: learnerCookie });
  const afterLogout = await req("/api/dashboard", { cookie: learnerCookie });
  assert(afterLogout.status === 401, "Session invalidated after logout");

  const magicReq = await req("/api/auth/magic-link", {
    method: "POST",
    body: { email: uniqueEmail },
  });
  assert(magicReq.status === 200 && magicReq.json.devMagicLinkUrl, "Magic link issued");
  const magicToken = new URLSearchParams(magicReq.json.devMagicLinkUrl.split("?")[1]).get("token");
  const magicVerify = await req("/api/auth/magic-link/verify", {
    method: "POST",
    body: { token: magicToken },
  });
  assert(
    magicVerify.status === 200 && magicVerify.cookie.includes("lingora_session") && magicVerify.json.user.email === uniqueEmail,
    "Magic link login creates valid session"
  );
  const magicReuse = await req("/api/auth/magic-link/verify", {
    method: "POST",
    body: { token: magicToken },
  });
  assert(magicReuse.status === 400, "Magic link is strictly one-time use");
  console.log("✓ Email Magic Link issuance, one-time verification, and session verified");

  const adminLogin = await req("/api/auth/login", {
    method: "POST",
    body: { email: "admin@lingora.app", password: "AdminLingora2026!", rememberMe: true },
  });
  assert(adminLogin.status === 200 && adminLogin.json.user.role === "admin", "Admin login succeeds");

  const adminOverview = await req("/api/admin/overview", { cookie: adminLogin.cookie });
  assert(adminOverview.status === 200 && adminOverview.json.stats.usersCount >= 5, "Admin overview loaded");

  const adminUsersRes = await req("/api/admin/users", { cookie: adminLogin.cookie });
  assert(
    adminUsersRes.status === 200 &&
      Array.isArray(adminUsersRes.json.users) &&
      adminUsersRes.json.users.some((u) => u.email === uniqueEmail && u.adventure_stages_completed >= 1),
    "Admin users table includes learner Adventure stage progress"
  );

  // Admin Adventure CMS CRUD: Add custom unit -> verify live in /api/adventure/curriculum -> reset default
  const cmsBefore = await req("/api/admin/adventure", { cookie: adminLogin.cookie });
  assert(cmsBefore.status === 200 && cmsBefore.json.tracks.length >= 8, "Admin Adventure CMS loaded");
  const thTrack = cmsBefore.json.tracks.find((t) => t.code === "th");
  const customizedTh = {
    ...thTrack,
    units: [
      ...thTrack.units,
      {
        id: "adv-th-qa-unit",
        unitNumber: thTrack.units.length + 1,
        emoji: "🧪",
        theme: "violet",
        titleTh: "Unit 8: QA Custom Unit",
        titleEn: "Unit 8: QA Custom Unit",
        descTh: "ทดสอบเพิ่มบทเรียนจากระบบหลังบ้าน",
        descEn: "QA CMS unit test",
        stages: [
          {
            id: "adv-th-qa-s1",
            stageNumber: 99,
            emoji: "🌟",
            titleTh: "ด่านทดสอบจาก Admin",
            titleEn: "QA Admin Stage",
            subtitleTh: "เพิ่มจาก Admin CMS",
            xpReward: 40,
            linkedLessonId: "lesson-th-1",
            vocab: [
              {
                id: "adv-th-qa-s1-v1",
                emoji: "🧪",
                term: "ทดสอบระบบหลังบ้าน",
                phonetic: "thot-sop",
                meaningTh: "ทดสอบคำศัพท์ใหม่",
                meaningEn: "Test new vocabulary",
                exampleTarget: "ทดสอบระบบหลังบ้านสำเร็จแล้ว",
                exampleTh: "ทดสอบระบบหลังบ้านสำเร็จแล้ว",
                exampleEn: "Admin backend test succeeded",
                tokens: ["ทดสอบ", "ระบบ", "สำเร็จ"],
              },
            ],
          },
        ],
      },
    ],
  };

  const cmsSave = await req("/api/admin/adventure", {
    method: "PUT",
    cookie: adminLogin.cookie,
    body: { track: customizedTh },
  });
  assert(cmsSave.status === 200 && cmsSave.json.ok && cmsSave.json.track.units.length === 8, "Admin CMS saves custom unit");

  const publicAfterSave = await req("/api/adventure/curriculum");
  const liveTh = publicAfterSave.json.tracks.find((t) => t.code === "th");
  assert(liveTh && liveTh.units.length === 8 && liveTh.units[7].id === "adv-th-qa-unit", "Custom Admin unit immediately live on Adventure Map API");

  const cmsReset = await req("/api/admin/adventure?languageCode=th", {
    method: "DELETE",
    cookie: adminLogin.cookie,
  });
  assert(cmsReset.status === 200 && cmsReset.json.ok && cmsReset.json.restoredTrack.units.length === 7, "Admin CMS resets track cleanly to default");

  console.log("✓ Logout, Admin authentication, Learner Progress Tracking & Adventure CMS CRUD verified");

  // 12. Super Admin bootstrap demotion guard + role toggle + CEFR Curriculum CRUD (POST -> PATCH -> DELETE)
  const qaLearnerRow = adminUsersRes.json.users.find((u) => u.email === uniqueEmail);
  assert(Boolean(qaLearnerRow), "QA learner row found in /api/admin/users");

  const bootstrapAdminRow = adminUsersRes.json.users.find((u) => u.email === "admin@lingora.app");
  if (bootstrapAdminRow) {
    const demoteBootstrap = await req("/api/admin/users", {
      method: "PATCH",
      cookie: adminLogin.cookie,
      body: { userId: bootstrapAdminRow.id, role: "learner" },
    });
    assert(demoteBootstrap.status === 400, "Bootstrap Super Admin demotion blocked (400)");
  }

  const promoteRes = await req("/api/admin/users", {
    method: "PATCH",
    cookie: adminLogin.cookie,
    body: { userId: qaLearnerRow.id, role: "admin" },
  });
  assert(promoteRes.status === 200 && promoteRes.json.ok, "Admin promotes QA learner to admin");

  const demoteRes = await req("/api/admin/users", {
    method: "PATCH",
    cookie: adminLogin.cookie,
    body: { userId: qaLearnerRow.id, role: "learner" },
  });
  assert(demoteRes.status === 200 && demoteRes.json.ok, "Admin toggles QA learner back to learner");
  console.log("✓ Admin RBAC bootstrap protection & learner ↔ admin toggle verified");

  const newLessonRes = await req("/api/admin/curriculum", {
    method: "POST",
    cookie: adminLogin.cookie,
    body: {
      entity: "lesson",
      languageId: "lang-en",
      levelCode: "A1",
      category: "vocabulary",
      title: "QA Temp Lesson",
      summary: "Temporary lesson created by QA suite.",
      xpReward: 30,
      isPremium: false,
    },
  });
  assert(newLessonRes.status === 201 && newLessonRes.json.id, "Admin creates CEFR lesson");

  const patchLessonRes = await req("/api/admin/curriculum", {
    method: "PATCH",
    cookie: adminLogin.cookie,
    body: { entity: "lesson", id: newLessonRes.json.id, title: "QA Temp Lesson Updated", isPublished: false },
  });
  assert(patchLessonRes.status === 200 && patchLessonRes.json.ok, "Admin patches CEFR lesson");

  const newVocabRes = await req("/api/admin/curriculum", {
    method: "POST",
    cookie: adminLogin.cookie,
    body: {
      entity: "vocabulary",
      languageId: "lang-en",
      lessonId: newLessonRes.json.id,
      levelCode: "A1",
      term: "qa-term",
      phonetic: "kjuː eɪ",
      translation: "QA test term",
      exampleSentence: "This is a qa-term example.",
      exampleTranslation: "Example translation.",
    },
  });
  assert(newVocabRes.status === 201 && newVocabRes.json.id, "Admin creates vocabulary item");

  const patchVocabRes = await req("/api/admin/curriculum", {
    method: "PATCH",
    cookie: adminLogin.cookie,
    body: { entity: "vocabulary", id: newVocabRes.json.id, translation: "QA test term updated" },
  });
  assert(patchVocabRes.status === 200 && patchVocabRes.json.ok, "Admin patches vocabulary item");

  const newQuizRes = await req("/api/admin/curriculum", {
    method: "POST",
    cookie: adminLogin.cookie,
    body: {
      entity: "quiz",
      lessonId: newLessonRes.json.id,
      title: "QA Temp Quiz",
      exerciseType: "multiple_choice",
      prompt: "Pick QA answer",
      correctAnswer: "Alpha",
      distractor1: "Beta",
      distractor2: "Gamma",
      explanation: "Alpha is the QA expected answer.",
    },
  });
  assert(newQuizRes.status === 201 && newQuizRes.json.id, "Admin creates quiz exercise");

  const curGet = await req("/api/admin/curriculum", { cookie: adminLogin.cookie });
  assert(
    curGet.status === 200 &&
      Array.isArray(curGet.json.exercises) &&
      curGet.json.exercises.some((ex) => ex.id === newQuizRes.json.id),
    "Admin curriculum GET includes exercises list"
  );

  const delQuizRes = await req(`/api/admin/curriculum?entity=quiz&id=${newQuizRes.json.id}`, {
    method: "DELETE",
    cookie: adminLogin.cookie,
  });
  const delVocabRes = await req(`/api/admin/curriculum?entity=vocabulary&id=${newVocabRes.json.id}`, {
    method: "DELETE",
    cookie: adminLogin.cookie,
  });
  const delLessonRes = await req(`/api/admin/curriculum?entity=lesson&id=${newLessonRes.json.id}`, {
    method: "DELETE",
    cookie: adminLogin.cookie,
  });
  assert(
    delQuizRes.status === 200 && delVocabRes.status === 200 && delLessonRes.status === 200,
    "Admin deletes quiz, vocabulary, and lesson cleanly"
  );
  console.log("✓ Admin CEFR Curriculum CRUD (POST -> PATCH -> DELETE) verified");

  // 13. World Map - Advanced Language Learning verification (all 8 countries, 7 sequential modules, draft, completion, medals)
  const wmList = await req("/api/world-map", { cookie: adminLogin.cookie });
  assert(
    wmList.status === 200 &&
      Array.isArray(wmList.json.countries) &&
      wmList.json.countries.length === 8 &&
      wmList.json.countries.every((c) => c.totalModules === 7),
    "World Map API returns all 8 countries with 7 sequential modules each"
  );

  const expectedTypes = [
    "vocabulary",
    "grammar",
    "conversation",
    "listening",
    "reading",
    "writing",
    "final_exam",
  ];
  const expectedMapping = {
    th: { code: "th", locale: "th-TH", nameEn: "Thailand", prefix: "wm-th-" },
    us: { code: "en", locale: "en-GB", nameEn: "United Kingdom", prefix: "wm-en-" },
    en: { code: "en", locale: "en-GB", nameEn: "United Kingdom", prefix: "wm-en-" },
    jp: { code: "ja", locale: "ja-JP", nameEn: "Japan", prefix: "wm-ja-" },
    ja: { code: "ja", locale: "ja-JP", nameEn: "Japan", prefix: "wm-ja-" },
    kr: { code: "ko", locale: "ko-KR", nameEn: "South Korea", prefix: "wm-ko-" },
    ko: { code: "ko", locale: "ko-KR", nameEn: "South Korea", prefix: "wm-ko-" },
    cn: { code: "zh", locale: "zh-CN", nameEn: "China", prefix: "wm-zh-" },
    zh: { code: "zh", locale: "zh-CN", nameEn: "China", prefix: "wm-zh-" },
    de: { code: "de", locale: "de-DE", nameEn: "Germany", prefix: "wm-de-" },
    es: { code: "es", locale: "es-ES", nameEn: "Spain", prefix: "wm-es-" },
    fr: { code: "fr", locale: "fr-FR", nameEn: "France", prefix: "wm-fr-" },
  };
  for (const [param, exp] of Object.entries(expectedMapping)) {
    const detail = await req(`/api/world-map/${param}`, { cookie: adminLogin.cookie });
    assert(
      detail.status === 200 &&
        detail.json.track &&
        detail.json.track.code === exp.code &&
        detail.json.track.speechLocale === exp.locale &&
        detail.json.track.countryNameEn === exp.nameEn &&
        detail.json.track.modules.length === 7 &&
        detail.json.track.modules.every((m) => m.id.startsWith(exp.prefix)) &&
        expectedTypes.every((t, idx) => detail.json.track.modules[idx].type === t),
      `World Map '${param}' resolves strictly to '${exp.code}' (${exp.nameEn} / ${exp.locale}) with 7 ordered modules`
    );
  }
  const wmUnknown = await req("/api/world-map/zz", { cookie: adminLogin.cookie });
  assert(
    wmUnknown.status === 404,
    `World Map unknown country code returns 404 (never falls back to US/EN), got ${wmUnknown.status}`
  );
  console.log("✓ World Map 8-language + ISO alias strict routing & 7-module curriculum verified");

  // Test draft save/reload & completion XP/medal award using the temporary QA learner session
  const wmDraft = await req("/api/world-map/draft", {
    method: "POST",
    cookie: magicVerify.cookie,
    body: {
      countryCode: "en",
      moduleId: "wm-en-writing",
      data: { writingText: "Albeit tight, consequently a pilot works with one caveat." },
    },
  });
  assert(wmDraft.status === 200 && wmDraft.json.ok, "World Map draft saved");

  const wmDetailWithDraft = await req("/api/world-map/en", { cookie: magicVerify.cookie });
  assert(
    wmDetailWithDraft.json.drafts?.["wm-en-writing"]?.writingText?.includes("caveat"),
    "World Map draft persisted and reloaded"
  );

  const wmComp1 = await req("/api/world-map/complete", {
    method: "POST",
    cookie: magicVerify.cookie,
    body: {
      countryCode: "en",
      moduleId: "wm-en-vocab",
      difficulty: "upper_intermediate",
      score: 75,
      maxScore: 75,
      accuracyPct: 100,
      minutesSpent: 8,
    },
  });
  assert(
    wmComp1.status === 200 && wmComp1.json.earnedXp > 0 && wmComp1.json.progress.length === 1,
    "World Map module completion updates XP and progress"
  );

  const wmComp2 = await req("/api/world-map/complete", {
    method: "POST",
    cookie: magicVerify.cookie,
    body: {
      countryCode: "en",
      moduleId: "wm-en-grammar",
      difficulty: "advanced",
      score: 75,
      maxScore: 75,
      accuracyPct: 100,
      minutesSpent: 10,
    },
  });
  assert(
    wmComp2.status === 200 &&
      Array.isArray(wmComp2.json.medals) &&
      wmComp2.json.medals.includes("bronze"),
    "World Map awards bronze medal after 2 completed modules"
  );
  console.log("✓ World Map draft persistence, XP sync, and medal awards verified");

  // 14. Vocabulary Listening Studio verification (19 categories, >=100 words/cat/lang, pagination, level filter, search, learner 403, admin CRUD)
  for (const lang of ["en", "ja", "ko", "zh", "fr", "es", "de", "th"]) {
    const lsRes = await req(`/api/listening-studio?lang=${lang}&limit=36`);
    assert(
      lsRes.status === 200 &&
        Array.isArray(lsRes.json.categories) &&
        lsRes.json.categories.length >= 19 &&
        lsRes.json.categories.every((c) => Number(c.word_count) >= 100) &&
        Number(lsRes.json.total) >= 1900 &&
        Number(lsRes.json.langTotalWords) >= 1900 &&
        Array.isArray(lsRes.json.words) &&
        lsRes.json.words.length === 36,
      `Listening Studio '${lang}' returns >=19 categories, >=100 words/cat, >=1900 total (got cats=${lsRes.json.categories?.length}, total=${lsRes.json.total})`
    );
  }

  const lsLevelFilter = await req("/api/listening-studio?lang=ja&category=medical&level=C1&limit=50");
  assert(
    lsLevelFilter.status === 200 &&
      lsLevelFilter.json.total >= 15 &&
      lsLevelFilter.json.words.every((w) => w.level_code === "C1" && w.category_id === "ls-cat-medical"),
    `Listening Studio level filter (ja/medical/C1) returned ${lsLevelFilter.json.total} C1 medical words`
  );

  const lsPage2 = await req("/api/listening-studio?lang=en&page=2&limit=36");
  assert(
    lsPage2.status === 200 && lsPage2.json.page === 2 && lsPage2.json.words.length === 36,
    "Listening Studio pagination page 2 returns 36 distinct records"
  );

  const lsSearch = await req("/api/listening-studio?lang=en&q=apple");
  assert(
    lsSearch.status === 200 &&
      lsSearch.json.words.some((w) => w.term.toLowerCase().includes("apple")),
    "Listening Studio search matches 'apple'"
  );

  const lsForbidden = await req("/api/admin/listening-studio", {
    cookie: magicVerify.cookie,
  });
  assert(
    lsForbidden.status === 403,
    `Learner blocked from admin Listening Studio API (got ${lsForbidden.status})`
  );

  const newLsCat = await req("/api/admin/listening-studio", {
    method: "POST",
    cookie: adminLogin.cookie,
    body: {
      entity: "category",
      nameTh: "ดนตรี QA",
      nameEn: "Music QA",
      descriptionTh: "หมวดทดสอบระบบ",
      emoji: "🎸",
      themeColor: "pink",
    },
  });
  assert(
    newLsCat.status === 201 && newLsCat.json.id,
    "Admin creates Listening Studio category"
  );

  const newLsWord = await req("/api/admin/listening-studio", {
    method: "POST",
    cookie: adminLogin.cookie,
    body: {
      entity: "word",
      categoryId: newLsCat.json.id,
      languageCode: "en",
      term: "Guitar",
      thaiReading: "กี-ตาร์",
      meaningTh: "กีตาร์",
      meaningEn: "Guitar",
      visualEmoji: "🎸",
      exampleSentence: "She plays the guitar.",
      exampleMeaningTh: "เธอเล่นกีตาร์",
    },
  });
  assert(
    newLsWord.status === 201 && newLsWord.json.id,
    "Admin creates Listening Studio word"
  );

  const lsPublicCheck = await req(
    `/api/listening-studio?lang=en&category=${encodeURIComponent(newLsCat.json.id)}`
  );
  assert(
    lsPublicCheck.status === 200 &&
      lsPublicCheck.json.words.some((w) => w.id === newLsWord.json.id && w.thai_reading === "กี-ตาร์"),
    "Newly added Listening Studio category and word appear in public Studio API"
  );

  const lsPatchWord = await req("/api/admin/listening-studio", {
    method: "PATCH",
    cookie: adminLogin.cookie,
    body: {
      entity: "word",
      id: newLsWord.json.id,
      thaiReading: "กี-ต้า",
    },
  });
  assert(lsPatchWord.status === 200 && lsPatchWord.json.ok, "Admin updates Listening Studio word");

  const lsDelWord = await req(
    `/api/admin/listening-studio?entity=word&id=${encodeURIComponent(newLsWord.json.id)}`,
    { method: "DELETE", cookie: adminLogin.cookie }
  );
  const lsDelCat = await req(
    `/api/admin/listening-studio?entity=category&id=${encodeURIComponent(newLsCat.json.id)}`,
    { method: "DELETE", cookie: adminLogin.cookie }
  );
  assert(
    lsDelWord.status === 200 && lsDelCat.status === 200,
    "Admin deletes Listening Studio test word and category cleanly"
  );
  console.log("✓ Vocabulary Listening Studio 8-language catalog, search, RBAC, and Admin CRUD verified");

  // 15. Grammar Library verification (8 languages x A1-C2, search/filters, guest 401 guard, bookmarks, server-side grading)
  for (const lang of ["en", "ja", "ko", "zh", "fr", "es", "de", "th"]) {
    const grRes = await req(`/api/grammar?lang=${lang}`);
    const levelsPresent = new Set((grRes.json.topics || []).map((t) => t.level));
    assert(
      grRes.status === 200 &&
        grRes.json.topics.length >= 6 &&
        ["A1", "A2", "B1", "B2", "C1", "C2"].every((lv) => levelsPresent.has(lv)) &&
        grRes.json.topics.every(
          (t) =>
            t.explanationTh &&
            t.structure &&
            t.examples.length >= 2 &&
            t.commonMistakes.length >= 1 &&
            t.exercises.length >= 3
        ),
      `Grammar Library '${lang}' covers all A1–C2 levels with full lessons & exercises`
    );
  }

  const grSearch = await req("/api/grammar?lang=en&q=subjunctive");
  assert(
    grSearch.status === 200 &&
      grSearch.json.topics.some((t) => t.id === "gr-en-c2-subjunctive"),
    "Grammar Library search finds C2 Subjunctive lesson"
  );

  const grGuestBm = await req("/api/grammar/bookmark", {
    method: "POST",
    body: { topicId: "gr-en-a1-be-present" },
  });
  assert(grGuestBm.status === 401, "Guest blocked (401) from bookmarking without auth");

  const grBmOn = await req("/api/grammar/bookmark", {
    method: "POST",
    cookie: magicVerify.cookie,
    body: { topicId: "gr-ja-a1-wa-desu" },
  });
  assert(grBmOn.status === 200 && grBmOn.json.bookmarked === true, "Bookmark added");

  const grBmList = await req("/api/grammar?lang=ja&bookmarked=1", { cookie: magicVerify.cookie });
  assert(
    grBmList.status === 200 && grBmList.json.topics.some((t) => t.id === "gr-ja-a1-wa-desu"),
    "Bookmarked Grammar lesson appears under bookmarked=1 filter"
  );

  const grBmOff = await req("/api/grammar/bookmark", {
    method: "POST",
    cookie: magicVerify.cookie,
    body: { topicId: "gr-ja-a1-wa-desu" },
  });
  assert(grBmOff.status === 200 && grBmOff.json.bookmarked === false, "Bookmark toggled off");

  const grSubmit = await req("/api/grammar/complete", {
    method: "POST",
    cookie: magicVerify.cookie,
    body: {
      topicId: "gr-en-a1-be-present",
      answers: {
        "gr-en-a1-be-1": "goes",
        "gr-en-a1-be-2": "She doesn't live here.",
        "gr-en-a1-be-3": "are",
      },
    },
  });
  assert(
    grSubmit.status === 200 &&
      grSubmit.json.score === 3 &&
      grSubmit.json.maxScore === 3 &&
      grSubmit.json.accuracyPct === 100 &&
      grSubmit.json.earnedXp > 0,
    "Grammar Library server-side grading awards XP & saves 100% progress"
  );

  const grAfter = await req("/api/grammar?lang=en", { cookie: magicVerify.cookie });
  assert(
    grAfter.status === 200 &&
      grAfter.json.stats.langCompleted >= 1 &&
      grAfter.json.topics.find((t) => t.id === "gr-en-a1-be-present")?.progress?.accuracy_pct === 100,
    "Grammar Library persists progress and stats in user account"
  );
  console.log("✓ Grammar Library 8-language A1–C2, search, bookmarks, and server-side grading verified");

  // 16. Leaderboard real-only filter & Profile name + avatar editing verification
  const demoIds = new Set([
    "usr-admin-01",
    "usr-learner-01",
    "usr-peer-02",
    "usr-peer-03",
    "usr-peer-04",
  ]);
  const lbWeekly = await req("/api/leaderboard?scope=weekly", { cookie: magicVerify.cookie });
  assert(
    lbWeekly.status === 200 &&
      Array.isArray(lbWeekly.json.entries) &&
      lbWeekly.json.entries.every((e) => !demoIds.has(e.id)),
    "Leaderboard weekly excludes all seeded demo accounts"
  );
  const lbGlobal = await req("/api/leaderboard?scope=global", { cookie: magicVerify.cookie });
  assert(
    lbGlobal.status === 200 &&
      Array.isArray(lbGlobal.json.entries) &&
      lbGlobal.json.entries.every((e) => !demoIds.has(e.id)),
    "Leaderboard global excludes all seeded demo accounts"
  );
  const friendsRes = await req("/api/friends", { cookie: magicVerify.cookie });
  assert(
    friendsRes.status === 200 &&
      Array.isArray(friendsRes.json.suggestedLearners) &&
      friendsRes.json.suggestedLearners.every((s) => !demoIds.has(s.id)),
    "Suggested friends exclude all seeded demo accounts"
  );

  // Reject unsafe SVG data URL & invalid text
  const badAvatar = await req("/api/profile", {
    method: "PATCH",
    cookie: magicVerify.cookie,
    body: {
      avatarUrl: "data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=",
    },
  });
  assert(badAvatar.status === 400, `Unsafe SVG avatar data URL rejected with 400 (got ${badAvatar.status})`);

  const badTextAvatar = await req("/api/profile", {
    method: "PATCH",
    cookie: magicVerify.cookie,
    body: { avatarUrl: "not-a-valid-image-url" },
  });
  assert(badTextAvatar.status === 400, `Invalid avatar string rejected with 400 (got ${badTextAvatar.status})`);

  // Valid tiny PNG, JPEG & WEBP data URLs + display name update reflected across Profile, /me, Dashboard, and Leaderboard
  const tinyPng = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";
  const tinyJpeg = "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=";
  const tinyWebp = "data:image/webp;base64,UklGRh4AAABXRUJQVlA4TBEAAAAvAAAAAAfQ//73v/+BiOh/AAA=";

  const jpegRes = await req("/api/profile", {
    method: "PATCH",
    cookie: magicVerify.cookie,
    body: { avatarUrl: tinyJpeg },
  });
  assert(jpegRes.status === 200 && jpegRes.json.user.avatar_url === tinyJpeg, "Profile PATCH accepts JPEG data URL");

  const webpRes = await req("/api/profile", {
    method: "PATCH",
    cookie: magicVerify.cookie,
    body: { avatarUrl: tinyWebp },
  });
  assert(webpRes.status === 200 && webpRes.json.user.avatar_url === tinyWebp, "Profile PATCH accepts WEBP data URL");

  const updProfile = await req("/api/profile", {
    method: "PATCH",
    cookie: magicVerify.cookie,
    body: {
      fullName: "QA Podium Player",
      avatarUrl: tinyPng,
    },
  });
  assert(
    updProfile.status === 200 &&
      updProfile.json.user.full_name === "QA Podium Player" &&
      updProfile.json.user.avatar_url === tinyPng,
    "Profile PATCH updates both display name and avatar data URL"
  );

  const profGetCheck = await fetch(`${BASE_URL}/api/profile`, {
    headers: { Cookie: magicVerify.cookie },
  });
  const profGetJson = await profGetCheck.json();
  assert(
    profGetCheck.status === 200 &&
      (profGetCheck.headers.get("cache-control") || "").includes("no-store") &&
      profGetJson.user.avatar_url === tinyPng,
    "GET /api/profile returns fresh avatar with Cache-Control: no-store"
  );

  const meAvatarRes = await req("/api/auth/me", { cookie: magicVerify.cookie });
  assert(
    meAvatarRes.status === 200 && meAvatarRes.json.user.avatar_url === tinyPng,
    "GET /api/auth/me returns updated avatar"
  );

  const dashAvatarRes = await fetch(`${BASE_URL}/api/dashboard`, {
    headers: { Cookie: magicVerify.cookie },
  });
  const dashAvatarJson = await dashAvatarRes.json();
  assert(
    dashAvatarRes.status === 200 &&
      (dashAvatarRes.headers.get("cache-control") || "").includes("no-store") &&
      dashAvatarJson.user.avatar_url === tinyPng,
    "GET /api/dashboard returns updated avatar with Cache-Control: no-store"
  );

  const lbAfterEdit = await req("/api/leaderboard?scope=weekly", { cookie: magicVerify.cookie });
  const selfEntry = (lbAfterEdit.json.entries || []).find((e) => e.isCurrentUser);
  assert(
    selfEntry &&
      selfEntry.full_name === "QA Podium Player" &&
      selfEntry.avatar_url === tinyPng,
    "Updated display name and avatar appear live on Leaderboard API"
  );

  const clearAvatar = await req("/api/profile", {
    method: "PATCH",
    cookie: magicVerify.cookie,
    body: { avatarUrl: null },
  });
  assert(
    clearAvatar.status === 200 && clearAvatar.json.user.avatar_url === null,
    "Profile PATCH clears avatar back to null cleanly"
  );
  console.log("✓ Leaderboard real-players filter, Top-3 podium API avatars & profile name/avatar edit verified");

  // 17. Mobile auth stability checks: no-store cache headers, HTTPS vs HTTP proxy cookie flag, callback open-redirect guard
  const meCheck = await fetch(`${BASE_URL}/api/auth/me`, {
    headers: { Cookie: magicVerify.cookie },
  });
  assert(
    meCheck.status === 200 &&
      (meCheck.headers.get("cache-control") || "").includes("no-store"),
    "/api/auth/me returns Cache-Control: no-store"
  );

  const httpsLoginCheck = await fetch(`${BASE_URL}/api/auth/login`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Forwarded-Proto": "https",
      "X-Forwarded-Host": "lingora-production-8522dcca.up.railway.app",
    },
    body: JSON.stringify({
      email: "admin@lingora.app",
      password: "AdminLingora2026!",
      rememberMe: true,
    }),
  });
  const httpsSetCookie = httpsLoginCheck.headers.get("set-cookie") || "";
  assert(
    httpsLoginCheck.status === 200 && /;\s*Secure/i.test(httpsSetCookie),
    "HTTPS forwarded login sets Secure session cookie"
  );

  const httpLoginCheck = await fetch(`${BASE_URL}/api/auth/login`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Forwarded-Proto": "http",
      "X-Forwarded-Host": "localhost:3000",
    },
    body: JSON.stringify({
      email: "admin@lingora.app",
      password: "AdminLingora2026!",
      rememberMe: true,
    }),
  });
  const httpSetCookie = httpLoginCheck.headers.get("set-cookie") || "";
  assert(
    httpLoginCheck.status === 200 && !/;\s*Secure/i.test(httpSetCookie),
    "Plain HTTP local/LAN login omits Secure flag so mobile Wi-Fi testing works"
  );

  const badRedirect = await fetch(`${BASE_URL}/api/auth/callback?next=https://evil.example.com`, {
    redirect: "manual",
  });
  const badRedirectLoc = badRedirect.headers.get("location") || "";
  assert(
    badRedirect.status >= 300 &&
      badRedirect.status < 400 &&
      !badRedirectLoc.includes("evil.example.com"),
    "OAuth callback blocks external open redirects"
  );
  console.log("✓ Mobile auth stability (no-store headers, HTTPS/HTTP cookie handling, open-redirect guard) verified");

  // 18. Hearts System verification (initial 5 hearts, wrong loses 1, right keeps unchanged, 0 stops exercises, persistent)
  const freshEmail = `qa_hearts_${Date.now()}@lingora.app`;
  const freshReg = await req("/api/auth/register", {
    method: "POST",
    body: {
      fullName: "QA Hearts Player",
      email: freshEmail,
      password: "Password123",
      confirmPassword: "Password123",
      acceptTerms: true,
    },
  });
  assert(freshReg.status === 201 && freshReg.cookie, "Fresh learner registered for Hearts & Subscription QA");
  const hCookie = freshReg.cookie;

  const hInit = await req("/api/hearts", { cookie: hCookie });
  assert(
    hInit.status === 200 && hInit.json.hearts === 5 && hInit.json.maxHearts === 5 && hInit.json.isFull,
    "New learner starts with 5/5 hearts"
  );

  // Wrong answer on exercise deducts 1 heart -> 4
  const hWrong1 = await req("/api/exercises/check", {
    method: "POST",
    cookie: hCookie,
    body: { questionId: mcQ.id, response: "__definitely_wrong_answer__" },
  });
  assert(
    hWrong1.status === 200 &&
      hWrong1.json.isCorrect === false &&
      hWrong1.json.heartLost === true &&
      hWrong1.json.heartsState?.hearts === 4,
    "Wrong answer immediately deducts 1 heart (5 -> 4)"
  );

  // Correct answer does NOT deduct any heart -> still 4
  const hRight = await req("/api/exercises/check", {
    method: "POST",
    cookie: hCookie,
    body: { questionId: mcQ.id, response: "Hello, how are you? (formal)" },
  });
  assert(
    hRight.status === 200 &&
      hRight.json.isCorrect === true &&
      hRight.json.heartLost === false &&
      hRight.json.heartsState?.hearts === 4,
    "Correct answer keeps hearts unchanged at 4"
  );

  // Consume remaining 4 hearts down to 0
  for (let i = 0; i < 4; i++) {
    const stepWrong = await req("/api/exercises/check", {
      method: "POST",
      cookie: hCookie,
      body: { questionId: mcQ.id, response: "__wrong__" },
    });
    assert(stepWrong.status === 200 && stepWrong.json.heartsState?.hearts === 3 - i, `Heart decrements to ${3 - i}`);
  }

  // Persists at 0 across /api/hearts and /api/auth/me (no refresh reset)
  const hMeZero = await req("/api/auth/me", { cookie: hCookie });
  assert(hMeZero.json.user.hearts === 0, "Zero hearts persisted in user profile across reloads");

  const hBlockedEx = await req("/api/exercises/check", {
    method: "POST",
    cookie: hCookie,
    body: { questionId: mcQ.id, response: "Hello, how are you? (formal)" },
  });
  assert(
    hBlockedEx.status === 403 && hBlockedEx.json.code === "OUT_OF_HEARTS",
    "Exercises stop cleanly with 403 OUT_OF_HEARTS when hearts reach 0"
  );

  const hBlockedGrammar = await req("/api/grammar/complete", {
    method: "POST",
    cookie: hCookie,
    body: { topicId: "gr-en-a1-be-present", answers: { "gr-en-a1-be-1": "goes" } },
  });
  assert(
    hBlockedGrammar.status === 403 && hBlockedGrammar.json.code === "OUT_OF_HEARTS",
    "Grammar exercise submission blocked with 403 OUT_OF_HEARTS at 0 hearts"
  );
  console.log("✓ Hearts system (5 initial, -1 wrong, 0 right, persistent, 403 gate at 0) verified");

  // 19. 3-Tier Subscription System verification (Backend gates, Payment Order verification, Entitlements, Renewal, Cancel, Expiry Fallback)
  const gateRewardsFree = await req("/api/rewards", {
    method: "PATCH",
    cookie: hCookie,
    body: { activeFrame: "gold_crown" },
  });
  assert(gateRewardsFree.status === 403 && gateRewardsFree.json.code === "SUBSCRIPTION_REQUIRED", "Free user blocked from Premium Rewards (403)");

  const gateExamFree = await req("/api/exam-prep", { cookie: hCookie });
  assert(gateExamFree.status === 403 && gateExamFree.json.code === "SUBSCRIPTION_REQUIRED", "Free user blocked from Exam Preparation (403)");

  const gateAiFree = await req("/api/ai-conversation", { cookie: hCookie });
  assert(gateAiFree.status === 403 && gateAiFree.json.code === "SUBSCRIPTION_REQUIRED", "Free user blocked from AI Conversation (403)");

  // Create PromptPay order for Premium Rewards (39 THB) + submit proof -> MUST remain locked until Admin verifies!
  const ordCreate = await req("/api/billing/orders", {
    method: "POST",
    cookie: hCookie,
    body: { planCode: "premium_rewards", actionKind: "subscribe" },
  });
  assert(
    ordCreate.status === 201 &&
      ordCreate.json.order?.status === "pending_payment" &&
      ordCreate.json.order?.amount_thb === 39,
    "PromptPay order created for Premium Rewards (39 THB)"
  );

  const ordProof = await req("/api/billing/orders", {
    method: "PATCH",
    cookie: hCookie,
    body: { orderId: ordCreate.json.order.id, proofNote: "KBANK REF 991234" },
  });
  assert(
    ordProof.status === 200 && ordProof.json.order?.status === "pending_verification",
    "Payment proof submitted -> status pending_verification"
  );

  const gatePendingOrder = await req("/api/rewards", {
    method: "PATCH",
    cookie: hCookie,
    body: { activeFrame: "gold_crown" },
  });
  assert(gatePendingOrder.status === 403, "Plan remains locked BEFORE payment is verified");

  // Admin verifies & approves payment order -> unlocks Premium Rewards only
  const ordApprove = await req("/api/admin/subscriptions", {
    method: "POST",
    cookie: adminLogin.cookie,
    body: { action: "approve_order", orderId: ordCreate.json.order.id, durationDays: 30 },
  });
  assert(ordApprove.status === 200 && ordApprove.json.ok, "Admin verifies payment and unlocks Premium Rewards");

  const equipOk = await req("/api/rewards", {
    method: "PATCH",
    cookie: hCookie,
    body: { activeFrame: "gold_crown", activeTheme: "royal_indigo", activeMedal: "medal_vip_crown" },
  });
  assert(
    equipOk.status === 200 &&
      equipOk.json.user.active_frame === "gold_crown" &&
      equipOk.json.user.has_premium_rewards === true,
    "Premium Rewards holder equips frame, theme, and medal"
  );
  const stillBlockedExam = await req("/api/exam-prep", { cookie: hCookie });
  assert(stillBlockedExam.status === 403, "Premium Rewards user still blocked from Exam Preparation (403)");

  // Grant Exam Preparation (99 THB) -> unlocks Exam Prep Room, still blocks AI Conversation
  const grantExam = await req("/api/admin/subscriptions", {
    method: "POST",
    cookie: adminLogin.cookie,
    body: { action: "grant_plan", userId: freshReg.json.user.id, planCode: "exam_prep", durationDays: 30 },
  });
  assert(grantExam.status === 200 && grantExam.json.ok, "Exam Preparation granted");

  const startExamRes = await req("/api/exam-prep?mode=start&lang=en&level=A1&count=8", { cookie: hCookie });
  assert(
    startExamRes.status === 200 && startExamRes.json.exam?.questions?.length >= 4,
    "Exam Prep holder can start timed mock exam"
  );
  const submitExamRes = await req("/api/exam-prep", {
    method: "POST",
    cookie: hCookie,
    body: {
      languageCode: "en",
      levelCode: "A1",
      durationSeconds: 95,
      questionIds: startExamRes.json.exam.questions.map((q) => q.id),
      answers: {},
    },
  });
  assert(
    submitExamRes.status === 200 &&
      submitExamRes.json.categoryBreakdown &&
      Array.isArray(submitExamRes.json.weakestCategories),
    "Exam Prep submission grades & returns category weakness analysis"
  );
  const stillBlockedAi = await req("/api/ai-conversation", { cookie: hCookie });
  assert(stillBlockedAi.status === 403, "Exam Prep user still blocked from AI Conversation (403)");

  // Grant AI Conversation (199 THB) -> unlocks AI Chat + includes ALL Premium & Exam benefits
  const grantAi = await req("/api/admin/subscriptions", {
    method: "POST",
    cookie: adminLogin.cookie,
    body: { action: "grant_plan", userId: freshReg.json.user.id, planCode: "ai_conversation", durationDays: 30 },
  });
  assert(grantAi.status === 200 && grantAi.json.ok, "AI Conversation granted");

  const aiSession = await req("/api/ai-conversation", {
    method: "POST",
    cookie: hCookie,
    body: { action: "create_session", languageCode: "en", cefrLevel: "B1", scenarioId: "airport" },
  });
  assert(aiSession.status === 201 && aiSession.json.session?.id, "AI Conversation session created");

  const aiChat = await req("/api/ai-conversation", {
    method: "POST",
    cookie: hCookie,
    body: {
      action: "send_message",
      sessionId: aiSession.json.session.id,
      message: "i want window seat please",
    },
  });
  assert(
    aiChat.status === 200 &&
      aiChat.json.analysis?.mistakes?.length >= 1 &&
      aiChat.json.quota?.used === 1 &&
      aiChat.json.quota?.remaining === 199,
    "AI Conversation analyzes mistakes and decrements monthly quota (200 -> 199)"
  );

  // Expiry Fallback check: expire AI Conversation grant -> MUST automatically revert to remaining Exam Prep grant!
  const billingNow = await req("/api/billing", { cookie: hCookie });
  const aiGrant = (billingNow.json.activeGrants || []).find((g) => g.plan_code === "ai_conversation");
  assert(Boolean(aiGrant), "Active AI Conversation grant found in /api/billing");

  const expireAi = await req("/api/admin/subscriptions", {
    method: "POST",
    cookie: adminLogin.cookie,
    body: { action: "expire_grant", userId: freshReg.json.user.id, grantId: aiGrant.id },
  });
  assert(expireAi.status === 200, "Expired AI Conversation grant");

  const afterFallback = await req("/api/billing", { cookie: hCookie });
  assert(
    afterFallback.json.entitlements?.effectivePlanCode === "exam_prep" &&
      afterFallback.json.entitlements?.hasExamPrep === true &&
      afterFallback.json.entitlements?.hasAiConversation === false,
    "When AI Conversation expires, user cleanly reverts to remaining Exam Preparation tier"
  );
  const aiReblocked = await req("/api/ai-conversation", { cookie: hCookie });
  assert(aiReblocked.status === 403, "Expired AI Conversation immediately blocked by backend (403)");

  // Cancel remaining Exam Prep grant immediately -> reverts to remaining Premium Rewards, then cancel that -> reverts to Free!
  await req("/api/billing/cancel", {
    method: "POST",
    cookie: hCookie,
    body: { action: "cancel_immediate" },
  });
  const afterExamCancel = await req("/api/billing", { cookie: hCookie });
  assert(
    afterExamCancel.json.entitlements?.effectivePlanCode === "premium_rewards" &&
      afterExamCancel.json.entitlements?.hasExamPrep === false &&
      afterExamCancel.json.entitlements?.hasPremiumRewards === true,
    "After canceling Exam Prep, user reverts to remaining Premium Rewards"
  );
  await req("/api/billing/cancel", {
    method: "POST",
    cookie: hCookie,
    body: { action: "cancel_immediate" },
  });
  const afterAllCancel = await req("/api/auth/me", { cookie: hCookie });
  assert(
    afterAllCancel.json.user.active_plan_code === "free" &&
      afterAllCancel.json.user.subscription_tier === "free" &&
      afterAllCancel.json.user.active_frame === "none",
    "After all paid grants end, user reverts cleanly to free and resets active frame"
  );
  console.log("✓ 3-Tier Subscription system (gates, payment verify, Exam Prep, AI Chat, expiry & cancel fallback) verified");

  // 20. Persistent Auth, Snapshot Integrity & Re-Login Stability across Sessions
  assert(
    health.json.persistence?.walMode === true &&
      Number(health.json.persistence?.dbFileBytes || 0) > 0 &&
      Number(health.json.persistence?.profilesCount || 0) >= 1,
    "Health endpoint exposes WAL persistence & backup diagnostics"
  );

  const persistEmail = `qa.Persist.${Date.now()}@Lingora.Test`;
  const persistReg = await req("/api/auth/register", {
    method: "POST",
    body: {
      fullName: "Persist Tester",
      email: persistEmail,
      password: "Password123",
      confirmPassword: "Password123",
      acceptTerms: true,
    },
  });
  assert(persistReg.status === 201 && persistReg.json.user?.id, "Persist test user registered");
  const originalUid = persistReg.json.user.id;
  let pCookie = persistReg.cookie;

  const pOnboard = await req("/api/onboarding", {
    method: "POST",
    cookie: pCookie,
    body: {
      preferredInterfaceLanguage: "th",
      activeLanguageId: "lang-en",
      learningLanguageIds: ["lang-en", "lang-ja"],
      activeCefrLevel: "A2",
      learningGoals: ["travel", "career"],
      dailyGoalMinutes: 20,
    },
  });
  assert(pOnboard.status === 200 && pOnboard.json.user?.onboarding_completed, "Persist onboarding saved");

  const pAdv = await req("/api/adventure/complete", {
    method: "POST",
    cookie: pCookie,
    body: {
      langCode: "ja",
      stageId: "adv-ja-u1-s1",
      xpEarned: 25,
      accuracyPct: 100,
      exercisesCompleted: 4,
      minutesSpent: 5,
    },
  });
  assert(pAdv.status === 200 && Number(pAdv.json.user?.total_xp || 0) >= 25, "Adventure XP saved before re-login");

  const snapRes = await req("/api/progress/snapshot?compact=1", { cookie: pCookie });
  assert(
    snapRes.status === 200 &&
      snapRes.json.snapshot?.sourceUserId === originalUid &&
      Number(snapRes.json.snapshot?.totalXp || 0) >= 25 &&
      snapRes.json.snapshot?.adventureProgress?.ja?.completedStageIds?.includes("adv-ja-u1-s1"),
    "Progress snapshot captures complete account state cleanly"
  );

  // Logout then sign back in using mixed-case email -> MUST resolve to exact same user ID & progress
  const pLogout = await req("/api/auth/logout", { method: "POST", cookie: pCookie });
  assert(pLogout.status === 200, "Persist user logged out cleanly");

  const pRelogin = await req("/api/auth/login", {
    method: "POST",
    body: {
      email: persistEmail.toUpperCase(),
      password: "Password123",
      rememberMe: true,
    },
  });
  assert(
    pRelogin.status === 200 &&
      pRelogin.json.user?.id === originalUid &&
      Number(pRelogin.json.user?.total_xp || 0) >= 25 &&
      pRelogin.json.user?.onboarding_completed === true,
    "Re-login with mixed-case email resolves identical user.id and preserves all progress"
  );
  pCookie = pRelogin.cookie;

  const snapAfter = await req("/api/progress/snapshot", { cookie: pCookie });
  assert(
    snapAfter.status === 200 &&
      snapAfter.json.snapshot?.adventureProgress?.ja?.completedStageIds?.includes("adv-ja-u1-s1"),
    "Snapshot remains intact after logout and re-login"
  );
  console.log("✓ Persistent auth, WAL diagnostics, progress snapshot & cross-session continuity verified");

  // 21. Admin Subscription Management & AI Profile Frame Studio verification
  const adminSubForbidden = await req("/api/admin/subscriptions", { cookie: pCookie });
  assert(
    adminSubForbidden.status === 403,
    "Non-admin learner strictly blocked from /api/admin/subscriptions (403)"
  );

  const selfPromoteForbidden = await req("/api/admin/users", {
    method: "PATCH",
    cookie: pCookie,
    body: { userId: originalUid, role: "admin" },
  });
  assert(
    selfPromoteForbidden.status === 403,
    "Non-admin learner cannot self-promote role to admin (403)"
  );

  const freeBasicFrameOk = await req("/api/rewards", {
    method: "PATCH",
    cookie: pCookie,
    body: { activeFrame: "basic_sky" },
  });
  assert(
    freeBasicFrameOk.status === 200 && freeBasicFrameOk.json.user?.active_frame === "basic_sky",
    "Free user can equip basic free profile frame"
  );

  const freeAiFrameBlocked = await req("/api/ai-frames/generate", {
    method: "POST",
    cookie: pCookie,
    body: { prompt: "Gold neon border", style: "Luxury" },
  });
  assert(
    freeAiFrameBlocked.status === 403 && freeAiFrameBlocked.json.code === "SUBSCRIPTION_REQUIRED",
    "Free user blocked from AI Frame generation on backend (403)"
  );

  const adminGrantPrem = await req("/api/admin/subscriptions", {
    method: "POST",
    cookie: adminLogin.cookie,
    body: { action: "grant_plan", userId: originalUid, planCode: "premium_rewards", durationDays: 30 },
  });
  assert(adminGrantPrem.status === 200 && adminGrantPrem.json.ok, "Admin grants Premium Rewards for AI Frame Studio");

  const aiStudioInit = await req("/api/ai-frames", { cookie: pCookie });
  assert(
    aiStudioInit.status === 200 &&
      aiStudioInit.json.unlocked === true &&
      aiStudioInit.json.quota?.quotaLimit === 10 &&
      Array.isArray(aiStudioInit.json.styles) &&
      aiStudioInit.json.styles.length === 9,
    "AI Frame Studio unlocks with 9 styles and 10/month quota for Premium Rewards"
  );

  const aiGenRes = await req("/api/ai-frames/generate", {
    method: "POST",
    cookie: pCookie,
    body: { prompt: "ขอบทองประกายเพชรเรืองแสง", style: "Luxury" },
  });
  assert(
    aiGenRes.status === 200 &&
      aiGenRes.json.preview?.imageDataUrl?.startsWith("data:image/png;base64,") &&
      aiGenRes.json.quota?.quotaUsed === 1 &&
      aiGenRes.json.quota?.quotaRemaining === 9,
    "AI Frame Studio generates genuine PNG frame and decrements monthly quota"
  );
  const pngBytes = Buffer.from(
    aiGenRes.json.preview.imageDataUrl.slice("data:image/png;base64,".length),
    "base64"
  );
  assert(
    pngBytes[0] === 0x89 && pngBytes[1] === 0x50 && pngBytes[2] === 0x4e && pngBytes[3] === 0x47,
    "Generated AI frame binary payload has valid PNG magic header"
  );

  const aiRateLimit = await req("/api/ai-frames/generate", {
    method: "POST",
    cookie: pCookie,
    body: { prompt: "Cyberpunk blue glow", style: "Cyberpunk" },
  });
  assert(
    aiRateLimit.status === 429 && aiRateLimit.json.code === "RATE_LIMITED",
    "Rapid duplicate AI Frame clicks prevented with 429 rate guard"
  );

  const aiSaveEquip = await req("/api/ai-frames", {
    method: "POST",
    cookie: pCookie,
    body: {
      action: "save",
      prompt: aiGenRes.json.preview.prompt,
      style: aiGenRes.json.preview.style,
      title: aiGenRes.json.preview.title,
      imageDataUrl: aiGenRes.json.preview.imageDataUrl,
      provider: aiGenRes.json.preview.provider,
      equip: true,
    },
  });
  assert(
    aiSaveEquip.status === 201 &&
      aiSaveEquip.json.user?.active_frame === `ai:${aiSaveEquip.json.frame.id}` &&
      aiSaveEquip.json.user?.active_frame_image?.startsWith("data:image/png;base64,"),
    "Saved AI frame persists and equips cleanly on user profile"
  );

  const snapWithFrame = await req("/api/progress/snapshot", { cookie: pCookie });
  assert(
    snapWithFrame.status === 200 &&
      snapWithFrame.json.snapshot?.activeFrame === `ai:${aiSaveEquip.json.frame.id}` &&
      snapWithFrame.json.snapshot?.aiProfileFrames?.length >= 1,
    "Cloud progress snapshot persists equipped AI frame and saved frames gallery"
  );

  const adminSubDashboard = await req("/api/admin/subscriptions", { cookie: adminLogin.cookie });
  assert(
    adminSubDashboard.status === 200 &&
      typeof adminSubDashboard.json.summary?.totalRevenueThb === "number" &&
      Array.isArray(adminSubDashboard.json.subscribers) &&
      adminSubDashboard.json.subscribers.some((s) => s.userId === originalUid && s.statusCategory === "Active") &&
      Array.isArray(adminSubDashboard.json.activityLogs) &&
      adminSubDashboard.json.activityLogs.some((l) => l.action === "grant_plan" && l.target_user_id === originalUid),
    "Admin Subscriptions API returns real DB subscribers, revenue, status breakdown & admin activity logs"
  );

  const adminSubDetail = await req(
    `/api/admin/subscriptions?detailUserId=${encodeURIComponent(originalUid)}`,
    { cookie: adminLogin.cookie }
  );
  assert(
    adminSubDetail.status === 200 &&
      adminSubDetail.json.detail?.user?.id === originalUid &&
      adminSubDetail.json.detail?.resolved?.activeGrants?.length >= 1,
    "Admin Subscription per-user detail inspection returns full live DB grants & orders"
  );
  const targetGrantId = adminSubDetail.json.detail.resolved.activeGrants[0].id;

  const adminExtend = await req("/api/admin/subscriptions", {
    method: "POST",
    cookie: adminLogin.cookie,
    body: { action: "extend_grant", userId: originalUid, grantId: targetGrantId, durationDays: 15 },
  });
  assert(adminExtend.status === 200 && adminExtend.json.ok, "Admin extends grant duration & logs action");

  const adminCancelGrant = await req("/api/admin/subscriptions", {
    method: "POST",
    cookie: adminLogin.cookie,
    body: { action: "cancel_grant", userId: originalUid, grantId: targetGrantId },
  });
  assert(adminCancelGrant.status === 200 && adminCancelGrant.json.ok, "Admin cancels grant immediately");

  const meAfterCancel = await req("/api/auth/me", { cookie: pCookie });
  assert(
    meAfterCancel.json.user?.active_frame === "none" &&
      meAfterCancel.json.user?.active_frame_image === null,
    "After subscription ends, custom AI frame safely reverts to none"
  );
  console.log("✓ Admin Subscription Management (RBAC, audit logs, real DB stats) & AI Frame Studio (PNG + quota) verified");

  // 22. TrueMoney Wallet (0655318935) Payment Order + Admin Approval -> Unlocks Premium
  const billingConfig = await req("/api/billing", { cookie: pCookie });
  assert(
    billingConfig.status === 200 &&
      billingConfig.json.trueMoneyConfigured === true &&
      billingConfig.json.trueMoneyWalletPhone === "0655318935",
    "Billing API exposes TrueMoney Wallet phone 0655318935"
  );

  const tmOrder = await req("/api/billing/orders", {
    method: "POST",
    cookie: pCookie,
    body: {
      planCode: "ai_conversation",
      actionKind: "subscribe",
      paymentMethod: "truemoney",
    },
  });
  assert(
    tmOrder.status === 201 &&
      tmOrder.json.order?.payment_method === "truemoney" &&
      tmOrder.json.order?.reference_code?.startsWith("TM-") &&
      tmOrder.json.order?.amount_thb === 199 &&
      tmOrder.json.trueMoney?.phone === "0655318935",
    "TrueMoney Wallet order created for 199 THB to 0655318935"
  );

  const dummySlipPng =
    "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";
  const tmProof = await req("/api/billing/orders", {
    method: "PATCH",
    cookie: pCookie,
    body: {
      orderId: tmOrder.json.order.id,
      proofNote: "TrueMoney Wallet 20:30 Ref TM998877",
      slipUrl: dummySlipPng,
    },
  });
  assert(
    tmProof.status === 200 &&
      tmProof.json.order?.status === "pending_verification" &&
      tmProof.json.order?.payment_slip_url?.startsWith("data:image/png;base64,"),
    "TrueMoney payment proof & slip submitted -> moves to pending_verification"
  );

  const adminNotifs = await req("/api/notifications", { cookie: adminLogin.cookie });
  assert(
    adminNotifs.status === 200 &&
      Array.isArray(adminNotifs.json.notifications) &&
      adminNotifs.json.notifications.some(
        (n) => n.kind === "admin_payment" && n.body?.includes(tmOrder.json.order.reference_code)
      ),
    "Admin receives notification when learner submits TrueMoney Wallet payment proof"
  );

  const blockedBeforeAdminOk = await req("/api/ai-conversation", { cookie: pCookie });
  assert(
    blockedBeforeAdminOk.status === 403,
    "Premium remains locked until Admin approves TrueMoney order"
  );

  const tmApprove = await req("/api/admin/subscriptions", {
    method: "POST",
    cookie: adminLogin.cookie,
    body: { action: "approve_order", orderId: tmOrder.json.order.id, durationDays: 30 },
  });
  assert(tmApprove.status === 200 && tmApprove.json.ok, "Admin approves TrueMoney payment order");

  const meAfterTmApprove = await req("/api/auth/me", { cookie: pCookie });
  assert(
    meAfterTmApprove.json.user?.active_plan_code === "ai_conversation" &&
      meAfterTmApprove.json.user?.has_premium_rewards === true &&
      meAfterTmApprove.json.user?.has_ai_conversation === true,
    "User unlocks Premium + AI Conversation after Admin verifies TrueMoney Wallet order"
  );
  console.log("✓ TrueMoney Wallet (0655318935) order, slip upload, admin notification & approval verified");

  console.log("\nALL LINGORA QA CHECKS PASSED!");
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
