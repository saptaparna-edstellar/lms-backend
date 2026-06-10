const { Pool } = require("pg");

const pool = new Pool({
  host:     process.env.DB_HOST     || "/var/run/postgresql",
  port:     parseInt(process.env.DB_PORT || "5432"),
  database: process.env.DB_NAME     || "lms_db",
  user:     process.env.DB_USER     || "saptaparana",
  password: process.env.DB_PASSWORD || "",
});

pool.on("error", (err) => {
  console.error("Unexpected PostgreSQL error:", err);
  process.exit(-1);
});

module.exports = {
  query: (text, params) => pool.query(text, params),
  pool,
};
