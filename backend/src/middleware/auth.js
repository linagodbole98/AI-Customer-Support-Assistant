/**
 * JWT Authentication Middleware
 * Validates Bearer tokens and attaches user to request object
 */

const jwt = require("jsonwebtoken");
const User = require("../models/User");

const auth = async (req, res, next) => {
  try {
    // Extract token from Authorization header
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        error: "Access denied. No token provided.",
      });
    }

    const token = authHeader.split(" ")[1];

    if (!token) {
      return res.status(401).json({
        error: "Access denied. Invalid token format.",
      });
    }

    // Verify token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Fetch user from DB (ensures user still exists and is active)
    const user = await User.findById(decoded.id).select("-password");

    if (!user) {
      return res.status(401).json({
        error: "Access denied. User not found.",
      });
    }

    if (!user.isActive) {
      return res.status(401).json({
        error: "Account is deactivated. Please contact support.",
      });
    }

    // Attach user to request for downstream use
    req.user = user;
    next();
  } catch (error) {
    if (error.name === "JsonWebTokenError") {
      return res.status(401).json({ error: "Invalid token." });
    }
    if (error.name === "TokenExpiredError") {
      return res.status(401).json({ error: "Token has expired. Please login again." });
    }
    console.error("Auth middleware error:", error);
    return res.status(500).json({ error: "Authentication error." });
  }
};

module.exports = auth;
