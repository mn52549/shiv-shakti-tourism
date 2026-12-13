
const express = require("express");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const { z } = require("zod");

const pool = require("../db");

const {
  authenticate,
  requireAdmin,
  requireCustomer,
} = require("../middleware/auth");

const router = express.Router();

// Generate JWT
function generateToken(user, type) {
  const payload = {
    sub: String(user.id),
    type,
  };

  if (type === "admin") {
    payload.role = user.role;
  }

  return jwt.sign(
    payload,
    process.env.JWT_SECRET,
    {
      expiresIn: process.env.JWT_EXPIRES_IN || "7d",
    }
  );
}

// CUSTOMER REGISTRATION
router.post("/customer/register", async (req, res) => {
  try {
    const schema = z.object({
      full_name: z.string().trim().min(2).max(150),
      phone: z.string().trim().min(8).max(20),
      password: z.string().min(8).max(72),
    });

    const validation = schema.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid registration details.",
        errors: validation.error.issues,
      });
    }

    const { full_name, phone, password } = validation.data;

    const passwordHash = await bcrypt.hash(password, 12);

    const result = await pool.query(
      `INSERT INTO customers
       (full_name, phone, password_hash)
       VALUES ($1, $2, $3)
       RETURNING id, full_name, phone`,
      [full_name, phone, passwordHash]
    );

    const customer = result.rows[0];

    const token = generateToken(customer, "customer");

    return res.status(201).json({
      success: true,
      message: "Customer registered successfully.",
      token,
      customer,
    });

  } catch (error) {
    if (error.code === "23505") {
      return res.status(409).json({
        success: false,
        message: "This phone number is already registered.",
      });
    }

    console.error("Customer registration:", error.message);

    return res.status(500).json({
      success: false,
      message: "Registration failed.",
    });
  }
});

// CUSTOMER LOGIN
router.post("/customer/login", async (req, res) => {
  try {
    const schema = z.object({
      phone: z.string().trim().min(8).max(20),
      password: z.string().min(1).max(72),
    });

    const validation = schema.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid login details.",
      });
    }

    const { phone, password } = validation.data;

    const result = await pool.query(
      `SELECT id, full_name, phone, password_hash
       FROM customers
       WHERE phone = $1`,
      [phone]
    );

    const customer = result.rows[0];

    if (
      !customer ||
      !customer.password_hash ||
      !(await bcrypt.compare(password, customer.password_hash))
    ) {
      return res.status(401).json({
        success: false,
        message: "Invalid phone number or password.",
      });
    }

    const token = generateToken(customer, "customer");

    delete customer.password_hash;

    return res.json({
      success: true,
      message: "Customer login successful.",
      token,
      customer,
    });

  } catch (error) {
    console.error("Customer login:", error.message);

    return res.status(500).json({
      success: false,
      message: "Login failed.",
    });
  }
});

// ADMIN LOGIN
router.post("/admin/login", async (req, res) => {
  try {
    const schema = z.object({
      email: z.string().trim().email().transform(v => v.toLowerCase()),
      password: z.string().min(1).max(72),
    });

    const validation = schema.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid login details.",
      });
    }

    const { email, password } = validation.data;

    const result = await pool.query(
      `SELECT id, full_name, email, password_hash, role, is_active
       FROM admins
       WHERE email = $1`,
      [email]
    );

    const admin = result.rows[0];

    if (
      !admin ||
      !admin.is_active ||
      !(await bcrypt.compare(password, admin.password_hash))
    ) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password.",
      });
    }

    const token = generateToken(admin, "admin");

    delete admin.password_hash;

    return res.json({
      success: true,
      message: "Admin login successful.",
      token,
      admin,
    });

  } catch (error) {
    console.error("Admin login:", error.message);

    return res.status(500).json({
      success: false,
      message: "Admin login failed.",
    });
  }
});

// PROTECTED CUSTOMER PROFILE
router.get(
  "/customer/me",
  authenticate,
  requireCustomer,
  async (req, res) => {
    try {
      const result = await pool.query(
        `SELECT id, full_name, phone, email, created_at
         FROM customers
         WHERE id = $1`,
        [req.auth.id]
      );

      if (!result.rows[0]) {
        return res.status(404).json({
          success: false,
          message: "Customer not found.",
        });
      }

      res.json({
        success: true,
        customer: result.rows[0],
      });

    } catch (error) {
      res.status(500).json({
        success: false,
        message: "Could not fetch customer profile.",
      });
    }
  }
);

// PROTECTED ADMIN PROFILE
router.get(
  "/admin/me",
  authenticate,
  requireAdmin,
  async (req, res) => {
    try {
      const result = await pool.query(
        `SELECT id, full_name, email, role, is_active, created_at
         FROM admins
         WHERE id = $1`,
        [req.auth.id]
      );

      const admin = result.rows[0];

      if (!admin || !admin.is_active) {
        return res.status(403).json({
          success: false,
          message: "Admin account is unavailable.",
        });
      }

      res.json({
        success: true,
        admin,
      });

    } catch (error) {
      res.status(500).json({
        success: false,
        message: "Could not fetch admin profile.",
      });
    }
  }
);

module.exports = router;