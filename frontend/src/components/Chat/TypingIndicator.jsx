import React from "react";
import { Bot } from "lucide-react";

const TypingIndicator = () => (
  <div className="flex gap-3 animate-fade-in">
    <div className="w-8 h-8 rounded-xl flex-shrink-0 flex items-center justify-center bg-surface-700 border border-surface-600">
      <Bot size={14} className="text-brand-400" />
    </div>
    <div className="px-4 py-3 bg-surface-800 border border-surface-700 rounded-2xl rounded-tl-sm">
      <div className="flex items-center gap-1.5 h-5">
        <span className="typing-dot w-2 h-2 bg-brand-500 rounded-full" />
        <span className="typing-dot w-2 h-2 bg-brand-500 rounded-full" />
        <span className="typing-dot w-2 h-2 bg-brand-500 rounded-full" />
      </div>
    </div>
  </div>
);

export default TypingIndicator;
