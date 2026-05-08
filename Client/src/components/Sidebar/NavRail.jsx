import React from "react";
import { useAuth } from "../../context/AuthContext";
import { useChat } from "../../context/ChatContext";
import { useCall } from "../../context/CallContext";
import Avatar from "../UI/Avatar";

const NAV_ITEMS = [
  {
    id: "chats", label: "Chats",
    icon: <svg viewBox="0 0 24 24" style={{ width: 20, height: 20 }} fill="currentColor">
      <path d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2z"/>
    </svg>,
  },
  {
    id: "groups", label: "Groups",
    icon: <svg viewBox="0 0 24 24" style={{ width: 20, height: 20 }} fill="currentColor">
      <path d="M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z"/>
    </svg>,
  },
  {
    id: "status", label: "Status",
    icon: <svg viewBox="0 0 24 24" style={{ width: 20, height: 20 }} fill="currentColor">
      <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 14.5v-9l6 4.5-6 4.5z"/>
    </svg>,
  },
  {
    id: "calls", label: "Calls",
    icon: <svg viewBox="0 0 24 24" style={{ width: 20, height: 20 }} fill="currentColor">
      <path d="M6.62 10.79c1.44 2.83 3.76 5.14 6.59 6.59l2.2-2.2c.27-.27.67-.36 1.02-.24 1.12.37 2.33.57 3.57.57.55 0 1 .45 1 1V20c0 .55-.45 1-1 1-9.39 0-17-7.61-17-17 0-.55.45-1 1-1h3.5c.55 0 1 .45 1 1 0 1.25.2 2.45.57 3.57.11.35.03.74-.25 1.02l-2.2 2.2z"/>
    </svg>,
  },
];

const NavRail = ({ activeTab, setActiveTab }) => {
  const { user } = useAuth();
  const { unreadCounts } = useChat();
  const { callLogs } = useCall();

  // Total unread across all chats
  const totalUnread = Object.values(unreadCounts).reduce((a, b) => a + b, 0);
  // Missed calls (incoming + declined/no-answer)
  const missedCalls = callLogs.filter(l => l.direction === "incoming" && l.status !== "completed").length;

  return (
    <div className="flex flex-col items-center py-3 gap-0.5"
      style={{ width: 64, flexShrink: 0, background: "var(--bg)", borderRight: "1px solid var(--border)", height: "100%" }}>
      {/* Avatar */}
      <div style={{ marginBottom: 12, marginTop: 4 }}>
        <Avatar user={user} size={34} />
      </div>
      {NAV_ITEMS.map(item => {
        const isActive = activeTab === item.id;
        const badge = item.id === "chats"
          ? (totalUnread > 0 ? Math.min(totalUnread, 99) : 0)
          : item.id === "calls"
          ? (missedCalls > 0 ? Math.min(missedCalls, 9) : 0)
          : 0;
        return (
          <button key={item.id} onClick={() => setActiveTab(item.id)}
            className="relative flex flex-col items-center gap-0.5 w-12 py-2 rounded-xl transition-all"
            style={{
              color: isActive ? "var(--accent)" : "var(--text3)",
              background: isActive ? "rgba(0,200,154,0.1)" : "transparent",
            }}
            title={item.label}>
            {item.icon}
            <span style={{ fontSize: 9, fontWeight: 500 }}>{item.label}</span>
            {badge > 0 && (
              <span className="absolute -top-0.5 -right-0.5 flex items-center justify-center rounded-full text-xs font-bold"
                style={{ background: "var(--red)", color: "#fff", width: 16, height: 16, fontSize: 9 }}>
                {badge}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
};

export default NavRail;
