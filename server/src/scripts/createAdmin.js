
require("dotenv").config();

const bcrypt = require("bcrypt");
const pool = require("../db");

async function createAdmin() {
  const fullName = process.env.ADMIN_NAME;
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;

  if (!fullName || !email || !password) {
    throw new Error(
      "ADMIN_NAME, ADMIN_EMAIL and ADMIN_PASSWORD are required in .env"
    );
  }

  if (password.length < 12 || password.length > 72) {
    throw new Error("Admin password must be 12-72 characters.");
  }

  const existing = await pool.query(
    "SELECT id FROM admins WHERE email = $1",
    [email]
  );

  if (existing.rows.length > 0) {
    throw new Error("An admin with this email already exists.");
  }

  const passwordHash = await bcrypt.hash(password, 12);

  const result = await pool.query(
    `INSERT INTO admins
     (full_name, email, password_hash, role)
     VALUES ($1, $2, $3, $4)
     RETURNING id, full_name, email, role`,
    [fullName, email, passwordHash, "admin"]
  );

  console.log("Admin created successfully:");
  console.log(result.rows[0]);
}

createAdmin()
  .catch((error) => {
    console.error("Admin creation failed:", error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await pool.end();
  });