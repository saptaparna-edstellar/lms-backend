const express = require("express");
const db = require("../config/db");
const { verifyToken, adminOnly } = require("../middleware/auth");

const router = express.Router();
router.use(verifyToken);

// GET /api/courses
router.get("/", async (req, res) => {
  try {
    if (req.user.role === "admin") {
      const { rows } = await db.query(`
        SELECT c.id, c.title, c.description, c.instructor, c.duration,
               c.category, c.plan, c.status, c.thumbnail_url, c.created_at,
               COUNT(DISTINCT e.learner_id)::int AS enrolled
        FROM courses c
        LEFT JOIN enrollments e ON e.course_id = c.id
        GROUP BY c.id
        ORDER BY c.created_at DESC
      `);
      return res.json(rows);
    }

    // Learner: all published courses + their personal enrollment status
    const { rows } = await db.query(`
      SELECT c.id, c.title, c.description, c.instructor, c.duration,
             c.category, c.plan, c.thumbnail_url,
             COALESCE(e.progress, 0)            AS progress,
             COALESCE(e.status, 'not_started')  AS enrollment_status,
             (SELECT COUNT(*)::int FROM resources r WHERE r.course_id = c.id) AS resources_count
      FROM courses c
      LEFT JOIN enrollments e ON e.course_id = c.id AND e.learner_id = $1
      WHERE c.status = 'published'
      ORDER BY e.enrolled_at DESC NULLS LAST, c.created_at DESC
    `, [req.user.id]);
    return res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

// GET /api/courses/:id
router.get("/:id", async (req, res) => {
  try {
    const isAdmin = req.user.role === "admin";
    const { rows } = await db.query(`
      SELECT c.*,
             ${isAdmin
               ? "COUNT(DISTINCT e.learner_id)::int AS enrolled"
               : `COALESCE(e.progress, 0) AS progress,
                  COALESCE(e.status, 'not_started') AS enrollment_status`}
      FROM courses c
      ${isAdmin
        ? "LEFT JOIN enrollments e ON e.course_id = c.id"
        : `LEFT JOIN enrollments e ON e.course_id = c.id AND e.learner_id = ${req.user.id}`}
      WHERE c.id = $1
      GROUP BY c.id ${isAdmin ? "" : ", e.progress, e.status"}
    `, [req.params.id]);

    if (!rows[0]) return res.status(404).json({ error: "Course not found" });

    const { rows: resources } = await db.query(
      "SELECT id, title, type, plan, size, downloadable, previewable FROM resources WHERE course_id = $1",
      [req.params.id]
    );
    res.json({ ...rows[0], resources });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

// POST /api/courses
router.post("/", adminOnly, async (req, res) => {
  const { title, description, instructor, duration, category, plan = "Bronze", status = "draft", thumbnail_url } = req.body;
  if (!title) return res.status(400).json({ error: "Title is required" });
  try {
    const { rows } = await db.query(`
      INSERT INTO courses (title, description, instructor, duration, category, plan, status, thumbnail_url)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *
    `, [title, description, instructor, duration, category, plan, status, thumbnail_url]);
    res.status(201).json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: "Server error" });
  }
});

// PUT /api/courses/:id
router.put("/:id", adminOnly, async (req, res) => {
  const { title, description, instructor, duration, category, plan, status, thumbnail_url } = req.body;
  try {
    const { rows } = await db.query(`
      UPDATE courses SET
        title = COALESCE($1, title), description = COALESCE($2, description),
        instructor = COALESCE($3, instructor), duration = COALESCE($4, duration),
        category = COALESCE($5, category), plan = COALESCE($6, plan),
        status = COALESCE($7, status), thumbnail_url = COALESCE($8, thumbnail_url)
      WHERE id = $9 RETURNING *
    `, [title, description, instructor, duration, category, plan, status, thumbnail_url, req.params.id]);
    if (!rows[0]) return res.status(404).json({ error: "Course not found" });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: "Server error" });
  }
});

// DELETE /api/courses/:id
router.delete("/:id", adminOnly, async (req, res) => {
  try {
    const { rowCount } = await db.query("DELETE FROM courses WHERE id = $1", [req.params.id]);
    if (!rowCount) return res.status(404).json({ error: "Course not found" });
    res.json({ message: "Course deleted" });
  } catch (err) {
    res.status(500).json({ error: "Server error" });
  }
});

// POST /api/courses/:id/enroll
router.post("/:id/enroll", async (req, res) => {
  try {
    const { rows } = await db.query(`
      INSERT INTO enrollments (learner_id, course_id, status)
      VALUES ($1, $2, 'in_progress')
      ON CONFLICT (learner_id, course_id) DO NOTHING
      RETURNING *
    `, [req.user.id, req.params.id]);
    res.status(201).json(rows[0] || { message: "Already enrolled" });
  } catch (err) {
    res.status(500).json({ error: "Server error" });
  }
});

// GET /api/courses/:id/enrollments (admin)
router.get("/:id/enrollments", adminOnly, async (req, res) => {
  try {
    const { rows } = await db.query(`
      SELECT u.id, u.name, u.email, u.plan, e.progress, e.status, e.enrolled_at
      FROM enrollments e JOIN users u ON u.id = e.learner_id
      WHERE e.course_id = $1
    `, [req.params.id]);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: "Server error" });
  }
});

module.exports = router;
