// Run: node migrations/seed.js
require("dotenv").config();
const fs = require("fs");
const path = require("path");
const { Pool } = require("pg");

const pool = new Pool({
  host:     process.env.DB_HOST     || "/var/run/postgresql",
  port:     parseInt(process.env.DB_PORT || "5432"),
  database: process.env.DB_NAME     || "lms_db",
  user:     process.env.DB_USER     || "saptaparana",
  password: process.env.DB_PASSWORD || "",
});

async function run() {
  const client = await pool.connect();
  try {
    console.log("Seeding database...");
    const sql = fs.readFileSync(path.join(__dirname, "002_seed.sql"), "utf8");
    await client.query(sql);
    console.log("✓ Seed data inserted (002_seed.sql)");
    console.log("  All accounts use password: demo1234");
    console.log("  Admin login: admin@edusync.com");
    console.log("  Learner login: priya.sharma@example.com");
  } finally {
    client.release();
    await pool.end();
  }
}

run().catch((err) => {
  console.error("Seed failed:", err.message);
  process.exit(1);
});
