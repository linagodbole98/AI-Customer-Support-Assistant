/**
 * Document Controller
 * Handles document upload, processing pipeline, and management
 */

const path = require("path");
const fs = require("fs");
const Document = require("../models/Document");
const {
  extractTextFromFile,
  splitTextIntoChunks,
  storeEmbeddings,
  deleteDocumentVectors,
} = require("../services/embeddingService");

/**
 * POST /api/documents/upload
 * Upload a PDF/TXT file and trigger the embedding pipeline
 */
const uploadDocument = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: "No file uploaded." });
    }

    const { originalname, filename, path: filePath, mimetype, size } = req.file;

    // Create document record in DB with "pending" status
    const document = await Document.create({
      userId: req.user.id,
      originalName: originalname,
      fileName: filename,
      filePath,
      fileType: mimetype,
      fileSize: size,
      status: "pending",
    });

    // Respond immediately - processing happens asynchronously
    res.status(202).json({
      message: "Document uploaded successfully. Processing started...",
      document: {
        id: document._id,
        originalName: document.originalName,
        fileSize: document.fileSize,
        status: document.status,
        createdAt: document.createdAt,
      },
    });

    // ── Async Processing Pipeline (non-blocking) ───────────────────────────────
    processDocumentPipeline(document, req.user.id).catch((err) => {
      console.error(`Pipeline error for doc ${document._id}:`, err.message);
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Document Processing Pipeline
 * 1. Extract text from file
 * 2. Split into chunks
 * 3. Generate embeddings
 * 4. Store in Pinecone
 *
 * @param {Object} document - Mongoose Document instance
 * @param {string} userId - Owner's user ID
 */
const processDocumentPipeline = async (document, userId) => {
  try {
    console.log(`\n📄 Starting processing pipeline for: ${document.originalName}`);

    // Update status to processing
    await Document.findByIdAndUpdate(document._id, { status: "processing" });

    // Step 1: Extract text
    console.log("  → Step 1: Extracting text...");
    const extractedText = await extractTextFromFile(
      document.filePath,
      document.fileType
    );

    if (!extractedText || extractedText.trim().length < 50) {
      throw new Error("Document appears to be empty or unreadable.");
    }

    // Step 2: Split into chunks
    console.log("  → Step 2: Splitting into chunks...");
    const chunks = await splitTextIntoChunks(extractedText);
    console.log(`     Created ${chunks.length} chunks`);

    // Step 3 & 4: Generate embeddings and store in Pinecone
    console.log("  → Step 3: Generating and storing embeddings...");
    const vectorCount = await storeEmbeddings(
      document._id.toString(),
      userId.toString(),
      chunks
    );

    // Update document with success status
    await Document.findByIdAndUpdate(document._id, {
      status: "completed",
      chunkCount: chunks.length,
      vectorNamespace: `user_${userId}`,
      extractedText: extractedText.substring(0, 50000), // Store first 50k chars
    });

    console.log(`✅ Pipeline complete for "${document.originalName}" | ${vectorCount} vectors stored`);
  } catch (error) {
    console.error(`❌ Pipeline failed for "${document.originalName}":`, error.message);

    await Document.findByIdAndUpdate(document._id, {
      status: "failed",
      errorMessage: error.message,
    });
  }
};

/**
 * GET /api/documents
 * Get all documents for the authenticated user
 */
const getDocuments = async (req, res, next) => {
  try {
    const documents = await Document.find({ userId: req.user.id })
      .select("-extractedText") // Exclude large field
      .sort({ createdAt: -1 });

    res.status(200).json({
      count: documents.length,
      documents,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/documents/:id
 * Get single document details
 */
const getDocument = async (req, res, next) => {
  try {
    const document = await Document.findOne({
      _id: req.params.id,
      userId: req.user.id,
    });

    if (!document) {
      return res.status(404).json({ error: "Document not found." });
    }

    res.status(200).json({ document });
  } catch (error) {
    next(error);
  }
};

/**
 * DELETE /api/documents/:id
 * Delete a document and its associated vectors
 */
const deleteDocument = async (req, res, next) => {
  try {
    const document = await Document.findOne({
      _id: req.params.id,
      userId: req.user.id,
    });

    if (!document) {
      return res.status(404).json({ error: "Document not found." });
    }

    // Delete physical file
    if (fs.existsSync(document.filePath)) {
      fs.unlinkSync(document.filePath);
    }

    // Delete vectors from Pinecone
    await deleteDocumentVectors(document._id.toString(), req.user.id.toString());

    // Delete from MongoDB
    await document.deleteOne();

    res.status(200).json({
      message: "Document deleted successfully.",
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/documents/:id/status
 * Poll document processing status
 */
const getDocumentStatus = async (req, res, next) => {
  try {
    const document = await Document.findOne({
      _id: req.params.id,
      userId: req.user.id,
    }).select("status chunkCount errorMessage originalName");

    if (!document) {
      return res.status(404).json({ error: "Document not found." });
    }

    res.status(200).json({
      id: document._id,
      originalName: document.originalName,
      status: document.status,
      chunkCount: document.chunkCount,
      errorMessage: document.errorMessage,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  uploadDocument,
  getDocuments,
  getDocument,
  deleteDocument,
  getDocumentStatus,
};
