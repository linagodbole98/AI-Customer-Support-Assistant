/**
 * Document Model
 * Tracks uploaded documents, their processing status, and metadata
 */

const mongoose = require("mongoose");

const documentSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    originalName: {
      type: String,
      required: true,
      trim: true,
    },
    fileName: {
      type: String,
      required: true, // Stored filename (UUID-based)
    },
    filePath: {
      type: String,
      required: true,
    },
    fileType: {
      type: String,
      enum: ["pdf", "txt", "text/plain", "application/pdf"],
      required: true,
    },
    fileSize: {
      type: Number, // in bytes
      required: true,
    },
    // Processing status for async embedding pipeline
    status: {
      type: String,
      enum: ["pending", "processing", "completed", "failed"],
      default: "pending",
    },
    // Number of text chunks created from this document
    chunkCount: {
      type: Number,
      default: 0,
    },
    // Pinecone namespace for this document's vectors
    vectorNamespace: {
      type: String,
    },
    // Brief AI-generated summary of the document
    summary: {
      type: String,
      default: null,
    },
    errorMessage: {
      type: String,
      default: null,
    },
    // Raw extracted text (stored for re-processing)
    extractedText: {
      type: String,
      select: false, // Large field, exclude by default
    },
  },
  {
    timestamps: true,
  }
);

// ─── Index for faster user-document queries ────────────────────────────────────
documentSchema.index({ userId: 1, createdAt: -1 });
documentSchema.index({ userId: 1, status: 1 });

module.exports = mongoose.model("Document", documentSchema);
