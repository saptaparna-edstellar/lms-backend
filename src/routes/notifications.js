const express = require("express");
const db = require("../config/db");
const { verifyToken } = require("../middleware/auth");

const router = express.Router();
router.use(verifyToken);

// GET /api/notifications  — derived from real DB events for the learner
router.get("/", async (req, res) => {
  try {
    const { rows } = await db.query(`
      SELECT * FROM (
        -- Resource assigned
        SELECT
          'assignment_' || a.resource_id || '_' || a.learner_id AS id,
          'enrollment' AS type,
          'New Resource Assigned' AS title,
          'Resource "' || r.title || '" has been assigned to you.' AS message,
          TO_CHAR(a.assigned_at, 'DD Mon YYYY') AS date,
          TO_CHAR(a.assigned_at, 'HH12:MI AM') AS time,
          a.assigned_at AS created_at
        FROM assignments a
        JOIN resources r ON r.id = a.resource_id
        WHERE a.learner_id = $1

        UNION ALL

        -- Course enrolled
        SELECT
          'enrollment_' || e.id AS id,
          'enrollment' AS type,
          'Enrolled in Course' AS title,
          'You have been enrolled in "' || c.title || '".' AS message,
          TO_CHAR(e.enrolled_at, 'DD Mon YYYY') AS date,
          TO_CHAR(e.enrolled_at, 'HH12:MI AM') AS time,
          e.enrolled_at AS created_at
        FROM enrollments e
        JOIN courses c ON c.id = e.course_id
        WHERE e.learner_id = $1

        UNION ALL

        -- Course completed
        SELECT
          'completed_' || e.id AS id,
          'certificate' AS type,
          'Course Completed' AS title,
          'Congratulations! You completed "' || c.title || '". Your certificate is ready.' AS message,
          TO_CHAR(e.enrolled_at, 'DD Mon YYYY') AS date,
          TO_CHAR(e.enrolled_at, 'HH12:MI AM') AS time,
          e.enrolled_at AS created_at
        FROM enrollments e
        JOIN courses c ON c.id = e.course_id
        WHERE e.learner_id = $1 AND e.status = 'completed'
      ) events
      ORDER BY created_at DESC
      LIMIT 30
    `, [req.user.id]);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: "Server error" });
  }
});

module.exports = router;
