/**
 * Chat Controller
 * Handles RAG-powered Q&A and Agentic AI actions (summarize, email reply)
 */

const Chat = require("../models/Chat");
const Document = require("../models/Document");
const { generateRAGResponse } = require("../services/ragService");
const { summarizeDocument, generateEmailReply } = require("../services/agentService");

/**
 * POST /api/chat/message
 * Send a message and get a RAG-powered AI response
 */
const sendMessage = async (req, res, next) => {
  try {
    const { message, documentIds, chatId } = req.body;

    if (!message || message.trim().length === 0) {
      return res.status(400).json({ error: "Message cannot be empty." });
    }

    // Validate documents belong to user
    if (documentIds && documentIds.length > 0) {
      const validDocs = await Document.find({
        _id: { $in: documentIds },
        userId: req.user.id,
        status: "completed",
      });

      if (validDocs.length === 0) {
        return res.status(400).json({
          error:
            "No valid processed documents found. Please upload and wait for processing to complete.",
        });
      }
    }

    // Get or create chat session
    let chat;
    if (chatId) {
      chat = await Chat.findOne({ _id: chatId, userId: req.user.id });
      if (!chat) {
        return res.status(404).json({ error: "Chat session not found." });
      }
    } else {
      chat = await Chat.create({
        userId: req.user.id,
        documentIds: documentIds || [],
        title: message.substring(0, 50) + (message.length > 50 ? "..." : ""),
      });
    }

    // Add user message to chat
    chat.messages.push({
      role: "user",
      content: message,
    });

    // ── RAG Pipeline ────────────────────────────────────────────────────────────
    const { answer, sources, tokensUsed } = await generateRAGResponse(
      message,
      req.user.id.toString(),
      documentIds || [],
      chat.messages.slice(-10) // Last 10 messages for context
    );

    // Add assistant response to chat
    chat.messages.push({
      role: "assistant",
      content: answer,
      sources,
      agentAction: "none",
    });

    // Update token tracking
    chat.totalTokensUsed += tokensUsed;
    await chat.save();

    const lastMessage = chat.messages[chat.messages.length - 1];

    res.status(200).json({
      chatId: chat._id,
      message: {
        id: lastMessage._id,
        role: "assistant",
        content: answer,
        sources,
        timestamp: lastMessage.createdAt,
      },
      tokensUsed,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/chat/sessions
 * Get all chat sessions for the user
 */
const getChatSessions = async (req, res, next) => {
  try {
    const chats = await Chat.find({ userId: req.user.id, isActive: true })
      .select("title createdAt updatedAt totalTokensUsed documentIds")
      .populate("documentIds", "originalName")
      .sort({ updatedAt: -1 })
      .limit(20);

    res.status(200).json({ chats });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/chat/sessions/:chatId
 * Get a specific chat session with full message history
 */
const getChatSession = async (req, res, next) => {
  try {
    const chat = await Chat.findOne({
      _id: req.params.chatId,
      userId: req.user.id,
    }).populate("documentIds", "originalName status");

    if (!chat) {
      return res.status(404).json({ error: "Chat session not found." });
    }

    res.status(200).json({ chat });
  } catch (error) {
    next(error);
  }
};

/**
 * DELETE /api/chat/sessions/:chatId
 * Delete a chat session
 */
const deleteChatSession = async (req, res, next) => {
  try {
    await Chat.findOneAndDelete({
      _id: req.params.chatId,
      userId: req.user.id,
    });

    res.status(200).json({ message: "Chat session deleted." });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/chat/agent/summarize
 * Agentic Action: AI-powered document summarization
 */
const agentSummarize = async (req, res, next) => {
  try {
    const { documentId } = req.body;

    if (!documentId) {
      return res.status(400).json({ error: "documentId is required." });
    }

    const summary = await summarizeDocument(documentId, req.user.id.toString());

    res.status(200).json({
      message: "Document summarized successfully!",
      summary,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/chat/agent/email-reply
 * Agentic Action: Generate email reply from document context
 */
const agentEmailReply = async (req, res, next) => {
  try {
    const { documentId, emailContext } = req.body;

    if (!documentId || !emailContext) {
      return res.status(400).json({
        error: "documentId and emailContext are required.",
      });
    }

    const emailReply = await generateEmailReply(
      documentId,
      req.user.id.toString(),
      emailContext
    );

    res.status(200).json({
      message: "Email reply generated successfully!",
      emailReply,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  sendMessage,
  getChatSessions,
  getChatSession,
  deleteChatSession,
  agentSummarize,
  agentEmailReply,
};
