const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const db = require("../config/db");
const { verifyToken } = require("../middleware/auth");
const { sendOtpEmail } = require("../services/email");

const router = express.Router();

function generateOtp() {
  return String(Math.floor(100000 + Math.random() * 900000));
}

function issueToken(user) {
  return jwt.sign(
    { id: user.id, email: user.email, role: user.role, name: user.name },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || "7d" }
  );
}

// POST /api/auth/send-otp  — step 1: email → receive OTP
router.post("/send-otp", async (req, res) => {
  const { email } = req.body;
  if (!email) return res.status(400).json({ error: "Email is required" });

  try {
    const { rows } = await db.query(
      "SELECT id, name, email, role FROM users WHERE email = $1",
      [email.toLowerCase().trim()]
    );
    const user = rows[0];

    // Always respond the same way (don't reveal if email exists)
    if (!user) {
      return res.json({ message: "If that email is registered, a code has been sent." });
    }

    const otp     = generateOtp();
    const expires = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

    await db.query(
      "UPDATE users SET otp_code = $1, otp_expires_at = $2 WHERE id = $3",
      [otp, expires, user.id]
    );

    await sendOtpEmail(user.email, user.name, otp);

    res.json({ message: "If that email is registered, a code has been sent." });
  } catch (err) {
    console.error("send-otp error:", err);
    res.status(500).json({ error: "Server error" });
  }
});

// POST /api/auth/login  — step 2: email + otp → JWT
router.post("/login", async (req, res) => {
  const { email, otp } = req.body;
  if (!email || !otp) {
    return res.status(400).json({ error: "Email and OTP are required" });
  }

  try {
    const { rows } = await db.query(
      "SELECT * FROM users WHERE email = $1",
      [email.toLowerCase().trim()]
    );
    const user = rows[0];

    if (!user || !user.otp_code || !user.otp_expires_at) {
      return res.status(401).json({ error: "Invalid or expired code. Request a new one." });
    }

    if (user.otp_code !== String(otp).trim()) {
      return res.status(401).json({ error: "Incorrect code. Please check your email." });
    }

    if (new Date(user.otp_expires_at) < new Date()) {
      return res.status(401).json({ error: "Code has expired. Request a new one." });
    }

    // Clear OTP after successful use
    await db.query(
      "UPDATE users SET otp_code = NULL, otp_expires_at = NULL WHERE id = $1",
      [user.id]
    );

    const token = issueToken(user);
    res.json({
      token,
      user: {
        id:     user.id,
        name:   user.name,
        email:  user.email,
        role:   user.role,
        plan:   user.plan,
        avatar: user.avatar_url,
      },
    });
  } catch (err) {
    console.error("login error:", err);
    res.status(500).json({ error: "Server error" });
  }
});

// GET /api/auth/me  — verify token + return current user
router.get("/me", verifyToken, async (req, res) => {
  try {
    const { rows } = await db.query(
      "SELECT id, name, email, role, plan, avatar_url FROM users WHERE id = $1",
      [req.user.id]
    );
    if (!rows[0]) return res.status(404).json({ error: "User not found" });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: "Server error" });
  }
});

// POST /api/auth/set-password  (for first-time learner setup via email link)
router.post("/set-password", async (req, res) => {
  const { token, password } = req.body;
  if (!token || !password) {
    return res.status(400).json({ error: "Token and password are required" });
  }
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    if (payload.purpose !== "set-password") {
      return res.status(400).json({ error: "Invalid token purpose" });
    }
    const hash = await bcrypt.hash(password, 10);
    await db.query("UPDATE users SET password_hash = $1 WHERE id = $2", [hash, payload.id]);
    res.json({ message: "Password set successfully" });
  } catch {
    res.status(400).json({ error: "Invalid or expired token" });
  }
});

module.exports = router;
