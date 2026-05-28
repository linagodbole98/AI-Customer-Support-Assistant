/**
 * ChatInterface Component
 * Full-featured chat UI with RAG-powered responses, source attribution,
 * document selection, and conversation history
 */

import React, { useState, useRef, useEffect, useCallback } from "react";
import { chatAPI, documentsAPI } from "../../services/api";
import toast from "react-hot-toast";
import {
  Send, Bot, User, FileText, ChevronDown, Loader,
  MessageSquare, Plus, Trash2, ExternalLink, Info
} from "lucide-react";
import MessageBubble from "./MessageBubble";
import TypingIndicator from "./TypingIndicator";

const ChatInterface = () => {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [chatId, setChatId] = useState(null);
  const [documents, setDocuments] = useState([]);
  const [selectedDocIds, setSelectedDocIds] = useState([]);
  const [showDocSelector, setShowDocSelector] = useState(false);
  const [chatSessions, setChatSessions] = useState([]);
  const [showSidebar, setShowSidebar] = useState(true);
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    loadDocuments();
    loadChatSessions();
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const loadDocuments = async () => {
    try {
      const res = await documentsAPI.getAll();
      const completedDocs = res.data.documents?.filter((d) => d.status === "completed") || [];
      setDocuments(completedDocs);
      // Auto-select all completed documents
      setSelectedDocIds(completedDocs.map((d) => d._id));
    } catch {}
  };

  const loadChatSessions = async () => {
    try {
      const res = await chatAPI.getSessions();
      setChatSessions(res.data.chats || []);
    } catch {}
  };

  const loadChatSession = async (sessionId) => {
    try {
      const res = await chatAPI.getSession(sessionId);
      const chat = res.data.chat;
      setChatId(chat._id);
      setMessages(chat.messages || []);
      setSelectedDocIds(chat.documentIds?.map((d) => d._id || d) || []);
    } catch (error) {
      toast.error("Failed to load chat session.");
    }
  };

  const startNewChat = () => {
    setChatId(null);
    setMessages([]);
    inputRef.current?.focus();
  };

  const deleteSession = async (sessionId, e) => {
    e.stopPropagation();
    try {
      await chatAPI.deleteSession(sessionId);
      setChatSessions((prev) => prev.filter((s) => s._id !== sessionId));
      if (chatId === sessionId) startNewChat();
      toast.success("Chat deleted.");
    } catch {}
  };

  const handleSend = useCallback(async () => {
    const message = input.trim();
    if (!message || isLoading) return;

    if (documents.length === 0) {
      toast.error("Please upload and wait for documents to process first.", { duration: 5000 });
      return;
    }

    // Optimistically add user message
    const userMessage = { role: "user", content: message, _id: Date.now().toString() };
    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setIsLoading(true);

    try {
      const res = await chatAPI.sendMessage({
        message,
        documentIds: selectedDocIds,
        chatId,
      });

      const { chatId: newChatId, message: aiMessage } = res.data;

      // Set chat ID on first message
      if (!chatId) {
        setChatId(newChatId);
        // Reload sessions list
        loadChatSessions();
      }

      setMessages((prev) => [...prev, aiMessage]);
    } catch (error) {
      toast.error(error.message || "Failed to get response.");
      // Remove optimistic message on error
      setMessages((prev) => prev.filter((m) => m._id !== userMessage._id));
      setInput(message); // Restore input
    } finally {
      setIsLoading(false);
    }
  }, [input, isLoading, chatId, selectedDocIds, documents]);

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const toggleDocSelection = (docId) => {
    setSelectedDocIds((prev) =>
      prev.includes(docId) ? prev.filter((id) => id !== docId) : [...prev, docId]
    );
  };

  return (
    <div className="flex h-full overflow-hidden">
      {/* ── Sidebar: Chat History ────────────────────────────────────────── */}
      <div className={`w-64 flex-shrink-0 border-r border-surface-700/50 bg-surface-900/50 flex flex-col transition-all ${showSidebar ? "" : "hidden"}`}>
        <div className="p-4 border-b border-surface-700/50">
          <button onClick={startNewChat} className="btn-secondary w-full justify-center text-sm">
            <Plus size={14} /> New Chat
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-2 space-y-1">
          <p className="text-xs text-slate-600 uppercase tracking-wider px-2 py-1.5">
            Recent Conversations
          </p>
          {chatSessions.length === 0 ? (
            <p className="text-xs text-slate-600 px-2 py-4 text-center">No conversations yet</p>
          ) : (
            chatSessions.map((session) => (
              <div
                key={session._id}
                onClick={() => loadChatSession(session._id)}
                className={`group flex items-center gap-2 px-3 py-2.5 rounded-xl cursor-pointer transition-all ${
                  chatId === session._id
                    ? "bg-brand-600/20 text-brand-200"
                    : "hover:bg-surface-700/50 text-slate-400 hover:text-slate-200"
                }`}
              >
                <MessageSquare size={13} className="flex-shrink-0" />
                <span className="text-xs truncate flex-1">{session.title}</span>
                <button
                  onClick={(e) => deleteSession(session._id, e)}
                  className="opacity-0 group-hover:opacity-100 p-1 rounded hover:text-accent-rose transition-all"
                >
                  <Trash2 size={11} />
                </button>
              </div>
            ))
          )}
        </div>
      </div>

      {/* ── Main Chat Area ────────────────────────────────────────────────── */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Chat Header with document selector */}
        <div className="px-5 py-3 border-b border-surface-700/50 flex items-center gap-3">
          <div className="relative">
            <button
              onClick={() => setShowDocSelector(!showDocSelector)}
              className="flex items-center gap-2 px-3 py-1.5 bg-surface-800 border border-surface-700 rounded-lg text-xs text-slate-300 hover:border-brand-500/50 transition-all"
            >
              <FileText size={12} className="text-brand-400" />
              {selectedDocIds.length === 0
                ? "No documents selected"
                : `${selectedDocIds.length} document${selectedDocIds.length !== 1 ? "s" : ""} selected`}
              <ChevronDown size={12} />
            </button>

            {/* Document Dropdown */}
            {showDocSelector && (
              <div className="absolute top-full left-0 mt-1 w-72 bg-surface-800 border border-surface-700 rounded-xl shadow-xl z-10 py-1">
                {documents.length === 0 ? (
                  <p className="text-xs text-slate-500 px-3 py-3">No processed documents available</p>
                ) : (
                  documents.map((doc) => (
                    <label key={doc._id} className="flex items-center gap-2.5 px-3 py-2 hover:bg-surface-700/50 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={selectedDocIds.includes(doc._id)}
                        onChange={() => toggleDocSelection(doc._id)}
                        className="w-3.5 h-3.5 accent-brand-500 rounded"
                      />
                      <span className="text-xs text-slate-300 truncate">{doc.originalName}</span>
                    </label>
                  ))
                )}
              </div>
            )}
          </div>

          {documents.length > 0 && selectedDocIds.length === 0 && (
            <div className="flex items-center gap-1.5 text-xs text-accent-amber">
              <Info size={12} />
              Select documents to enable Q&A
            </div>
          )}
        </div>

        {/* Messages Area */}
        <div
          className="flex-1 overflow-y-auto p-5 space-y-4"
          onClick={() => setShowDocSelector(false)}
        >
          {messages.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center gap-4">
              <div className="w-16 h-16 bg-brand-600/15 rounded-2xl flex items-center justify-center">
                <Bot size={28} className="text-brand-400" />
              </div>
              <div>
                <h3 className="text-lg font-display font-semibold text-white mb-1">
                  Ask anything about your documents
                </h3>
                <p className="text-slate-500 text-sm max-w-sm">
                  Upload documents in the Documents tab, then ask questions here. I'll find the most relevant information for you.
                </p>
              </div>
              <div className="flex flex-wrap justify-center gap-2 max-w-md">
                {["What is this document about?", "Summarize the key points", "What are the main topics?"].map((q) => (
                  <button
                    key={q}
                    onClick={() => setInput(q)}
                    className="text-xs px-3 py-1.5 bg-surface-800 border border-surface-700 rounded-full text-slate-400 hover:text-slate-200 hover:border-brand-500/40 transition-all"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((msg, idx) => (
              <MessageBubble key={msg._id || idx} message={msg} />
            ))
          )}

          {isLoading && <TypingIndicator />}
          <div ref={messagesEndRef} />
        </div>

        {/* Input Area */}
        <div className="p-4 border-t border-surface-700/50">
          <div className="flex items-end gap-3 bg-surface-800 border border-surface-700 rounded-2xl px-4 py-3 focus-within:border-brand-500/50 transition-all">
            <textarea
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ask a question about your documents..."
              rows={1}
              className="flex-1 bg-transparent text-sm text-white placeholder-slate-500 outline-none resize-none leading-relaxed max-h-32 overflow-y-auto"
              style={{ minHeight: "24px" }}
            />
            <button
              onClick={handleSend}
              disabled={!input.trim() || isLoading}
              className="w-8 h-8 bg-brand-600 hover:bg-brand-700 disabled:opacity-40 disabled:cursor-not-allowed rounded-xl flex items-center justify-center flex-shrink-0 transition-all active:scale-95"
            >
              {isLoading ? (
                <Loader size={14} className="text-white animate-spin" />
              ) : (
                <Send size={14} className="text-white" />
              )}
            </button>
          </div>
          <p className="text-xs text-slate-600 mt-2 text-center">
            Press Enter to send · Shift+Enter for new line
          </p>
        </div>
      </div>
    </div>
  );
};

export default ChatInterface;
