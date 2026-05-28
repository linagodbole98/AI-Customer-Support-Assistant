/**
 * FileUpload Component
 * Drag-and-drop file upload with progress indicator and processing status polling
 */

import React, { useState, useRef, useCallback, useEffect } from "react";
import { documentsAPI } from "../../services/api";
import toast from "react-hot-toast";
import { Upload, FileText, X, CheckCircle, AlertCircle, Loader, File } from "lucide-react";

const STATUS_LABELS = {
  pending: { label: "Queued", color: "text-accent-amber", icon: Loader },
  processing: { label: "Processing", color: "text-brand-400", icon: Loader },
  completed: { label: "Ready", color: "text-accent-emerald", icon: CheckCircle },
  failed: { label: "Failed", color: "text-accent-rose", icon: AlertCircle },
};

const FileUpload = ({ onUploadSuccess }) => {
  const [isDragOver, setIsDragOver] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isUploading, setIsUploading] = useState(false);
  const [documents, setDocuments] = useState([]);
  const [loadingDocs, setLoadingDocs] = useState(true);
  const fileInputRef = useRef(null);
  const pollingIntervals = useRef({});

  // Load existing documents on mount
  useEffect(() => {
    loadDocuments();
    return () => {
      // Cleanup all polling intervals
      Object.values(pollingIntervals.current).forEach(clearInterval);
    };
  }, []);

  const loadDocuments = async () => {
    try {
      const res = await documentsAPI.getAll();
      setDocuments(res.data.documents || []);

      // Poll status for any pending/processing docs
      res.data.documents?.forEach((doc) => {
        if (doc.status === "pending" || doc.status === "processing") {
          startPolling(doc._id);
        }
      });
    } catch {
      // Silently fail on load
    } finally {
      setLoadingDocs(false);
    }
  };

  const startPolling = (docId) => {
    if (pollingIntervals.current[docId]) return;

    pollingIntervals.current[docId] = setInterval(async () => {
      try {
        const res = await documentsAPI.getStatus(docId);
        const { status } = res.data;

        setDocuments((prev) =>
          prev.map((d) => (d._id === docId ? { ...d, ...res.data } : d))
        );

        // Stop polling once terminal state is reached
        if (status === "completed" || status === "failed") {
          clearInterval(pollingIntervals.current[docId]);
          delete pollingIntervals.current[docId];

          if (status === "completed") {
            toast.success("Document processed and ready for Q&A!");
            onUploadSuccess?.();
          } else {
            toast.error("Document processing failed.");
          }
        }
      } catch {
        clearInterval(pollingIntervals.current[docId]);
      }
    }, 3000); // Poll every 3 seconds
  };

  const handleFileSelect = useCallback(async (file) => {
    if (!file) return;

    const allowedTypes = ["application/pdf", "text/plain"];
    const fileExt = file.name.split(".").pop().toLowerCase();

    if (!allowedTypes.includes(file.type) && !["pdf", "txt"].includes(fileExt)) {
      toast.error("Only PDF and TXT files are allowed.");
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      toast.error("File size must be under 10MB.");
      return;
    }

    setIsUploading(true);
    setUploadProgress(0);

    const formData = new FormData();
    formData.append("document", file);

    try {
      const res = await documentsAPI.upload(formData, (progressEvent) => {
        const pct = Math.round((progressEvent.loaded * 100) / progressEvent.total);
        setUploadProgress(pct);
      });

      const newDoc = res.data.document;
      setDocuments((prev) => [{ ...newDoc, originalName: file.name }, ...prev]);
      toast.success("File uploaded! Processing started...");

      // Start polling for this new document
      startPolling(newDoc.id);
    } catch (error) {
      toast.error(error.message || "Upload failed.");
    } finally {
      setIsUploading(false);
      setUploadProgress(0);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }, []);

  const handleDrop = useCallback(
    (e) => {
      e.preventDefault();
      setIsDragOver(false);
      const file = e.dataTransfer.files[0];
      handleFileSelect(file);
    },
    [handleFileSelect]
  );

  const handleDelete = async (docId) => {
    if (!confirm("Delete this document and its associated data?")) return;

    try {
      await documentsAPI.delete(docId);
      setDocuments((prev) => prev.filter((d) => d._id !== docId));
      clearInterval(pollingIntervals.current[docId]);
      toast.success("Document deleted.");
    } catch (error) {
      toast.error(error.message || "Delete failed.");
    }
  };

  const formatFileSize = (bytes) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  return (
    <div className="space-y-6">
      {/* Upload Zone */}
      <div
        onDragOver={(e) => { e.preventDefault(); setIsDragOver(true); }}
        onDragLeave={() => setIsDragOver(false)}
        onDrop={handleDrop}
        onClick={() => !isUploading && fileInputRef.current?.click()}
        className={`relative border-2 border-dashed rounded-2xl p-10 text-center cursor-pointer transition-all duration-300 ${
          isDragOver
            ? "border-brand-500 bg-brand-600/10 scale-[1.01]"
            : "border-surface-600 hover:border-brand-500/50 hover:bg-surface-700/30"
        } ${isUploading ? "pointer-events-none opacity-70" : ""}`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,.txt"
          onChange={(e) => handleFileSelect(e.target.files[0])}
          className="hidden"
        />

        <div className="flex flex-col items-center gap-3">
          <div className={`w-14 h-14 rounded-2xl flex items-center justify-center transition-all ${
            isDragOver ? "bg-brand-600/30" : "bg-surface-700"
          }`}>
            <Upload size={24} className={isDragOver ? "text-brand-400" : "text-slate-400"} />
          </div>

          {isUploading ? (
            <div className="space-y-2 w-full max-w-xs">
              <p className="text-sm text-slate-300 font-medium">Uploading file...</p>
              <div className="w-full bg-surface-700 rounded-full h-1.5 overflow-hidden">
                <div
                  className="h-full bg-brand-500 rounded-full transition-all duration-300"
                  style={{ width: `${uploadProgress}%` }}
                />
              </div>
              <p className="text-xs text-slate-500">{uploadProgress}%</p>
            </div>
          ) : (
            <>
              <div>
                <p className="text-slate-200 font-medium">
                  Drop a file here, or <span className="text-brand-400">browse</span>
                </p>
                <p className="text-slate-500 text-sm mt-1">
                  Supports PDF and TXT — up to 10MB
                </p>
              </div>
              <div className="flex gap-2">
                <span className="tag">PDF</span>
                <span className="tag">TXT</span>
                <span className="tag">Max 10MB</span>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Documents List */}
      <div>
        <h3 className="text-sm font-medium text-slate-400 mb-3 uppercase tracking-wider">
          Uploaded Documents ({documents.length})
        </h3>

        {loadingDocs ? (
          <div className="flex items-center justify-center py-8">
            <Loader size={20} className="text-brand-400 animate-spin" />
          </div>
        ) : documents.length === 0 ? (
          <div className="text-center py-10 bg-surface-800/30 rounded-2xl border border-surface-700/50">
            <FileText size={32} className="text-slate-600 mx-auto mb-3" />
            <p className="text-slate-500 text-sm">No documents uploaded yet</p>
          </div>
        ) : (
          <div className="space-y-2">
            {documents.map((doc) => {
              const statusInfo = STATUS_LABELS[doc.status] || STATUS_LABELS.pending;
              const StatusIcon = statusInfo.icon;
              return (
                <div key={doc._id} className="flex items-center gap-3 p-3.5 bg-surface-800 border border-surface-700 rounded-xl hover:border-surface-600 transition-all animate-fade-in">
                  <div className="w-9 h-9 bg-brand-600/15 rounded-lg flex items-center justify-center flex-shrink-0">
                    <File size={16} className="text-brand-400" />
                  </div>

                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-slate-200 font-medium truncate">{doc.originalName}</p>
                    <div className="flex items-center gap-2 mt-0.5">
                      {doc.fileSize && (
                        <span className="text-xs text-slate-500">{formatFileSize(doc.fileSize)}</span>
                      )}
                      {doc.chunkCount > 0 && (
                        <span className="text-xs text-slate-500">• {doc.chunkCount} chunks</span>
                      )}
                    </div>
                  </div>

                  {/* Status Badge */}
                  <div className={`flex items-center gap-1.5 text-xs font-medium ${statusInfo.color}`}>
                    <StatusIcon
                      size={12}
                      className={doc.status === "processing" || doc.status === "pending" ? "animate-spin" : ""}
                    />
                    {statusInfo.label}
                  </div>

                  {/* Delete Button */}
                  <button
                    onClick={() => handleDelete(doc._id)}
                    className="p-1.5 rounded-lg text-slate-600 hover:text-accent-rose hover:bg-surface-700 transition-all"
                  >
                    <X size={14} />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default FileUpload;
