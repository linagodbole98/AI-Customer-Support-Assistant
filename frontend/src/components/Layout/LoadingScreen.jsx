import React from "react";

const LoadingScreen = () => (
  <div className="min-h-screen bg-surface-950 gradient-mesh flex items-center justify-center">
    <div className="flex flex-col items-center gap-4">
      <div className="relative">
        <div className="w-12 h-12 rounded-2xl bg-brand-600/20 border border-brand-500/30 flex items-center justify-center">
          <div className="w-5 h-5 border-2 border-brand-500 border-t-transparent rounded-full animate-spin" />
        </div>
      </div>
      <p className="text-slate-500 text-sm font-mono">Loading SupportAI...</p>
    </div>
  </div>
);

export default LoadingScreen;
