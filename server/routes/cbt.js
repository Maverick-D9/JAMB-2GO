const express = require("express");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const router = express.Router();
const CbtResult = require("../models/CbtResult");
const User = require("../models/User");
const UnifiedQuestion = require("../unified/unifiedQuestion.model");
const VITALS = require("../config/vitals");

// === ALL TUNABLES FROM VITALS - DO NOT HARDCODE HERE ===
const CBT = VITALS.CBT;
const DAILY_LIMIT = CBT.DAILY_LIMIT;
const ADMIN_PASS = VITALS.ADMIN.PASSWORD;
const JWT_SECRET = VITALS.AUTH.JWT_SECRET;

const CONFIG_PATH = path.join(__dirname, `../${VITALS.SYSTEM.CBT_CONFIG_FILE}`);

let CONFIG = {
  enabled: CBT.ENABLED,
  durationMinutes: CBT.DURATION_MINUTES,
  questionsPerSubject: CBT.QUESTIONS_PER_SUBJECT,
};
try {
  if (fs.existsSync(CONFIG_PATH)) {
    CONFIG = JSON.parse(fs.readFileSync(CONFIG_PATH, "utf8"));
  } else {
    fs.writeFileSync(CONFIG_PATH, JSON.stringify(CONFIG, null, 2));
  }
} catch (e) {
  console.log("Config load error, using default");
}
function saveConfig() {
  try {
    fs.writeFileSync(CONFIG_PATH, JSON.stringify(CONFIG, null, 2));
  } catch (e) {}
}
function checkAdminPassword(req) {
  const passHeader =
    req.headers["x-admin-password"] ||
    req.body?.adminPassword ||
    req.query?.adminPassword;
  return passHeader && passHeader === ADMIN_PASS;
}

let cbtBankCache = {};
function parseCSV(txt) {
  const allLines = txt.trim().split("\n");
  const header = allLines[0]
    .split(/,(?=(?:[^"]*"[^"]*")*[^"]*$)/)
    .map((h) => h.replace(/^"|"$/g, "").trim().toLowerCase());
  const idx = (name) => header.indexOf(name);
  const iQ = idx("question_text");
  const iA = idx("option_a");
  const iB = idx("option_b");
  const iC = idx("option_c");
  const iD = idx("option_d");
  const iCorrect = idx("correct");
  const iExpl = idx("explanation");
  const iTopic = idx("topic");
  const iDiag =
    idx("diagram_url") !== -1 ? idx("diagram_url") : idx("diagramurl");

  const lines = allLines.slice(1);
  return lines
    .map((line) => {
      const cols = line
        .split(/,(?=(?:[^"]*"[^"]*")*[^"]*$)/)
        .map((s) => s.replace(/^"|"$/g, "").trim());
      if (cols.length < 6) return null;
      const get = (i, fallback = "") =>
        i >= 0 && i < cols.length ? cols[i] : fallback;
      return {
        question_text: get(iQ !== -1 ? iQ : 0),
        option_a: get(iA !== -1 ? iA : 1),
        option_b: get(iB !== -1 ? iB : 2),
        option_c: get(iC !== -1 ? iC : 3),
        option_d: get(iD !== -1 ? iD : 4),
        correct_answer:
          get(iCorrect !== -1 ? iCorrect : 5, "A")
            .toUpperCase()
            .match(/[ABCD]/)?.[0] || "A",
        subject: "",
        explanation: get(iExpl, ""),
        topic: get(iTopic, ""),
        diagramUrl: get(iDiag, ""),
        diagram_url: get(iDiag, ""),
      };
    })
    .filter(Boolean);
}
function findFileSync(sub) {
  const tries = [
    path.join(__dirname, `../${VITALS.SYSTEM.QUESTIONS_FOLDER}/${sub}.csv`),
    path.join(__dirname, `../data/${sub}.csv`),
    path.join(__dirname, `../${sub}.csv`),
  ];
  for (const p of tries) if (fs.existsSync(p)) return p;
  return null;
}
function loadAllCbtBanks() {
  cbtBankCache = {};
  CBT.SUBJECTS.forEach((sub) => {
    const file = findFileSync(sub);
    if (file) {
      try {
        cbtBankCache[sub] = parseCSV(fs.readFileSync(file, "utf8"));
      } catch (e) {}
    }
  });
  if (cbtBankCache["mathematics"] && !cbtBankCache["maths"])
    cbtBankCache["maths"] = cbtBankCache["mathematics"];
  if (cbtBankCache["maths"] && !cbtBankCache["mathematics"])
    cbtBankCache["mathematics"] = cbtBankCache["maths"];
}
loadAllCbtBanks();

const DUMMY = {
  english: Array.from({ length: 60 }, (_, i) => ({
    question_text: `English Q${i + 1}`,
    option_a: "Sad",
    option_b: "Joyful",
    option_c: "Angry",
    option_d: "Tired",
    correct_answer: "B",
    subject: "english",
  })),
  mathematics: Array.from({ length: 60 }, (_, i) => ({
    question_text: `Maths Q${i + 1}`,
    option_a: `${i + 5}`,
    option_b: `${i + 8}`,
    option_c: `${i + 2 * i}`,
    option_d: `${i + 10}`,
    correct_answer: "B",
    subject: "mathematics",
  })),
};

function strongShuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = crypto.randomInt(0, i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
async function getQs(subject, n) {
  const key = subject.toLowerCase();

  // --- A. Get CSV bank (old way) ---
  let csvBank = cbtBankCache[key] || [];
  if (csvBank.length === 0) {
    const alias =
      key === "maths" ? "mathematics" : key === "mathematics" ? "maths" : null;
    if (alias) csvBank = cbtBankCache[alias] || [];
  }
  // Normalize CSV to same shape
  let csvQs = csvBank.map((q) => ({
    question_text: q.question_text,
    option_a: q.option_a,
    option_b: q.option_b,
    option_c: q.option_c,
    option_d: q.option_d,
    correct_answer: q.correct_answer,
    subject: q.subject || subject,
    explanation: q.explanation || "",
    diagramUrl: q.diagramUrl || q.diagram_url || q.diagram || "",
    diagram_url: q.diagramUrl || q.diagram_url || q.diagram || "",
    topic: q.topic || "",
    source: "csv",
  }));

  // --- B. Get Unified Vault bank (MongoDB) ---
  let unifiedQs = [];
  try {
    // Try both "mathematics" and "maths" etc because subject name fit differ
    const subjectRegex = new RegExp(`^${key}$`, "i");
    const docs = await UnifiedQuestion.find({ subject: subjectRegex }).lean();
    unifiedQs = docs.map((q) => {
      // Normalize correct: fit be "A" or "optionA" or "A - ..."
      let corr = (q.correct || "A").toString().trim().toUpperCase();
      if (corr.includes("OPTIONA") || corr === "A") corr = "A";
      else if (corr.includes("OPTIONB") || corr === "B") corr = "B";
      else if (corr.includes("OPTIONC") || corr === "C") corr = "C";
      else if (corr.includes("OPTIOND") || corr === "D") corr = "D";
      else corr = corr.match(/[ABCD]/)?.[0] || "A";

      return {
        question_text: q.questionText,
        option_a: q.optionA,
        option_b: q.optionB,
        option_c: q.optionC,
        option_d: q.optionD,
        correct_answer: corr,
        subject: q.subject || subject,
        explanation: q.explanation || "",
        diagramUrl: q.diagramUrl || q.diagram_url || q.diagram || "",
        diagram_url: q.diagramUrl || q.diagram_url || q.diagram || "",
        topic: q.topic || "",
        difficulty: q.difficulty || "medium",
        source: "unified",
      };
    });
  } catch (e) {
    console.log("Unified fetch error:", e.message);
  }

  // --- C. Combine + Remove Duplicate (same question_text) ---
  const seen = new Set();
  const combined = [];
  for (const q of [...unifiedQs, ...csvQs]) {
    const clean = (q.question_text || "").trim().toLowerCase().slice(0, 80);
    if (!clean || seen.has(clean)) continue;
    seen.add(clean);
    combined.push(q);
  }

  // --- D. If both empty, use DUMMY ---
  let bank = combined;
  if (bank.length === 0) bank = DUMMY[key] || DUMMY.english;

  // --- E. Shuffle combined bank, pick N ---
  let shuffledBank = strongShuffle(bank);
  const picked = shuffledBank.slice(0, Math.min(n, bank.length));

  // --- F. Shuffle options per question (same as before, but keep diagramUrl) ---
  return picked.map((q, idx) => {
    const correctLetter = (q.correct_answer || "A").toUpperCase();
    const options = [
      { letter: "A", text: q.option_a },
      { letter: "B", text: q.option_b },
      { letter: "C", text: q.option_c },
      { letter: "D", text: q.option_d },
    ];
    const correctText =
      options.find((o) => o.letter === correctLetter)?.text || options[0].text;
    const shuffledOpts = strongShuffle(options);
    let newCorrect = "A";
    const newOptionsMap = {};
    ["A", "B", "C", "D"].forEach((newLetter, i) => {
      newOptionsMap["option_" + newLetter.toLowerCase()] = shuffledOpts[i].text;
      if (shuffledOpts[i].text === correctText) newCorrect = newLetter;
    });
    return {
      question_text: q.question_text,
      subject: q.subject || subject,
      explanation: q.explanation || "",
      diagramUrl: q.diagramUrl || q.diagram_url || q.diagram || "",
      diagram_url: q.diagramUrl || q.diagram_url || q.diagram || "",
      topic: q.topic || "",
      source: q.source || "csv",
      ...newOptionsMap,
      correct_answer: newCorrect,
      id:
        subject +
        "-" +
        crypto.randomBytes(4).toString("hex") +
        "-" +
        idx +
        "-" +
        Date.now(),
    };
  });
}
router.get("/config", (req, res) => res.json(CONFIG));
router.put("/config", (req, res) => {
  if (!checkAdminPassword(req))
    return res.status(401).json({ error: "Unauthorized" });
  const { enabled, durationMinutes, questionsPerSubject } = req.body;
  if (typeof enabled !== "undefined") CONFIG.enabled = !!enabled;
  if (durationMinutes) CONFIG.durationMinutes = parseInt(durationMinutes);
  if (questionsPerSubject)
    CONFIG.questionsPerSubject = parseInt(questionsPerSubject);
  saveConfig();
  res.json({ success: true, config: CONFIG });
});

function getLagosDateString() {
  return new Date().toLocaleDateString("en-CA", { timeZone: "Africa/Lagos" });
}

async function checkSubscription(req, res, next) {
  if (checkAdminPassword(req)) return next();
  const userId =
    req.body?.userId ||
    req.body?.username ||
    req.query?.userId ||
    req.headers["x-user-id"] ||
    req.headers["x-user-email"] ||
    (req.headers["authorization"] || "").replace("Bearer ", "");
  if (!userId)
    return res.status(401).json({ error: "Login required", code: "NO_USER" });
  try {
    let user = null;
    try {
      if (userId.includes(".")) {
        const jwt = require("jsonwebtoken");
        const payload = jwt.verify(userId, JWT_SECRET);
        user = await User.findOne({ userId: payload.userId });
      }
    } catch (e) {}
    if (!user) {
      user = await User.findByIdCustom(userId);
      if (!user) user = await User.findByEmail(userId);
    }
    if (!user)
      return res.status(403).json({
        error: VITALS.MESSAGES.ACCESS_DENIED_SUB,
        code: "SUBSCRIPTION_REQUIRED",
      });
    const access = User.checkUserAccess(user);
    if (
      (access.status !== "active" && access.status !== "trial") ||
      (access.daysLeft || 0) <= 0
    ) {
      return res.status(403).json({
        error: VITALS.MESSAGES.EXPIRED_CBT,
        code: "SUBSCRIPTION_REQUIRED",
        status: access.status,
        daysLeft: access.daysLeft,
        label: VITALS.SUBSCRIPTION.LABEL,
      });
    }
    req.mongoUser = user;
    req.access = access;
    next();
  } catch (e) {
    console.error("checkSubscription error:", e);
    return res.status(500).json({ error: e.message });
  }
}

router.get("/status", checkSubscription, async (req, res) => {
  try {
    const user = req.mongoUser;
    const today = getLagosDateString();
    const count =
      user.cbtDailyUsage?.date === today ? user.cbtDailyUsage.count : 0;
    return res.json({
      count,
      limit: DAILY_LIMIT,
      date: today,
      attemptsLeft: Math.max(0, DAILY_LIMIT - count),
      access: req.access,
      label: VITALS.SUBSCRIPTION.LABEL,
      trialDays: VITALS.TRIAL.DURATION_DAYS,
    });
  } catch (e) {
    return res.json({
      count: 0,
      limit: DAILY_LIMIT,
      date: getLagosDateString(),
      attemptsLeft: DAILY_LIMIT,
    });
  }
});

router.post("/start", checkSubscription, async (req, res) => {
  const { subjects } = req.body;
  if (!subjects || subjects.length !== CBT.REQUIRED_SUBJECTS_COUNT)
    return res
      .status(400)
      .json({ error: `Select ${CBT.REQUIRED_SUBJECTS_COUNT} subjects` });
  if (!CONFIG.enabled)
    return res.status(403).json({ error: VITALS.MESSAGES.CBT_DISABLED });
  try {
    const user = req.mongoUser;
    const today = getLagosDateString();
    if (!user.cbtDailyUsage || user.cbtDailyUsage.date !== today)
      user.cbtDailyUsage = { date: today, count: 0 };
    if (user.cbtDailyUsage.count >= DAILY_LIMIT) {
      return res.status(429).json({
        error: VITALS.MESSAGES.DAILY_LIMIT_REACHED(
          user.cbtDailyUsage.count,
          DAILY_LIMIT,
        ),
        code: "DAILY_LIMIT",
        count: user.cbtDailyUsage.count,
        limit: DAILY_LIMIT,
      });
    }
    user.cbtDailyUsage.count += 1;
    await user.save();
  } catch (e) {
    console.error("daily limit error:", e);
  }
  const allSubjects = ["english", ...subjects.map((s) => s.toLowerCase())];
  const questions = {};
  for (const sub of allSubjects) {
    questions[sub] = await getQs(sub, CONFIG.questionsPerSubject);
  }
  res.json({
    subjects: allSubjects,
    questions,
    durationMinutes: CONFIG.durationMinutes,
    examId: Date.now().toString(),
    config: CONFIG,
    cbtDailyUsage: req.mongoUser.cbtDailyUsage,
    access: req.access,
  });
});

router.post("/submit", checkSubscription, (req, res) => {
  const { answers, questions } = req.body;
  let score = 0,
    total = 0,
    breakdown = {};
  if (questions) {
    Object.keys(questions).forEach((sub) => {
      let subScore = 0;
      questions[sub].forEach((q) => {
        total++;
        if (
          answers[q.id] &&
          answers[q.id].toUpperCase() === q.correct_answer.toUpperCase()
        ) {
          score++;
          subScore++;
        }
      });
      breakdown[sub] = { score: subScore, total: questions[sub].length };
    });
  }
  res.json({
    score,
    total,
    breakdown,
    jambScore: Math.round((score / (total || 1)) * CBT.JAMB_MAX_SCORE),
  });
});

function calculateStreaks(allResults) {
  const grouped = {};
  allResults.forEach((r) => {
    if (!grouped[r.userId]) grouped[r.userId] = [];
    grouped[r.userId].push(r);
  });
  const streaks = [];
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  Object.entries(grouped).forEach((entry) => {
    const userId = entry[0];
    const results = entry[1];
    const days = [
      ...new Set(
        results.map((r) => {
          const d = new Date(r.date);
          d.setHours(0, 0, 0, 0);
          return d.getTime();
        }),
      ),
    ].sort((a, b) => b - a);
    if (!days.length) return;
    let currentStreak = 0;
    let checkDate = today.getTime();
    const lastDay = days[0];
    const diff = (today.getTime() - lastDay) / CBT.DAY_MS;
    if (diff > 1) currentStreak = 0;
    else {
      for (let d of days) {
        if (
          d === checkDate ||
          (currentStreak === 0 && d === checkDate - CBT.DAY_MS)
        ) {
          if (d !== checkDate && currentStreak === 0) checkDate -= CBT.DAY_MS;
          currentStreak++;
          checkDate -= CBT.DAY_MS;
        } else if (d < checkDate) break;
      }
    }
    if (currentStreak > 0)
      streaks.push({
        userId: userId,
        name: results[0].name || "Anon",
        streak: currentStreak,
        lastActive: new Date(days[0]),
        totalExams: results.length,
      });
  });
  return streaks.sort((a, b) => b.streak - a.streak).slice(0, CBT.STREAK_LIMIT);
}

router.post("/save-result", checkSubscription, async (req, res) => {
  try {
    const {
      userId,
      name,
      totalScore,
      rawScore,
      rawTotal,
      breakdown,
      timeTaken,
      attemptId,
    } = req.body;
    if (!breakdown)
      return res.status(400).json({ error: "breakdown required" });
    const subArray = Object.entries(breakdown).map((entry) => ({
      name: entry[0],
      score: entry[1].score || 0,
      total: entry[1].total || 0,
    }));
    const totalQuestions =
      rawTotal || subArray.reduce((a, b) => a + b.total, 0) || 20;
    const timeSec = Number(timeTaken) || 0;
    let isFlagged = false;
    const minAllowed = totalQuestions * CBT.MIN_SECONDS_PER_QUESTION;
    if (timeSec > 0 && timeSec < minAllowed) isFlagged = true;
    if (totalQuestions <= 40 && timeSec >= 60) isFlagged = false;
    const english = subArray.find((s) => s.name.toLowerCase() === "english");
    const others = subArray.filter((s) => s.name.toLowerCase() !== "english");
    const finalUserId = req.mongoUser?.userId || userId || "anon_" + Date.now();
    if (attemptId) {
      const existing = await CbtResult.findOne({ attemptId });
      if (existing)
        return res.json({
          success: true,
          isFlagged: existing.isFlagged,
          result: existing,
          attemptId: existing.attemptId,
          duplicate: true,
        });
    }
    const ninetyAgo = new Date(Date.now() - CBT.DUPLICATE_WINDOW_MS);
    const recentDup = await CbtResult.findOne({
      userId: finalUserId,
      rawScore,
      rawTotal: totalQuestions,
      date: { $gte: ninetyAgo },
    });
    if (recentDup)
      return res.json({
        success: true,
        isFlagged: recentDup.isFlagged,
        result: recentDup,
        attemptId: recentDup.attemptId,
        duplicate: true,
      });
    const generateId = () =>
      "att_" +
      Date.now() +
      "_" +
      crypto.randomBytes(4).toString("hex") +
      "_" +
      String(finalUserId).slice(-4);
    let finalAttemptId =
      attemptId && String(attemptId).startsWith("att_")
        ? attemptId
        : generateId();
    const makePayload = (id) => ({
      userId: finalUserId,
      name: (req.mongoUser?.fullName || name || "Anonymous").slice(0, 30),
      date: new Date(),
      totalScore:
        Number(totalScore) ||
        Math.round((rawScore / (totalQuestions || 1)) * CBT.JAMB_MAX_SCORE),
      rawScore: rawScore || 0,
      rawTotal: totalQuestions,
      englishScore: english?.score || 0,
      subject2Name: others[0]?.name || "",
      subject2Score: others[0]?.score || 0,
      subject3Name: others[1]?.name || "",
      subject3Score: others[1]?.score || 0,
      subject4Name: others[2]?.name || "",
      subject4Score: others[2]?.score || 0,
      subjects: subArray,
      timeTaken: timeSec,
      isFlagged,
      attemptId: id,
      userAnswers: {},
      questionsSnapshot: null,
    });
    try {
      const doc = await CbtResult.create(makePayload(finalAttemptId));
      return res.json({
        success: true,
        isFlagged,
        result: doc,
        attemptId: doc.attemptId,
      });
    } catch (err) {
      if (err.code === 11000) {
        finalAttemptId = generateId() + "_r";
        const doc = await CbtResult.create(makePayload(finalAttemptId));
        return res.json({
          success: true,
          isFlagged,
          result: doc,
          attemptId: doc.attemptId,
          retried: true,
        });
      }
      throw err;
    }
  } catch (e) {
    console.error("save-result error:", e);
    res.status(500).json({ error: e.message });
  }
});

router.get("/review/:attemptId", async (req, res) => {
  try {
    const result = await CbtResult.findOne({ attemptId: req.params.attemptId });
    if (!result) return res.status(404).json({ error: "Attempt not found" });
    res.json(result);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.get("/leaderboard", async (req, res) => {
  try {
    const { type = "main", subject } = req.query;
    if (type === "main") {
      const ranked = await CbtResult.aggregate([
        { $match: { isFlagged: false } },
        { $sort: { totalScore: -1, timeTaken: 1, date: -1 } },
        { $group: { _id: "$userId", doc: { $first: "$$ROOT" } } },
        { $replaceRoot: { newRoot: "$doc" } },
        { $sort: { totalScore: -1, timeTaken: 1 } },
        { $limit: CBT.LEADERBOARD_LIMIT },
      ]);
      return res.json(ranked);
    }
    if (type === "subject" && subject) {
      const key = subject.toLowerCase();
      const ranked = await CbtResult.aggregate([
        { $match: { isFlagged: false, "subjects.name": key } },
        { $unwind: "$subjects" },
        { $match: { "subjects.name": key } },
        { $sort: { "subjects.score": -1 } },
        {
          $group: {
            _id: "$userId",
            doc: { $first: "$$ROOT" },
            subjectScore: { $first: "$subjects.score" },
            subjectTotal: { $first: "$subjects.total" },
          },
        },
        { $sort: { subjectScore: -1 } },
        { $limit: CBT.LEADERBOARD_LIMIT },
        {
          $replaceRoot: {
            newRoot: {
              $mergeObjects: [
                "$doc",
                {
                  subjectScore: "$subjectScore",
                  subjectTotal: "$subjectTotal",
                },
              ],
            },
          },
        },
      ]);
      return res.json(ranked);
    }
    if (type === "streak") {
      const recent = await CbtResult.find({ isFlagged: false })
        .sort({ date: -1 })
        .limit(CBT.STREAK_FETCH_LIMIT)
        .lean();
      return res.json(calculateStreaks(recent));
    }
    if (type === "improved") {
      const recent = await CbtResult.find({ isFlagged: false })
        .sort({ date: -1 })
        .limit(CBT.STREAK_FETCH_LIMIT)
        .lean();
      const grouped = {};
      recent.forEach((r) => {
        if (!grouped[r.userId]) grouped[r.userId] = [];
        grouped[r.userId].push(r);
      });
      const improved = [];
      Object.entries(grouped).forEach((entry) => {
        const userId = entry[0];
        const arr = entry[1];
        if (arr.length < 2) return;
        arr.sort((a, b) => new Date(a.date) - new Date(b.date));
        const first = arr[0].totalScore;
        const highest = Math.max(...arr.map((x) => x.totalScore));
        if (first <= 0) return;
        const percent = ((highest - first) / first) * 100;
        if (percent > 0)
          improved.push({
            userId: userId,
            name: arr[0].name,
            firstScore: first,
            highestScore: highest,
            percentIncrease: Math.round(percent),
            attempts: arr.length,
          });
      });
      return res.json(
        improved
          .sort((a, b) => b.percentIncrease - a.percentIncrease)
          .slice(0, CBT.LEADERBOARD_LIMIT),
      );
    }
    res.json([]);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: e.message });
  }
});

router.delete("/leaderboard/reset", async (req, res) => {
  if (!checkAdminPassword(req))
    return res.status(401).json({ error: "Unauthorized" });
  await CbtResult.deleteMany({});
  res.json({ success: true, message: "Leaderboard cleared" });
});

router.post("/reload-cache", (req, res) => {
  if (!checkAdminPassword(req))
    return res.status(401).json({ error: "Unauthorized" });
  loadAllCbtBanks();
  res.json({
    success: true,
    cached: Object.keys(cbtBankCache).map(
      (k) => k + ":" + cbtBankCache[k].length,
    ),
  });
});

module.exports = router;
