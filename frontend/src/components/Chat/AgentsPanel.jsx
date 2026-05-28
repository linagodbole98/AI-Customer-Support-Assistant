/**
 * AgentsPanel Component
 * UI for Agentic AI features: Document Summarization and Email Reply Generation
 */

import React, { useState, useEffect } from "react";
import { chatAPI, documentsAPI } from "../../services/api";
import toast from "react-hot-toast";
import {
  Sparkles, FileText, Mail, ChevronDown, Loader,
  Copy, CheckCheck, Zap, Brain
} from "lucide-react";

const AgentsPanel = () => {
  const [documents, setDocuments] = useState([]);
  const [selectedDocId, setSelectedDocId] = useState("");
  const [activeAgent, setActiveAgent] = useState(null); // 'summarize' | 'email'
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [emailContext, setEmailContext] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    loadDocuments();
  }, []);

  const loadDocuments = async () => {
    try {
      const res = await documentsAPI.getAll();
      const completedDocs = res.data.documents?.filter((d) => d.status === "completed") || [];
      setDocuments(completedDocs);
      if (completedDocs.length > 0) setSelectedDocId(completedDocs[0]._id);
    } catch {}
  };

  const runSummarize = async () => {
    if (!selectedDocId) { toast.error("Select a document first."); return; }
    setIsLoading(true);
    setResult(null);
    setActiveAgent("summarize");
    try {
      const res = await chatAPI.summarizeDocument(selectedDocId);
      setResult({ type: "summarize", data: res.data.summary });
      toast.success("Document summarized!");
    } catch (error) {
      toast.error(error.message || "Summarization failed.");
    } finally {
      setIsLoading(false);
    }
  };

  const runEmailReply = async () => {
    if (!selectedDocId) { toast.error("Select a document first."); return; }
    if (!emailContext.trim()) { toast.error("Describe the email scenario."); return; }
    setIsLoading(true);
    setResult(null);
    setActiveAgent("email");
    try {
      const res = await chatAPI.generateEmailReply(selectedDocId, emailContext);
      setResult({ type: "email", data: res.data.emailReply });
      toast.success("Email reply generated!");
    } catch (error) {
      toast.error(error.message || "Email generation failed.");
    } finally {
      setIsLoading(false);
    }
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    toast.success("Copied to clipboard!");
    setTimeout(() => setCopied(false), 2000);
  };

  const getEmailText = (data) =>
    `Subject: ${data.subject}\n\n${data.greeting}\n\n${data.body}\n\n${data.closing}\n\n${data.signature || "[Your Signature]"}`;

  return (
    <div className="max-w-3xl mx-auto space-y-6 p-2">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 bg-brand-600/20 rounded-xl flex items-center justify-center">
          <Zap size={20} className="text-brand-400" />
        </div>
        <div>
          <h2 className="font-display text-xl font-bold text-white">AI Agents</h2>
          <p className="text-sm text-slate-500">Autonomous AI actions on your documents</p>
        </div>
      </div>

      {/* Document Selector */}
      <div className="card">
        <label className="block text-sm font-medium text-slate-300 mb-2">
          Select Document
        </label>
        {documents.length === 0 ? (
          <div className="flex items-center gap-2 p-3 bg-surface-700/30 rounded-xl border border-surface-600/50">
            <FileText size={14} className="text-slate-500" />
            <p className="text-sm text-slate-500">
              No processed documents. Upload documents in the Documents tab first.
            </p>
          </div>
        ) : (
          <div className="relative">
            <select
              value={selectedDocId}
              onChange={(e) => setSelectedDocId(e.target.value)}
              className="input-field appearance-none pr-10 cursor-pointer"
            >
              {documents.map((doc) => (
                <option key={doc._id} value={doc._id}>
                  {doc.originalName}
                </option>
              ))}
            </select>
            <ChevronDown size={14} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none" />
          </div>
        )}
      </div>

      {/* Agent Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Agent 1: Summarize */}
        <div className="card border border-surface-700 hover:border-brand-500/30 transition-all">
          <div className="flex items-center gap-2.5 mb-3">
            <div className="w-9 h-9 bg-brand-600/20 rounded-xl flex items-center justify-center">
              <Brain size={18} className="text-brand-400" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-white">Document Summarizer</h3>
              <p className="text-xs text-slate-500">Extract key insights instantly</p>
            </div>
          </div>
          <p className="text-xs text-slate-400 mb-4 leading-relaxed">
            AI analyzes the full document and generates a structured summary with key points, topics, and an overview.
          </p>
          <button
            onClick={runSummarize}
            disabled={isLoading || !selectedDocId || documents.length === 0}
            className="btn-primary w-full justify-center text-sm"
          >
            {isLoading && activeAgent === "summarize" ? (
              <><Loader size={14} className="animate-spin" /> Summarizing...</>
            ) : (
              <><Sparkles size={14} /> Summarize Document</>
            )}
          </button>
        </div>

        {/* Agent 2: Email Reply */}
        <div className="card border border-surface-700 hover:border-brand-500/30 transition-all">
          <div className="flex items-center gap-2.5 mb-3">
            <div className="w-9 h-9 bg-accent-cyan/10 rounded-xl flex items-center justify-center">
              <Mail size={18} className="text-accent-cyan" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-white">Email Reply Generator</h3>
              <p className="text-xs text-slate-500">Professional replies from context</p>
            </div>
          </div>
          <textarea
            value={emailContext}
            onChange={(e) => setEmailContext(e.target.value)}
            placeholder="Describe the email scenario (e.g., 'Reply to a customer asking about our refund policy based on the terms document')"
            rows={3}
            className="input-field text-xs mb-3 resize-none leading-relaxed"
          />
          <button
            onClick={runEmailReply}
            disabled={isLoading || !selectedDocId || !emailContext.trim() || documents.length === 0}
            className="btn-primary w-full justify-center text-sm bg-accent-cyan/20 hover:bg-accent-cyan/30 text-accent-cyan border border-accent-cyan/30"
          >
            {isLoading && activeAgent === "email" ? (
              <><Loader size={14} className="animate-spin" /> Generating...</>
            ) : (
              <><Mail size={14} /> Generate Email Reply</>
            )}
          </button>
        </div>
      </div>

      {/* Results Panel */}
      {result && (
        <div className="card border border-brand-500/20 animate-slide-up">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Sparkles size={16} className="text-brand-400" />
              <h3 className="text-sm font-semibold text-white">
                {result.type === "summarize" ? "Document Summary" : "Generated Email Reply"}
              </h3>
            </div>
            <button
              onClick={() =>
                copyToClipboard(
                  result.type === "email"
                    ? getEmailText(result.data)
                    : `${result.data.overview}\n\nKey Points:\n${result.data.keyPoints?.join("\n• ")}`
                )
              }
              className="flex items-center gap-1.5 text-xs text-slate-400 hover:text-brand-300 transition-colors"
            >
              {copied ? <CheckCheck size={13} className="text-accent-emerald" /> : <Copy size={13} />}
              {copied ? "Copied!" : "Copy"}
            </button>
          </div>

          {/* Summary Result */}
          {result.type === "summarize" && (
            <div className="space-y-4">
              {result.data.title && (
                <div>
                  <p className="text-xs text-slate-500 uppercase tracking-wider mb-1">Title</p>
                  <p className="text-sm font-semibold text-white">{result.data.title}</p>
                </div>
              )}
              <div>
                <p className="text-xs text-slate-500 uppercase tracking-wider mb-1">Overview</p>
                <p className="text-sm text-slate-300 leading-relaxed">{result.data.overview}</p>
              </div>
              {result.data.keyPoints?.length > 0 && (
                <div>
                  <p className="text-xs text-slate-500 uppercase tracking-wider mb-2">Key Points</p>
                  <ul className="space-y-1.5">
                    {result.data.keyPoints.map((point, i) => (
                      <li key={i} className="flex items-start gap-2 text-sm text-slate-300">
                        <span className="text-brand-400 mt-0.5 flex-shrink-0">•</span>
                        {point}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {result.data.topics?.length > 0 && (
                <div>
                  <p className="text-xs text-slate-500 uppercase tracking-wider mb-2">Topics</p>
                  <div className="flex flex-wrap gap-2">
                    {result.data.topics.map((topic, i) => (
                      <span key={i} className="tag">{topic}</span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Email Result */}
          {result.type === "email" && (
            <div className="space-y-3 font-mono text-sm">
              <div className="p-3 bg-surface-700/50 rounded-xl">
                <span className="text-slate-500 text-xs">Subject: </span>
                <span className="text-white font-semibold">{result.data.subject}</span>
              </div>
              <div className="p-4 bg-surface-700/30 rounded-xl space-y-3 text-slate-300 leading-relaxed text-xs">
                <p>{result.data.greeting}</p>
                <p className="whitespace-pre-wrap">{result.data.body}</p>
                <p>{result.data.closing}</p>
                <p className="text-slate-500">{result.data.signature || "[Your Name]"}</p>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default AgentsPanel;
