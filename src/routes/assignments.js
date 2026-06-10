const express = require("express");
const db = require("../config/db");
const { verifyToken, adminOnly } = require("../middleware/auth");

const router = express.Router();
router.use(verifyToken);

// GET /api/assignments
// Admin: all assignments with learner + resource details
// Learner: their own assignments
router.get("/", async (req, res) => {
  try {
    if (req.user.role === "admin") {
      const { rows } = await db.query(
        `SELECT a.id, a.assigned_at,
                u.id AS learner_id, u.name AS learner_name, u.email AS learner_email, u.plan,
                r.id AS resource_id, r.title AS resource_title, r.type AS resource_type,
                c.title AS course,
                admin.name AS assigned_by
         FROM assignments a
         JOIN users u ON u.id = a.learner_id
         JOIN resources r ON r.id = a.resource_id
         LEFT JOIN courses c ON c.id = r.course_id
         LEFT JOIN users admin ON admin.id = a.assigned_by
         ORDER BY a.assigned_at DESC`
      );
      return res.json(rows);
    }

    const { rows } = await db.query(
      `SELECT a.id, a.assigned_at,
              r.id AS resource_id, r.title AS resource_title, r.type, r.plan,
              c.title AS course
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

// POST /api/assignments  — admin assigns resources to one or more learners
// Body: { learner_ids: [1, 2], resource_ids: [3, 4] }
router.post("/", adminOnly, async (req, res) => {
  const { learner_ids, resource_ids } = req.body;
  if (!learner_ids?.length || !resource_ids?.length) {
    return res.status(400).json({ error: "learner_ids and resource_ids are required" });
  }

  try {
    const pairs = [];
    for (const learnerId of learner_ids) {
      for (const resourceId of resource_ids) {
        pairs.push([learnerId, resourceId, req.user.id]);
      }
    }

    // Insert all pairs, skip duplicates
    let inserted = 0;
    for (const [lid, rid, adminId] of pairs) {
      const { rowCount } = await db.query(
        `INSERT INTO assignments (learner_id, resource_id, assigned_by)
         VALUES ($1, $2, $3)
         ON CONFLICT (learner_id, resource_id) DO NOTHING`,
        [lid, rid, adminId]
      );
      inserted += rowCount;
    }

    res.status(201).json({
      message: `${inserted} assignment(s) created`,
      total_requested: pairs.length,
      inserted,
      skipped: pairs.length - inserted,
    });
  } catch (err) {
    res.status(500).json({ error: "Server error" });
  }
});

// POST /api/assignments/by-course  — assign all resources from a course to learners
// Body: { learner_ids: [1, 2], course_id: 3 }
router.post("/by-course", adminOnly, async (req, res) => {
  const { learner_ids, course_id } = req.body;
  if (!learner_ids?.length || !course_id) {
    return res.status(400).json({ error: "learner_ids and course_id are required" });
  }

  try {
    const { rows: courseResources } = await db.query(
      "SELECT id FROM resources WHERE course_id = $1",
      [course_id]
    );
    if (!courseResources.length) {
      return res.status(400).json({ error: "No resources found for this course" });
    }

    const resource_ids = courseResources.map((r) => r.id);
    let inserted = 0;

    for (const lid of learner_ids) {
      for (const rid of resource_ids) {
        const { rowCount } = await db.query(
          `INSERT INTO assignments (learner_id, resource_id, assigned_by)
           VALUES ($1, $2, $3)
           ON CONFLICT (learner_id, resource_id) DO NOTHING`,
          [lid, rid, req.user.id]
        );
        inserted += rowCount;
      }
    }

    res.status(201).json({
      message: `${inserted} assignment(s) created from course`,
      inserted,
    });
  } catch (err) {
    res.status(500).json({ error: "Server error" });
  }
});

// DELETE /api/assignments/:id  — unassign
router.delete("/:id", adminOnly, async (req, res) => {
  try {
    const { rowCount } = await db.query("DELETE FROM assignments WHERE id = $1", [req.params.id]);
    if (!rowCount) return res.status(404).json({ error: "Assignment not found" });
    res.json({ message: "Assignment removed" });
  } catch (err) {
    res.status(500).json({ error: "Server error" });
  }
});

module.exports = router;
