/**
 * Authentication Routes
 * /api/auth/*
 */

const express = require("express");
const router = express.Router();
const auth = require("../middleware/auth");
const {
  register,
  login,
  getProfile,
  updateProfile,
} = require("../controllers/authController");

// Public routes
router.post("/register", register);
router.post("/login", login);

// Protected routes (require JWT)
router.get("/me", auth, getProfile);
router.put("/profile", auth, updateProfile);

module.exports = router;
