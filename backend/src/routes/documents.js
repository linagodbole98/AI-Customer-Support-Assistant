/**
 * Document Routes
 * /api/documents/*
 */

const express = require("express");
const router = express.Router();
const auth = require("../middleware/auth");
const { upload, handleUploadError } = require("../middleware/upload");
const {
  uploadDocument,
  getDocuments,
  getDocument,
  deleteDocument,
  getDocumentStatus,
} = require("../controllers/documentController");

// All document routes require authentication
router.use(auth);

router.get("/", getDocuments);
router.post("/upload", upload.single("document"), handleUploadError, uploadDocument);
router.get("/:id", getDocument);
router.get("/:id/status", getDocumentStatus);
router.delete("/:id", deleteDocument);

module.exports = router;
