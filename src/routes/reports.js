const express = require("express");
const db = require("../config/db");
const { verifyToken, adminOnly } = require("../middleware/auth");

const router = express.Router();
router.use(verifyToken, adminOnly);

// GET /api/reports
router.get("/", async (req, res) => {
  try {
    const [
      { rows: [totals] },
      { rows: planDist },
      { rows: topCourses },
      { rows: recentEnrollments },
      { rows: enrollmentByMonth },
      { rows: completionByCourse },
    ] = await Promise.all([
      db.query(`
        SELECT
          (SELECT COUNT(*) FROM users WHERE role = 'learner')              AS total_learners,
          (SELECT COUNT(*) FROM courses WHERE status = 'published')        AS published_courses,
          (SELECT COUNT(*) FROM resources)                                  AS total_resources,
          (SELECT COUNT(*) FROM assignments)                                AS total_assignments,
          (SELECT COUNT(*) FROM enrollments)                                AS total_enrollments,
          (SELECT COUNT(*) FROM enrollments WHERE status = 'completed')     AS completed_enrollments
      `),
      db.query(`
        SELECT plan, COUNT(*)::int AS count
        FROM users WHERE role = 'learner'
        GROUP BY plan ORDER BY count DESC
      `),
      db.query(`
        SELECT c.title, COUNT(e.learner_id)::int AS enrollments
        FROM courses c LEFT JOIN enrollments e ON e.course_id = c.id
        GROUP BY c.id ORDER BY enrollments DESC LIMIT 5
      `),
      db.query(`
        SELECT u.name, u.email, u.plan, c.title AS course, e.enrolled_at
        FROM enrollments e
        JOIN users u ON u.id = e.learner_id
        JOIN courses c ON c.id = e.course_id
        ORDER BY e.enrolled_at DESC LIMIT 10
      `),
      // Real monthly enrollment counts for the last 6 months
      db.query(`
        SELECT TO_CHAR(enrolled_at, 'Mon') AS month,
               EXTRACT(MONTH FROM enrolled_at)::int AS month_num,
               EXTRACT(YEAR  FROM enrolled_at)::int AS year,
               COUNT(*)::int AS count
        FROM enrollments
        WHERE enrolled_at >= NOW() - INTERVAL '6 months'
        GROUP BY month, month_num, year
        ORDER BY year, month_num
      `),
      // Real completion rate per course
      db.query(`
        SELECT c.title AS course,
               COUNT(e.learner_id)::int AS total,
               COUNT(e.learner_id) FILTER (WHERE e.status = 'completed')::int AS completed,
               CASE WHEN COUNT(e.learner_id) > 0
                    THEN ROUND(COUNT(e.learner_id) FILTER (WHERE e.status = 'completed') * 100.0 / COUNT(e.learner_id))::int
                    ELSE 0 END AS rate
        FROM courses c
        LEFT JOIN enrollments e ON e.course_id = c.id
        WHERE c.status = 'published'
        GROUP BY c.id ORDER BY total DESC LIMIT 8
      `),
    ]);

    res.json({
      totals,
      plan_distribution:   planDist,
      top_courses:         topCourses,
      recent_enrollments:  recentEnrollments,
      enrollment_by_month: enrollmentByMonth,
      completion_by_course: completionByCourse,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

// GET /api/reports/learner-progress
router.get("/learner-progress", async (req, res) => {
  try {
    const { rows } = await db.query(`
      SELECT u.id, u.name, u.email, u.plan,
             COUNT(DISTINCT e.course_id)::int AS enrolled,
             COUNT(DISTINCT e.course_id) FILTER (WHERE e.status = 'completed')::int AS completed,
             COUNT(DISTINCT a.resource_id)::int AS assigned_resources
      FROM users u
      LEFT JOIN enrollments e ON e.learner_id = u.id
      LEFT JOIN assignments a ON a.learner_id = u.id
      WHERE u.role = 'learner'
      GROUP BY u.id ORDER BY u.name
    `);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: "Server error" });
  }
});

module.exports = router;
