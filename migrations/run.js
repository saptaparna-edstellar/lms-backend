// Run: node migrations/run.js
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
    console.log("Running migrations...");
    const sql = fs.readFileSync(path.join(__dirname, "001_schema.sql"), "utf8");
    await client.query(sql);
    console.log("✓ Schema applied (001_schema.sql)");
  } finally {
    client.release();
    await pool.end();
  }
}

run().catch((err) => {
  console.error("Migration failed:", err.message);
  process.exit(1);
});
