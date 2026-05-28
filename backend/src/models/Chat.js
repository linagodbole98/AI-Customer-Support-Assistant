/**
 * Chat Model
 * Stores chat sessions and message history for each user
 */

const mongoose = require("mongoose");

// Individual message schema (embedded in Chat)
const messageSchema = new mongoose.Schema(
  {
    role: {
      type: String,
      enum: ["user", "assistant", "system"],
      required: true,
    },
    content: {
      type: String,
      required: true,
    },
    // Source chunks used to generate this response (for RAG transparency)
    sources: [
      {
        documentId: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Document",
        },
        documentName: String,
        chunkText: String, // Snippet of the retrieved chunk
        score: Number, // Similarity score
      },
    ],
    // Track if this was an agentic action
    agentAction: {
      type: String,
      enum: ["none", "summarize", "email_reply"],
      default: "none",
    },
  },
  {
    timestamps: true,
  }
);

// Main chat session schema
const chatSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    // Documents this chat is scoped to (can query across multiple docs)
    documentIds: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Document",
      },
    ],
    title: {
      type: String,
      default: "New Conversation",
      maxlength: 100,
    },
    messages: [messageSchema],
    isActive: {
      type: Boolean,
      default: true,
    },
    // Token usage tracking
    totalTokensUsed: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
  }
);

// ─── Auto-generate chat title from first user message ─────────────────────────
chatSchema.methods.generateTitle = function () {
  const firstUserMessage = this.messages.find((m) => m.role === "user");
  if (firstUserMessage) {
    this.title =
      firstUserMessage.content.substring(0, 50) +
      (firstUserMessage.content.length > 50 ? "..." : "");
  }
};

chatSchema.index({ userId: 1, createdAt: -1 });

module.exports = mongoose.model("Chat", chatSchema);
