import React from "react";
import { useAuth } from "../../context/AuthContext";
import { LogOut, Bot, User } from "lucide-react";

const Navbar = ({ activeTab, setActiveTab }) => {
  const { user, logout } = useAuth();

  const tabs = [
    { id: "chat", label: "Chat" },
    { id: "documents", label: "Documents" },
    { id: "agents", label: "AI Agents" },
  ];

  return (
    <header className="h-16 border-b border-surface-700/50 bg-surface-900/80 backdrop-blur-sm flex items-center px-6 gap-6 flex-shrink-0">
      {/* Brand */}
      <div className="flex items-center gap-2.5 mr-4">
        <div className="w-8 h-8 bg-brand-600 rounded-lg flex items-center justify-center">
          <Bot size={16} className="text-white" />
        </div>
        <span className="font-display font-700 text-white text-lg tracking-tight">
          SupportAI
        </span>
      </div>

      {/* Navigation Tabs */}
      <nav className="flex items-center gap-1">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-all duration-200 ${
              activeTab === tab.id
                ? "bg-brand-600/20 text-brand-300 border border-brand-500/30"
                : "text-slate-400 hover:text-slate-200 hover:bg-surface-700/50"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </nav>

      {/* Right side: User info + Logout */}
      <div className="ml-auto flex items-center gap-3">
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-surface-800 border border-surface-700">
          <div className="w-6 h-6 bg-brand-600/20 rounded-full flex items-center justify-center">
            <User size={12} className="text-brand-400" />
          </div>
          <span className="text-sm text-slate-300 font-medium">{user?.name}</span>
        </div>
        <button
          onClick={logout}
          className="p-2 rounded-lg text-slate-500 hover:text-accent-rose hover:bg-surface-800 transition-all duration-200"
          title="Sign out"
        >
          <LogOut size={16} />
        </button>
      </div>
    </header>
  );
};

export default Navbar;
