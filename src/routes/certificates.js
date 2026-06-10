const express = require("express");
const db = require("../config/db");
const { verifyToken } = require("../middleware/auth");

const router = express.Router();
router.use(verifyToken);

// GET /api/certificates  — learner's certificates (completed enrollments)
router.get("/", async (req, res) => {
  try {
    const { rows } = await db.query(`
      SELECT
        e.id,
        c.title AS course,
        c.category,
        c.instructor,
        e.enrolled_at AS issue_date,
        -- Certificates expire 2 years from enrollment completion
        (e.enrolled_at + INTERVAL '2 years') AS expiry_date,
        -- Credential ID: CERT-<course_id>-<learner_id>
        'CERT-' || LPAD(c.id::text, 4, '0') || '-' || LPAD(e.learner_id::text, 4, '0') AS credential_id
      FROM enrollments e
      JOIN courses c ON c.id = e.course_id
      WHERE e.learner_id = $1 AND e.status = 'completed' AND e.completed_at IS NOT NULL
      ORDER BY e.completed_at DESC
    `, [req.user.id]);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: "Server error" });
  }
});

module.exports = router;
