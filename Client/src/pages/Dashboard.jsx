import React, { useState, useEffect } from "react";
import { useSocket } from "../context/SocketContext";
import { useCall } from "../context/CallContext";
import { useChat } from "../context/ChatContext";
import Sidebar from "../components/Sidebar/Sidebar";
import NavRail from "../components/Sidebar/NavRail";
import ChatWindow from "../components/Chat/ChatWindow";
import CallScreen from "../components/Call/CallScreen";
import CallLogs from "../components/Calls/CallLogs";

const Dashboard = () => {
  const [activeTab, setActiveTab] = useState("chats");
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(true);
  const { on, off, registerNewStatusHandler, registerStatusDeletedHandler, registerUserOnlineHandler, registerUserOfflineHandler } = useSocket();
  const { setIncoming, addIncomingCallLog } = useCall();
  const { activeChat, isOnlineStatus } = useChat();

  // Listen for incoming calls globally
  useEffect(() => {
    const handleIncoming = (data) => setIncoming(data);
    on("incoming_call", handleIncoming);
    return () => off("incoming_call", handleIncoming);
  }, [on, off, setIncoming]);

  // Navigator-based offline banner
  // (isOnlineStatus from ChatContext reads navigator.onLine live)

  // Mobile: open chat hides sidebar
  useEffect(() => {
    if (activeChat) setMobileSidebarOpen(false);
  }, [activeChat?._id]);

  return (
    <div className="app-shell">
      {/* Nav Rail */}
      <div className="navrail-wrap">
        <NavRail activeTab={activeTab} setActiveTab={setActiveTab} />
      </div>

      {/* Sidebar */}
      <div className={`sidebar-wrap ${mobileSidebarOpen ? "sidebar-mobile-open" : "sidebar-mobile-closed"}`}>
        {activeTab === "calls" ? (
          <div className="flex flex-col h-full w-full" style={{ background: "var(--bg2)", borderRight: "1px solid var(--border)" }}>
            <div className="flex items-center gap-3 px-4 py-4 flex-shrink-0" style={{ borderBottom: "1px solid var(--border)" }}>
              <div style={{ width: 28, height: 28, borderRadius: 8, background: "var(--accent)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <svg viewBox="0 0 24 24" style={{ width: 16, height: 16 }} fill="#000">
                  <path d="M6.62 10.79c1.44 2.83 3.76 5.14 6.59 6.59l2.2-2.2c.27-.27.67-.36 1.02-.24 1.12.37 2.33.57 3.57.57.55 0 1 .45 1 1V20c0 .55-.45 1-1 1-9.39 0-17-7.61-17-17 0-.55.45-1 1-1h3.5c.55 0 1 .45 1 1 0 1.25.2 2.45.57 3.57.11.35.03.74-.25 1.02l-2.2 2.2z"/>
                </svg>
              </div>
              <span className="font-bold text-sm" style={{ color: "var(--text)" }}>Recent Calls</span>
            </div>
            <CallLogs />
          </div>
        ) : (
          <Sidebar
            activeTab={activeTab}
            setActiveTab={(tab) => { setActiveTab(tab); setMobileSidebarOpen(true); }}
            onMobileClose={() => setMobileSidebarOpen(false)}
          />
        )}
      </div>

      {/* Chat Window */}
      <div className={`chatwindow-wrap ${mobileSidebarOpen ? "chatwindow-mobile-hidden" : ""}`}>
        {/* Offline banner */}
        {!isOnlineStatus && (
          <div className="flex items-center justify-center gap-2 px-4 py-2 flex-shrink-0"
            style={{ background: "var(--amber)", color: "#000", fontSize: 12, fontWeight: 600 }}>
            <svg viewBox="0 0 24 24" style={{ width: 14, height: 14 }} fill="currentColor">
              <path d="M1 1l22 22-1.41 1.41-2.43-2.43A10.97 10.97 0 0 1 12 23C6.48 23 2 18.52 2 13c0-2.3.75-4.43 1.99-6.17L1 3.59 1 1zm10 14.5V17h2v-1.5h-2zm2-2.08V14h-2v-1.08c-1.78-.38-3.13-1.93-3.13-3.78C7.87 7.41 9.79 6 12 6c1.43 0 2.68.63 3.5 1.63L14.1 9.03A2.5 2.5 0 0 0 12 8a2.5 2.5 0 0 0-2.5 2.5c0 1.16.78 2.13 1.87 2.41L12 12.92z"/>
            </svg>
            You are offline. Messages will send when reconnected.
          </div>
        )}
        {/* Back button — mobile only */}
        {/* {activeChat && (
          // <button onClick={() => setMobileSidebarOpen(true)}
          //   className="back-btn icon-btn" style={{ background: "var(--bg4)" }}>
          //   <svg viewBox="0 0 24 24" style={{ width: 20, height: 20 }} fill="currentColor">
          //     <path d="M19 11H7.83l4.88-4.88c.39-.39.39-1.03 0-1.42-.39-.39-1.02-.39-1.41 0l-6.59 6.59c-.39.39-.39 1.02 0 1.41l6.59 6.59c.39.39 1.02.39 1.41 0 .39-.39.39-1.02 0-1.41L7.83 13H19c.55 0 1-.45 1-1s-.45-1-1-1z"/>
          //   </svg>
          // </button>
        )} */}
        <ChatWindow />
      </div>

      {/* Mobile bottom nav */}
      <div className="mobile-tabar">
        {["chats","groups","status","calls"].map(tab => (
          <button key={tab} className="mobile-tab-btn"
            style={{ color: activeTab === tab ? "var(--accent)" : "var(--text3)" }}
            onClick={() => { setActiveTab(tab); setMobileSidebarOpen(true); }}>
            {tab === "chats"  && <svg viewBox="0 0 24 24" style={{ width: 20, height: 20 }} fill="currentColor"><path d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2z"/></svg>}
            {tab === "groups" && <svg viewBox="0 0 24 24" style={{ width: 20, height: 20 }} fill="currentColor"><path d="M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z"/></svg>}
            {tab === "status" && <svg viewBox="0 0 24 24" style={{ width: 20, height: 20 }} fill="currentColor"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 14.5v-9l6 4.5-6 4.5z"/></svg>}
            {tab === "calls"  && <svg viewBox="0 0 24 24" style={{ width: 20, height: 20 }} fill="currentColor"><path d="M6.62 10.79c1.44 2.83 3.76 5.14 6.59 6.59l2.2-2.2c.27-.27.67-.36 1.02-.24 1.12.37 2.33.57 3.57.57.55 0 1 .45 1 1V20c0 .55-.45 1-1 1-9.39 0-17-7.61-17-17 0-.55.45-1 1-1h3.5c.55 0 1 .45 1 1 0 1.25.2 2.45.57 3.57.11.35.03.74-.25 1.02l-2.2 2.2z"/></svg>}
            <span>{tab}</span>
          </button>
        ))}
      </div>

      <CallScreen />
    </div>
  );
};

export default Dashboard;
