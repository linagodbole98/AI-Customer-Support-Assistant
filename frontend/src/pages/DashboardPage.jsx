/**
 * DashboardPage
 * Main application shell with tabbed navigation:
 * Chat | Documents | AI Agents
 */

import React, { useState } from "react";
import Navbar from "../components/Layout/Navbar";
import ChatInterface from "../components/Chat/ChatInterface";
import FileUpload from "../components/Documents/FileUpload";
import AgentsPanel from "../components/Chat/AgentsPanel";

const DashboardPage = () => {
  const [activeTab, setActiveTab] = useState("chat");
  const [docRefreshKey, setDocRefreshKey] = useState(0);

  const handleUploadSuccess = () => {
    // Trigger chat interface to re-fetch document list
    setDocRefreshKey((k) => k + 1);
  };

  return (
    <div className="min-h-screen bg-surface-950 gradient-mesh flex flex-col">
      {/* Top Navigation */}
      <Navbar activeTab={activeTab} setActiveTab={setActiveTab} />

      {/* Main Content Area */}
      <main className="flex-1 overflow-hidden">
        {/* ── Chat Tab ─────────────────────────────────────────────────────── */}
        <div
          className={`h-full ${activeTab === "chat" ? "flex" : "hidden"}`}
          style={{ height: "calc(100vh - 64px)" }}
        >
          <ChatInterface key={docRefreshKey} />
        </div>

        {/* ── Documents Tab ─────────────────────────────────────────────────── */}
        <div
          className={`${activeTab === "documents" ? "block" : "hidden"}`}
          style={{ height: "calc(100vh - 64px)", overflowY: "auto" }}
        >
          <div className="max-w-3xl mx-auto p-6">
            <div className="mb-6">
              <h2 className="font-display text-2xl font-bold text-white mb-1">
                Document Library
              </h2>
              <p className="text-slate-500 text-sm">
                Upload PDFs or text files to enable AI-powered Q&A. Documents are
                processed and indexed automatically.
              </p>
            </div>
            <FileUpload onUploadSuccess={handleUploadSuccess} />
          </div>
        </div>

        {/* ── AI Agents Tab ─────────────────────────────────────────────────── */}
        <div
          className={`${activeTab === "agents" ? "block" : "hidden"}`}
          style={{ height: "calc(100vh - 64px)", overflowY: "auto" }}
        >
          <div className="p-6">
            <AgentsPanel />
          </div>
        </div>
      </main>
    </div>
  );
};

export default DashboardPage;
