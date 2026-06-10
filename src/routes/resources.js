const express = require("express");
const multer = require("multer");
const path = require("path");
const db = require("../config/db");
const { verifyToken, adminOnly } = require("../middleware/auth");

const router = express.Router();
router.use(verifyToken);

const storage = multer.diskStorage({
  destination: "uploads/resources/",
  filename: (req, file, cb) => {
    const unique = Date.now() + "-" + Math.round(Math.random() * 1e9);
    cb(null, unique + path.extname(file.originalname));
  },
});
const upload = multer({ storage, limits: { fileSize: 500 * 1024 * 1024 } });

// GET /api/resources
// Admin: all resources with assigned user counts
// Learner: only resources assigned to them
router.get("/", async (req, res) => {
  try {
    if (req.user.role === "admin") {
      const { rows } = await db.query(
        `SELECT r.id, r.title, r.type, r.plan, r.size, r.downloadable, r.previewable,
                r.file_url, r.created_at,
                c.title AS course,
                COUNT(DISTINCT a.learner_id) AS assigned_count,
                ARRAY_AGG(DISTINCT u.name) FILTER (WHERE u.name IS NOT NULL) AS assigned_users
         FROM resources r
         LEFT JOIN courses c ON c.id = r.course_id
         LEFT JOIN assignments a ON a.resource_id = r.id
         LEFT JOIN users u ON u.id = a.learner_id
         GROUP BY r.id, c.title
         ORDER BY r.created_at DESC`
      );
      return res.json(rows);
    }

    // Learner — only their assigned resources
    const { rows } = await db.query(
      `SELECT r.id, r.title, r.type, r.plan, r.size, r.downloadable, r.previewable,
              r.file_url, c.title AS course
       FROM assignments a
       JOIN resources r ON r.id = a.resource_id
       LEFT JOIN courses c ON c.id = r.course_id
       WHERE a.learner_id = $1
       ORDER BY a.assigned_at DESC`,
      [req.user.id]
    );
    return res.json(rows);
  } catch (err) {
    res.status(500).json({ error: "Server error" });
  }
});

// GET /api/resources/:id
router.get("/:id", async (req, res) => {
  try {
    const { rows } = await db.query(
      `SELECT r.*, c.title AS course
       FROM resources r
       LEFT JOIN courses c ON c.id = r.course_id
       WHERE r.id = $1`,
      [req.params.id]
    );
    if (!rows[0]) return res.status(404).json({ error: "Resource not found" });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: "Server error" });
  }
});

// POST /api/resources  — admin uploads a resource
router.post("/", adminOnly, upload.single("file"), async (req, res) => {
  const { title, type, course_id, plan = "Bronze", downloadable = true, previewable = false } = req.body;
  if (!title) return res.status(400).json({ error: "Title is required" });

  const fileUrl = req.file ? `/uploads/resources/${req.file.filename}` : null;
  const size = req.file ? `${(req.file.size / (1024 * 1024)).toFixed(1)} MB` : null;

  try {
    const { rows } = await db.query(
      `INSERT INTO resources (title, type, course_id, plan, size, file_url, downloadable, previewable)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING *`,
      [title, type, course_id || null, plan, size, fileUrl,
       downloadable === "true" || downloadable === true,
       previewable === "true" || previewable === true]
    );
    res.status(201).json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: "Server error" });
  }
});

// PUT /api/resources/:id
router.put("/:id", adminOnly, async (req, res) => {
  const { title, type, course_id, plan, downloadable, previewable } = req.body;
  try {
    const { rows } = await db.query(
      `UPDATE resources SET
         title = COALESCE($1, title),
         type = COALESCE($2, type),
         course_id = COALESCE($3, course_id),
         plan = COALESCE($4, plan),
         downloadable = COALESCE($5, downloadable),
         previewable = COALESCE($6, previewable)
       WHERE id = $7
       RETURNING *`,
      [title, type, course_id, plan, downloadable, previewable, req.params.id]
    );
    if (!rows[0]) return res.status(404).json({ error: "Resource not found" });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: "Server error" });
  }
});

// DELETE /api/resources/:id
router.delete("/:id", adminOnly, async (req, res) => {
  try {
    const { rowCount } = await db.query("DELETE FROM resources WHERE id = $1", [req.params.id]);
    if (!rowCount) return res.status(404).json({ error: "Resource not found" });
    res.json({ message: "Resource deleted" });
  } catch (err) {
    res.status(500).json({ error: "Server error" });
  }
});

module.exports = router;
