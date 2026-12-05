const nodemailer = require("nodemailer");
const User = require("../models/User");

const APP_URL = "https://jamb-2-go.vercel.app/";
const FROM_NAME = "JAMB CBT";
const FROM_EMAIL = process.env.GMAIL_USER || "lawalmonday02@gmail.com";

// Same Gmail wey dey send OTP
const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.GMAIL_USER || "lawalmonday02@gmail.com",
    pass: process.env.GMAIL_APP_PASSWORD, // 16-digit App Password, NOT normal password
  },
});

function nameOf(user) {
  const raw = user.fullName || user.username || "Scholar";
  return String(raw).trim().split(" ")[0] || "Scholar";
}

function htmlWrap(title, body) {
  return `
  <div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;padding:24px;background:#0f0f1a;color:#fff;border-radius:16px">
    <h2 style="color:#ffd700;margin:0 0 12px">${title}</h2>
    <p style="font-size:16px;line-height:1.6;color:#e8e8e8">${body}</p>
    <a href="${APP_URL}" style="display:inline-block;margin:20px 0;padding:14px 28px;background:#ffd700;color:#000;font-weight:bold;text-decoration:none;border-radius:10px">Enter My Palace →</a>
    <p style="font-size:12px;color:#aaa;line-height:1.5">No want this reminder? Reply STOP to this mail.</p>
    <p style="font-size:12px;color:#777">— JAMB CBT</p>
  </div>`;
}

const TEMPLATES = {
  C: (name) => ({
    subject: `Your palace dey wait, ${name} 👑`,
    html: htmlWrap(
      `Your palace dey wait, ${name} 👑`,
      `You join JAMB CBT yesterday, but you never enter arena yet.<br><br>No pressure. Just 5 questions today — small win dey build confidence.<br><br>Open JAMB2GO tonight, pick English room, do 5 questions. You go feel the difference.<br><br>Your palace dey wait.`,
    ),
  }),
  A: (name) => ({
    subject: `1 day away, ${name}? Come back tonight 🔥`,
    html: htmlWrap(
      `1 day away, ${name}? Come back tonight 🔥`,
      `Yesterday you no show. E happen, no wahala.<br><br>Confidence no dey come from waiting — e dey come from small practice everyday.<br><br>Just 10 minutes tonight. 5 questions. That one small win fit bring your confidence back.<br><br>No let 1 day turn to 1 week. Your palace dey wait.`,
    ),
  }),
};

async function sendOne(user, type) {
  if (!user.email || user.reminderOptOut) return false;
  const { subject, html } = TEMPLATES[type](nameOf(user));
  await transporter.sendMail({
    from: `"${FROM_NAME}" <${FROM_EMAIL}>`,
    to: user.email,
    subject,
    html,
  });
  await User.updateOne(
    { _id: user._id },
    { $set: { lastReminderSentAt: new Date() } },
  );
  console.log(`📧 Reminder ${type} sent to ${user.email}`);
  return true;
}

async function runReminders() {
  const now = new Date();
  const ago48 = new Date(now.getTime() - 48 * 60 * 60 * 1000);
  const ago24 = new Date(now.getTime() - 24 * 60 * 60 * 1000);

  const todayStart = new Date();
  todayStart.setUTCHours(0, 0, 0, 0);

  // --- GROUP C: signup 24-48h ago, never played ---
  const groupC = await User.find({
    createdAt: { $gte: ago48, $lt: ago24 },
    $and: [
      { $or: [{ liveCorrect: 0 }, { liveCorrect: { $exists: false } }] },
      {
        $or: [
          { lastReminderSentAt: null },
          { lastReminderSentAt: { $lt: todayStart } },
        ],
      },
    ],
    reminderOptOut: { $ne: true },
    email: { $exists: true, $ne: "" },
  }).limit(200);

  for (const u of groupC) {
    try {
      await sendOne(u, "C");
    } catch (e) {
      console.log("C fail", u.email, e.message);
    }
    await new Promise((r) => setTimeout(r, 500));
  }

  // --- GROUP A: played before, quiet 24-48h ---
  const groupA = await User.find({
    liveCorrect: { $gt: 0 },
    lastActiveAt: { $gte: ago48, $lt: ago24 },
    $or: [
      { lastReminderSentAt: null },
      { lastReminderSentAt: { $lt: todayStart } },
    ],
    reminderOptOut: { $ne: true },
    email: { $exists: true, $ne: "" },
  }).limit(200);

  for (const u of groupA) {
    try {
      await sendOne(u, "A");
    } catch (e) {
      console.log("A fail", u.email, e.message);
    }
    await new Promise((r) => setTimeout(r, 500));
  }

  console.log(`✅ Reminders done: C=${groupC.length} A=${groupA.length}`);
  return { c: groupC.length, a: groupA.length };
}

// Touch lastActiveAt - call am from join / answer / chat / login
async function touchActive(usernameOrEmail) {
  if (!usernameOrEmail) return;
  try {
    await User.updateOne(
      {
        $or: [
          { email: String(usernameOrEmail).toLowerCase().trim() },
          { username: new RegExp(`^${usernameOrEmail}$`, "i") },
          { userId: usernameOrEmail },
        ],
      },
      { $set: { lastActiveAt: new Date() } },
    );
  } catch {}
}

module.exports = { runReminders, touchActive, sendOne };
