
const jwt = require("jsonwebtoken");
const pool = require("../db");

function authenticate(req, res, next) {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        success: false,
        message: "Authentication token required.",
      });
    }

    const token = authHeader.split(" ")[1];

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    if (
      !decoded.sub ||
      !["admin", "customer"].includes(decoded.type)
    ) {
      return res.status(401).json({
        success: false,
        message: "Invalid authentication token.",
      });
    }

    req.auth = {
      id: decoded.sub,
      type: decoded.type,
      role: decoded.role || null,
    };

    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: "Invalid or expired token.",
    });
  }
}

async function requireAdmin(req, res, next) {
  if (!req.auth || req.auth.type !== "admin") {
    return res.status(403).json({
      success: false,
      message: "Admin access required.",
    });
  }

  try {
    const result = await pool.query(
      "SELECT id FROM admins WHERE id = $1 AND is_active = TRUE",
      [req.auth.id]
    );

    if (!result.rows[0]) {
      return res.status(403).json({
        success: false,
        message: "Admin account is inactive or unavailable.",
      });
    }

    next();
  } catch (error) {
    console.error("Admin authorization:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to verify admin permissions.",
    });
  }
}

function requireCustomer(req, res, next) {
  if (!req.auth || req.auth.type !== "customer") {
    return res.status(403).json({
      success: false,
      message: "Customer access required.",
    });
  }

  next();
}

module.exports = {
  authenticate,
  requireAdmin,
  requireCustomer,
};