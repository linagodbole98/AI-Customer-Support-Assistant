/**
 * MessageBubble Component
 * Renders individual chat messages with role differentiation and source attribution
 */

import React, { useState } from "react";
import { Bot, User, ChevronDown, ChevronUp, FileText } from "lucide-react";

const MessageBubble = ({ message }) => {
  const [showSources, setShowSources] = useState(false);
  const isUser = message.role === "user";
  const hasSources = message.sources && message.sources.length > 0;

  // Format message content: convert markdown-like syntax to readable format
  const formatContent = (content) => {
    return content
      .replace(/\*\*(.*?)\*\*/g, "$1") // Remove bold markers for plain text
      .trim();
  };

  return (
    <div className={`flex gap-3 animate-slide-up ${isUser ? "flex-row-reverse" : ""}`}>
      {/* Avatar */}
      <div
        className={`w-8 h-8 rounded-xl flex-shrink-0 flex items-center justify-center ${
          isUser ? "bg-brand-600" : "bg-surface-700 border border-surface-600"
        }`}
      >
        {isUser ? (
          <User size={14} className="text-white" />
        ) : (
          <Bot size={14} className="text-brand-400" />
        )}
      </div>

      {/* Message Content */}
      <div className={`flex flex-col gap-1.5 max-w-[75%] ${isUser ? "items-end" : "items-start"}`}>
        <div
          className={`px-4 py-3 rounded-2xl text-sm leading-relaxed message-content ${
            isUser
              ? "bg-brand-600 text-white rounded-tr-sm"
              : "bg-surface-800 border border-surface-700 text-slate-200 rounded-tl-sm"
          }`}
        >
          {/* Split message into paragraphs for better readability */}
          {formatContent(message.content)
            .split("\n")
            .map((line, i) =>
              line ? <p key={i}>{line}</p> : <br key={i} />
            )}
        </div>

        {/* Source Attribution (only for assistant messages) */}
        {!isUser && hasSources && (
          <div className="w-full">
            <button
              onClick={() => setShowSources(!showSources)}
              className="flex items-center gap-1.5 text-xs text-slate-500 hover:text-brand-400 transition-colors"
            >
              <FileText size={11} />
              {message.sources.length} source{message.sources.length !== 1 ? "s" : ""} referenced
              {showSources ? <ChevronUp size={11} /> : <ChevronDown size={11} />}
            </button>

            {showSources && (
              <div className="mt-2 space-y-1.5 animate-fade-in">
                {message.sources.map((source, idx) => (
                  <div
                    key={idx}
                    className="text-xs bg-surface-700/50 border border-surface-600/50 rounded-xl p-2.5"
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-brand-400 font-medium truncate max-w-[70%]">
                        📄 {source.documentName}
                      </span>
                      <span className="text-slate-600 font-mono">
                        {(source.score * 100).toFixed(0)}% match
                      </span>
                    </div>
                    <p className="text-slate-500 leading-relaxed line-clamp-2">
                      "{source.chunkText}"
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Timestamp */}
        <span className="text-xs text-slate-600">
          {message.createdAt
            ? new Date(message.createdAt).toLocaleTimeString([], {
                hour: "2-digit",
                minute: "2-digit",
              })
            : "Just now"}
        </span>
      </div>
    </div>
  );
};

export default MessageBubble;
