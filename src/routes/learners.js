const express = require("express");
const bcrypt = require("bcryptjs");
const db = require("../config/db");
const { verifyToken, adminOnly } = require("../middleware/auth");

const router = express.Router();
router.use(verifyToken);

// GET /api/learners  — admin: all learners, learner: own profile
router.get("/", adminOnly, async (req, res) => {
  try {
    const { rows } = await db.query(
      `SELECT u.id, u.name, u.email, u.plan, u.created_at,
              COUNT(DISTINCT e.course_id) AS enrolled_courses,
              COUNT(DISTINCT a.resource_id) AS assigned_resources
       FROM users u
       LEFT JOIN enrollments e ON e.learner_id = u.id
       LEFT JOIN assignments a ON a.learner_id = u.id
       WHERE u.role = 'learner'
       GROUP BY u.id
       ORDER BY u.created_at DESC`
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: "Server error" });
  }
});

// GET /api/learners/:id
router.get("/:id", async (req, res) => {
  const targetId = parseInt(req.params.id);
  if (req.user.role !== "admin" && req.user.id !== targetId) {
    return res.status(403).json({ error: "Access denied" });
  }
  try {
    const { rows } = await db.query(
      "SELECT id, name, email, plan, avatar_url, created_at FROM users WHERE id = $1 AND role = 'learner'",
      [targetId]
    );
    if (!rows[0]) return res.status(404).json({ error: "Learner not found" });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: "Server error" });
  }
});

// POST /api/learners  — admin creates a learner account
router.post("/", adminOnly, async (req, res) => {
  const { name, email, plan = "Bronze" } = req.body;
  if (!name || !email) {
    return res.status(400).json({ error: "Name and email are required" });
  }
  try {
    // Temporary password hash — learner will set their own via email link
    const tempHash = await bcrypt.hash("changeme", 10);
    const { rows } = await db.query(
      `INSERT INTO users (name, email, password_hash, role, plan)
       VALUES ($1, $2, $3, 'learner', $4)
       RETURNING id, name, email, plan, created_at`,
      [name, email.toLowerCase().trim(), tempHash, plan]
    );
    res.status(201).json(rows[0]);
  } catch (err) {
    if (err.code === "23505") {
      return res.status(409).json({ error: "Email already exists" });
    }
    res.status(500).json({ error: "Server error" });
  }
});

// PUT /api/learners/:id  — update name, plan, etc.
router.put("/:id", adminOnly, async (req, res) => {
  const { name, email, plan } = req.body;
  try {
    const { rows } = await db.query(
      `UPDATE users SET
         name = COALESCE($1, name),
         email = COALESCE($2, email),
         plan = COALESCE($3, plan)
       WHERE id = $4 AND role = 'learner'
       RETURNING id, name, email, plan`,
      [name, email, plan, req.params.id]
    );
    if (!rows[0]) return res.status(404).json({ error: "Learner not found" });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: "Server error" });
  }
});

// DELETE /api/learners/:id
router.delete("/:id", adminOnly, async (req, res) => {
  try {
    const { rowCount } = await db.query(
      "DELETE FROM users WHERE id = $1 AND role = 'learner'",
      [req.params.id]
    );
    if (!rowCount) return res.status(404).json({ error: "Learner not found" });
    res.json({ message: "Learner deleted" });
  } catch (err) {
    res.status(500).json({ error: "Server error" });
  }
});

module.exports = router;
