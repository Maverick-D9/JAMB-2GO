const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const Otp = require("../models/Otp");
const { sendOtp } = require("../utils/mailer");
const rateLimit = require("express-rate-limit");
const VITALS = require("../config/vitals");

const DISPOSABLE_DOMAINS = new Set([
  // Group A - Most used by Nigerian students
  "tempmail.com",
  "temp-mail.org",
  "temp-mail.io",
  "temp-mail.net",
  "10minutemail.com",
  "10minutemail.net",
  "guerrillamail.com",
  "guerrillamail.net",
  "guerrillamail.org",
  "guerrillamail.biz",
  "mailinator.com",
  "mailinator.net",
  "mailinator.org",
  "yopmail.com",
  "yopmail.fr",
  "yopmail.net",
  "throwawaymail.com",

  // Group B - Other popular disposable
  "getnada.com",
  "nada.ltd",
  "trashmail.com",
  "trashmail.net",
  "fakeinbox.com",
  "fakemail.net",
  "dispostable.com",
  "sharklasers.com",
  "grr.la",
  "maildrop.cc",
  "mailnesia.com",
  "mintemail.com",
  "mytemp.email",
  "tempmailaddress.com",
  "tempmailo.com",
  "tempinbox.com",

  // Group C - Extra ones wey dey show up for JAMB groups
  "mailcatch.com",
  "mailtemp.com",
  "tempemail.com",
  "tempemail.net",
  "emailondeck.com",
  "moakt.com",
  "mohmal.com",
  "inboxbear.com",
  "tmail.com",
  "tmail.ws",
]);

// === TIER 2: Rate limit constants - ADD HERE ===
const otpLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: 5,
  message: { error: "Too many OTP requests, try again in 10 mins" },
  standardHeaders: true,
  legacyHeaders: false,
});
const loginLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: 10,
  message: { error: "Too many login attempts, try in 10 mins" },
  standardHeaders: true,
  legacyHeaders: false,
});
const forgotLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: 5,
  message: { error: "Too many reset requests, try in 10 mins" },
  standardHeaders: true,
  legacyHeaders: false,
});

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET || "jamb2go_secret_change_this";
const GOOGLE_CLIENT_ID =
  process.env.GOOGLE_CLIENT_ID || process.env.VITE_GOOGLE_CLIENT_ID;
global.pendingUsers = global.pendingUsers || new Map();
// === NEW: Track 60s + 60s + 10mins + onscreen flow per email ===
global.otpTrials = global.otpTrials || new Map();

function genCode() {
  return Math.floor(100000 + Math.random() * 900000).toString();
}
function genTrial() {
  return new Date(
    Date.now() + VITALS.TRIAL.DURATION_DAYS * 24 * 60 * 60 * 1000,
  );
}

router.post("/request-otp", otpLimiter, async (req, res) => {
  try {
    const { email, username, fullName, password, subject } = req.body;
    if (!email || !password || !username)
      return res.status(400).json({ error: "All fields required" });

    const cleanEmail = email.toLowerCase().trim();
    const cleanUsername = username.toLowerCase().trim();
    // === Block disposable / temp emails ===
    const emailDomain = cleanEmail.split("@")[1] || "";
    const isDisposable =
      DISPOSABLE_DOMAINS.has(emailDomain) ||
      emailDomain.includes("temp") ||
      emailDomain.includes("trash") ||
      emailDomain.includes("throwaway") ||
      emailDomain.includes("10min") ||
      emailDomain.includes("dispos") ||
      emailDomain.includes("fake") ||
      emailDomain.includes("guerrilla");
    if (isDisposable) {
      return res.status(400).json({
        error:
          "Please use a real Gmail / Yahoo email. Temporary emails are not allowed.",
      });
    }

    // === NEW: 10 mins cooldown check (after 2nd attempt) ===
    const now = Date.now();
    let trial = global.otpTrials.get(cleanEmail) || {
      count: 0,
      lastTry: 0,
      cooldownUntil: 0,
    };

    // If user still dey inside 10 mins cooldown, block am
    if (now < trial.cooldownUntil) {
      const minsLeft = Math.ceil((trial.cooldownUntil - now) / 60000);
      const secsLeft = Math.ceil((trial.cooldownUntil - now) / 1000);
      return res.status(429).json({
        error: `Try again after ${minsLeft} mins`,
        cooldown: true,
        minsLeft,
        secsLeft,
        cooldownUntil: trial.cooldownUntil,
      });
    }

    // If cooldown don expire and count na 2, this na Attempt 3 -> show onscreen
    let showOtpOnScreen = false;
    let isThirdAttempt = false;
    if (
      trial.count >= 2 &&
      trial.cooldownUntil !== 0 &&
      now >= trial.cooldownUntil
    ) {
      isThirdAttempt = true;
      showOtpOnScreen = true;
    }

    // If last try don pass 30 mins, reset count (fresh signup)
    if (trial.lastTry && now - trial.lastTry > 30 * 60 * 1000) {
      trial = { count: 0, lastTry: 0, cooldownUntil: 0 };
      showOtpOnScreen = false;
      isThirdAttempt = false;
    }

    // === Per-email cooldown: 60 secs (existing) ===
    // Skip this check for 3rd attempt, because user don already wait 10 mins
    const lastOtp = global.lastOtpRequest?.get(cleanEmail);
    if (!isThirdAttempt && lastOtp && Date.now() - lastOtp < 60 * 1000) {
      const secsLeft = Math.ceil((60 * 1000 - (Date.now() - lastOtp)) / 1000);
      return res.status(429).json({
        error: "Please wait 60 seconds before requesting another OTP.",
        cooldown60: true,
        secsLeft,
      });
    }

    const existingEmail = await User.findOne({ email: cleanEmail });
    if (existingEmail)
      return res
        .status(409)
        .json({ error: "Email already registered. Please login." });

    const existingUser = await User.findOne({
      username: new RegExp(`^${cleanUsername}$`, "i"),
    });
    if (existingUser)
      return res.status(409).json({ error: "Username already taken" });

    const code = genCode();
    await Otp.createOtp(cleanEmail, code);
    const hashed = await bcrypt.hash(password, 10);
    global.pendingUsers.set(cleanEmail, {
      fullName,
      username: cleanUsername,
      email: cleanEmail,
      password: hashed,
      subject: subject || "english-room",
      trialEndsAt: genTrial(),
    });
    global.lastOtpRequest = global.lastOtpRequest || new Map();
    global.lastOtpRequest.set(cleanEmail, Date.now());

    // === NEW: Update trial count ===
    if (isThirdAttempt) {
      // Reset after showing onscreen, so next signup cycle start fresh
      global.otpTrials.set(cleanEmail, {
        count: 0,
        lastTry: now,
        cooldownUntil: 0,
      });
    } else {
      trial.count += 1;
      trial.lastTry = now;
      // After Attempt 2, set 10 mins cooldown for next try
      if (trial.count === 2) {
        trial.cooldownUntil = now + 10 * 60 * 1000;
      }
      global.otpTrials.set(cleanEmail, trial);
    }

    const attemptNumber = isThirdAttempt ? 3 : trial.count;

    res.json({
      success: true,
      message: "OTP sent to " + email,
      attempt: attemptNumber,
      showOtpOnScreen,
      otp: showOtpOnScreen ? code : undefined,
      cooldownUntil: trial.cooldownUntil || 0,
    });

    setImmediate(async () => {
      try {
        await sendOtp(cleanEmail, code);
        console.log(
          `[OTP BG SENT] ${cleanEmail} -> ${code} | attempt ${attemptNumber} | onscreen ${showOtpOnScreen}`,
        );
      } catch (e) {
        console.error(`[OTP BG FAIL] ${cleanEmail}:`, e.message);
      }
    });
  } catch (e) {
    console.error("request-otp error:", e);
    if (!res.headersSent)
      res.status(500).json({ error: "Failed to send OTP: " + e.message });
  }
});

router.post("/verify-otp", async (req, res) => {
  try {
    const { email, code } = req.body;
    const cleanEmail = (email || "").toLowerCase().trim();
    const check = await Otp.verifyOtp(cleanEmail, String(code));
    if (!check.ok)
      return res.status(400).json({ error: check.error || "Invalid code" });
    const pending = global.pendingUsers.get(cleanEmail);
    if (!pending)
      return res
        .status(400)
        .json({ error: "Signup session expired. Signup again." });
    const user = await User.createUser({
      fullName: pending.fullName,
      username: pending.username,
      email: pending.email,
      password: pending.password,
      subject: pending.subject,
      trialEndsAt: pending.trialEndsAt,
    });
    global.pendingUsers.delete(cleanEmail);
    await User.updateOne(
      { _id: user._id },
      { $set: { lastActiveAt: new Date() } },
    );
    const token = jwt.sign(
      { email: user.email, username: user.username, userId: user.userId },
      JWT_SECRET,
      { expiresIn: "30d" },
    );
    res.json({
      success: true,
      token,
      user: {
        username: user.username,
        email: user.email,
        subject: user.subject,
        fullName: user.fullName,
        userId: user.userId,
      },
    });
  } catch (e) {
    console.error("verify-otp error:", e);
    res.status(500).json({ error: "Verification failed: " + e.message });
  }
});

router.post("/login", loginLimiter, async (req, res) => {
  try {
    const { emailOrUsername, password } = req.body;
    if (!emailOrUsername || !password)
      return res.status(400).json({ error: "Email and password required" });
    const clean = emailOrUsername.toLowerCase().trim();
    const user = await User.findOne({
      $or: [
        { email: clean },
        { username: new RegExp(`^${emailOrUsername}$`, "i") },
        { userId: emailOrUsername },
      ],
    });
    if (!user)
      return res.status(401).json({ error: "Invalid email or password." });
    if (!user.password) {
      return res.status(401).json({
        error:
          "This account uses Google login. Use Continue with Google or Reset Password to set a password.",
      });
    }
    const ok = await bcrypt.compare(password, user.password);
    if (!ok)
      return res.status(401).json({ error: "Invalid email or password." });
    await User.updateOne(
      { _id: user._id },
      { $set: { lastActiveAt: new Date() } },
    );
    const token = jwt.sign(
      { email: user.email, username: user.username, userId: user.userId },
      JWT_SECRET,
      { expiresIn: "30d" },
    );
    res.json({
      success: true,
      token,
      user: {
        username: user.username,
        email: user.email,
        subject: user.subject,
        fullName: user.fullName,
        userId: user.userId,
      },
    });
  } catch (e) {
    console.error("login error:", e.message);
    res.status(500).json({ error: "Login failed" });
  }
});

router.post("/google", async (req, res) => {
  try {
    const { id_token } = req.body;
    if (!id_token) return res.status(400).json({ error: "No Google token" });
    const payload = JSON.parse(
      Buffer.from(id_token.split(".")[1], "base64").toString(),
    );
    if (payload.aud !== GOOGLE_CLIENT_ID)
      return res.status(400).json({ error: "Invalid Google Client ID" });
    if (!payload.email_verified)
      return res.status(400).json({ error: "Google email not verified" });
    const email = payload.email.toLowerCase();
    let user = await User.findOne({ email });
    if (!user) {
      let baseUsername = payload.email
        .split("@")[0]
        .toLowerCase()
        .replace(/[^a-z0-9]/g, "");
      let username = baseUsername;
      let i = 1;
      while (await User.findOne({ username }))
        username = `${baseUsername}${i++}`;
      user = await User.createUser({
        fullName: payload.name || payload.given_name || baseUsername,
        username: username,
        email: email,
        password: await bcrypt.hash(
          Math.random().toString(36).slice(-12) + "Goog!",
          10,
        ),
        subject: "english-room",
        isGoogle: true,
        picture: payload.picture,
        trialEndsAt: genTrial(),
      });
    }
    await User.updateOne(
      { _id: user._id },
      { $set: { lastActiveAt: new Date() } },
    );
    const token = jwt.sign(
      { email: user.email, username: user.username, userId: user.userId },
      JWT_SECRET,
      { expiresIn: "30d" },
    );
    res.json({
      success: true,
      token,
      user: {
        username: user.username,
        email: user.email,
        subject: user.subject,
        fullName: user.fullName,
        name: user.fullName,
        userId: user.userId,
        picture: user.picture || payload.picture,
      },
    });
  } catch (e) {
    console.error("Google auth error:", e.message);
    res.status(500).json({ error: "Google authentication failed" });
  }
});

router.post("/forgot-password", forgotLimiter, async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ error: "Email required" });
    const cleanEmail = email.toLowerCase().trim();
    const user = await User.findOne({ email: cleanEmail });
    if (!user)
      return res.status(404).json({ error: "No account with this email" });
    const code = genCode();
    await Otp.createOtp(cleanEmail, code);
    res.json({ success: true, message: "Reset code sent to " + cleanEmail });
    setImmediate(() => {
      sendOtp(cleanEmail, code, "reset").catch((err) => {
        console.error(`[RESET BG FAIL] ${cleanEmail}:`, err.message);
      });
    });
  } catch (e) {
    console.error("forgot-password error:", e);
    if (!res.headersSent)
      res
        .status(500)
        .json({ error: "Failed to send reset email: " + e.message });
  }
});

router.post("/reset-password", async (req, res) => {
  try {
    const { email, code, newPassword } = req.body;
    if (!email || !code || !newPassword)
      return res.status(400).json({ error: "All fields required" });
    if (newPassword.length < 6)
      return res
        .status(400)
        .json({ error: "Password must be at least 6 characters" });
    const cleanEmail = email.toLowerCase().trim();
    const check = await Otp.verifyOtp(cleanEmail, String(code));
    if (!check.ok)
      return res
        .status(400)
        .json({ error: check.error || "Invalid or expired code" });
    const user = await User.findOne({ email: cleanEmail });
    if (!user) return res.status(404).json({ error: "User not found" });
    const hashed = await bcrypt.hash(newPassword, 10);
    await User.updateOne({ _id: user._id }, { password: hashed });
    res.json({
      success: true,
      message: "Password reset successful. You can now login.",
    });
  } catch (e) {
    console.error("reset-password error:", e);
    res.status(500).json({ error: "Reset failed: " + e.message });
  }
});

module.exports = router;
