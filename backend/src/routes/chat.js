/**
 * Chat Routes
 * /api/chat/*
 */

const express = require("express");
const router = express.Router();
const auth = require("../middleware/auth");
const {
  sendMessage,
  getChatSessions,
  getChatSession,
  deleteChatSession,
  agentSummarize,
  agentEmailReply,
} = require("../controllers/chatController");

// All chat routes require authentication
router.use(auth);

// Chat session management
router.get("/sessions", getChatSessions);
router.get("/sessions/:chatId", getChatSession);
router.delete("/sessions/:chatId", deleteChatSession);

// RAG-powered messaging
router.post("/message", sendMessage);

// Agentic AI actions
router.post("/agent/summarize", agentSummarize);
router.post("/agent/email-reply", agentEmailReply);

module.exports = router;
