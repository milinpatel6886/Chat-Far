import React, { useState, useEffect, useCallback } from "react";
import { useAuth } from "../../context/AuthContext";
import { useSocket } from "../../context/SocketContext";
import { useChat } from "../../context/ChatContext";
import Avatar from "../UI/Avatar";
import { ChatItemSkeleton } from "../UI/Skeleton";
import api from "../../utils/api";
import { formatChatTime, getInitials, getAvatarGradient } from "../../utils/helpers";
import toast from "react-hot-toast";
import StatusViewer from "../Status/StatusViewer";
import StatusUpload from "../Status/StatusUpload";
import ProfileModal from "../Profile/ProfileModal";
import SettingsPanel from "../Settings/SettingsPanel";
import CreateGroup from "../Group/CreateGroup";

const SERVER_URL_BASE = process.env.REACT_APP_SERVER_URL || "";

const Sidebar = ({ activeTab, setActiveTab, onMobileClose }) => {
  const { user, logout } = useAuth();
  const { onlineUsers, registerMessageHandler } = useSocket();
  const {
    chats, fetchChats, loadingChats,
    groups, fetchGroups, loadingGroups,
    openChat, activeChat,
    unreadCounts, incrementUnread,
    updateChatLastMessage,
  } = useChat();
  const [search, setSearch]               = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [searching, setSearching]         = useState(false);
  const [statuses, setStatuses]           = useState([]);
  const [viewingStatus, setViewingStatus] = useState(null);
  const [showStatusUpload, setShowStatusUpload] = useState(false);
  const [showProfile, setShowProfile]     = useState(false);
  const [showSettings, setShowSettings]   = useState(false);
  const [showCreateGroup, setShowCreateGroup] = useState(false);
  const [showLogoutModal, setShowLogoutModal] = useState(false);

  useEffect(() => {
    fetchChats();
    fetchGroups();
    fetchStatuses();
  }, []);

  // Register global message handler for unread badge increments
  useEffect(() => {
    return registerMessageHandler((msg) => {
      const activeChatId = activeChat?.data?._id;
      const msgChatId = msg.chatId || msg.groupId;
      if (msgChatId && msgChatId !== activeChatId) {
        incrementUnread(msgChatId);
      }
      // Update last message preview
      if (msgChatId) updateChatLastMessage(msgChatId, msg);
    });
  }, [registerMessageHandler, activeChat, incrementUnread, updateChatLastMessage]);

  const fetchStatuses = async () => {
    try {
      const res = await api.get("/status");
      setStatuses(res.data.statuses);
    } catch {}
  };

  const handleSearch = useCallback(async (q) => {
    setSearch(q);
    if (!q.trim()) { setSearchResults([]); setSearching(false); return; }
    setSearching(true);
    try {
      const res = await api.get(`/users/search?q=${q}`);
      setSearchResults(res.data.users);
    } catch {}
  }, []);

  const openUserChat = async (targetUser) => {
    try {
      const res = await api.post("/chats", { userId: targetUser._id });
      await openChat(res.data.chat, "chat");
      setSearch(""); setSearchResults([]);
      fetchChats();
      onMobileClose?.();
    } catch { toast.error("Failed to open chat"); }
  };

  const handleOpenChat = (chat, type) => {
    openChat(chat, type);
    onMobileClose?.();
  };

  const getLastMsg = (chat) => {
    if (!chat.lastMessage) return "";
    const msg = chat.lastMessage;
    if (msg.isDeletedForEveryone) return "🚫 Message deleted";
    if (msg.isForwarded) return "↪ Forwarded";
    if (msg.media?.type === "voice") return "🎙 Voice message";
    if (msg.media?.type === "image") return "📷 Photo";
    if (msg.media?.type === "video") return "🎬 Video";
    if (msg.media?.type === "file")  return `📎 ${msg.media.name || "File"}`;
    if (msg.media?.type === "audio") return "🎵 Audio";
    return msg.text?.slice(0, 42) || "";
  };

  const getOtherUser = (chat) => chat.members?.find(m => m._id !== user._id);
  const myStatusGroup = statuses.find(s => s.user._id === user._id || s.user._id?.toString() === user._id?.toString());

  const renderSkeleton = (count = 5) =>
    Array.from({ length: count }).map((_, i) => <ChatItemSkeleton key={i} />);

  const renderChats = () => {
    if (searching && searchResults.length > 0) {
      return searchResults.map(u => (
        <div key={u._id} className="chat-item flex items-center gap-3 p-2.5" onClick={() => openUserChat(u)}>
          <Avatar user={u} size={44} showStatus isOnline={onlineUsers.includes(u._id)} />
          <div className="min-w-0">
            <p className="font-medium text-sm truncate" style={{ color: "var(--text)" }}>{u.username}</p>
            <p className="text-xs truncate" style={{ color: "var(--text3)" }}>{u.bio || "ChatFar user"}</p>
          </div>
        </div>
      ));
    }
    if (searching && search && searchResults.length === 0)
      return <p className="text-center py-8 text-sm" style={{ color: "var(--text3)" }}>No users found</p>;
    if (loadingChats) return renderSkeleton(5);
    if (!chats.length)
      return <p className="text-center py-8 text-sm" style={{ color: "var(--text3)" }}>No chats yet. Search above.</p>;

    return chats.map(chat => {
      const other = getOtherUser(chat);
      const isActive = activeChat?.data?._id === chat._id;
      const unread = unreadCounts[chat._id] || 0;
      const lastMsg = getLastMsg(chat);
      const isBold = unread > 0 && !isActive;
      return (
        <div key={chat._id}
          className={`chat-item flex items-center gap-3 p-2.5 ${isActive ? "active" : ""}`}
          onClick={() => handleOpenChat(chat, "chat")}
          style={isActive ? { borderLeft: "3px solid var(--accent)", paddingLeft: 9 } : {}}>
          <Avatar user={other} size={44} showStatus isOnline={onlineUsers.includes(other?._id)} />
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm truncate" style={{ color: "var(--text)", fontWeight: isBold ? 700 : 500 }}>
                {other?.username}
              </p>
              <span className="text-xs flex-shrink-0" style={{ color: isBold ? "var(--accent)" : "var(--text3)" }}>
                {formatChatTime(chat.updatedAt)}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2 mt-0.5">
              <p className="text-xs truncate" style={{ color: isBold ? "var(--text2)" : "var(--text3)", fontWeight: isBold ? 600 : 400 }}>
                {lastMsg || "Tap to start chatting"}
              </p>
              {unread > 0 && !isActive && (
                <span className="flex-shrink-0 h-5 rounded-full flex items-center justify-center text-xs font-bold px-1.5"
                  style={{ background: "var(--accent)", color: "#000", minWidth: 20 }}>
                  {unread > 99 ? "99+" : unread}
                </span>
              )}
            </div>
          </div>
        </div>
      );
    });
  };

  const renderGroups = () => {
    if (loadingGroups) return renderSkeleton(3);
    if (!groups.length)
      return <p className="text-center py-8 text-sm" style={{ color: "var(--text3)" }}>No groups yet.</p>;
    return groups.map(group => {
      const isActive = activeChat?.data?._id === group._id;
      const unread = unreadCounts[group._id] || 0;
      const isBold = unread > 0 && !isActive;
      const groupImg = group.groupImage || null;
      return (
        <div key={group._id}
          className={`chat-item flex items-center gap-3 p-2.5 ${isActive ? "active" : ""}`}
          onClick={() => handleOpenChat(group, "group")}
          style={isActive ? { borderLeft: "3px solid var(--accent)", paddingLeft: 9 } : {}}>
          {groupImg
            ? <img src={groupImg} alt={group.name} style={{ width: 44, height: 44, borderRadius: "50%", objectFit: "cover", flexShrink: 0 }} />
            : <div style={{ width: 44, height: 44, borderRadius: "50%", background: getAvatarGradient(group._id), display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, color: "#fff", fontWeight: 600, fontSize: 14 }}>
                {getInitials(group.name)}
              </div>}
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm truncate" style={{ color: "var(--text)", fontWeight: isBold ? 700 : 500 }}>{group.name}</p>
              <span className="text-xs flex-shrink-0" style={{ color: isBold ? "var(--accent)" : "var(--text3)" }}>{formatChatTime(group.updatedAt)}</span>
            </div>
            <div className="flex items-center justify-between gap-2 mt-0.5">
              <p className="text-xs" style={{ color: "var(--text3)" }}>{group.members?.length} members</p>
              {unread > 0 && !isActive && (
                <span className="flex-shrink-0 h-5 rounded-full flex items-center justify-center text-xs font-bold px-1.5"
                  style={{ background: "var(--accent)", color: "#000", minWidth: 20 }}>
                  {unread > 99 ? "99+" : unread}
                </span>
              )}
            </div>
          </div>
        </div>
      );
    });
  };

  const renderStatus = () => (
    <div>
      <div className="px-1 py-2">
        <p className="text-xs font-semibold mb-2 px-2" style={{ color: "var(--text3)" }}>MY STATUS</p>
        <div className="chat-item flex items-center gap-3 p-2.5"
          onClick={() => myStatusGroup ? setViewingStatus(myStatusGroup) : setShowStatusUpload(true)}>
          <div className="relative flex-shrink-0">
            <div className="rounded-full p-0.5" style={{
              background: myStatusGroup ? "linear-gradient(135deg,var(--accent),#0078c8)" : "var(--bg4)",
              border: !myStatusGroup ? "2px dashed var(--border2)" : "none",
              width: 46, height: 46,
            }}>
              <Avatar user={user} size={40} />
            </div>
            {!myStatusGroup && (
              <div style={{ position: "absolute", bottom: -1, right: -1, width: 16, height: 16, borderRadius: "50%", background: "var(--accent)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <svg viewBox="0 0 24 24" style={{ width: 10, height: 10 }} fill="#000"><path d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z" /></svg>
              </div>
            )}
          </div>
          <div className="min-w-0">
            <p className="font-medium text-sm" style={{ color: "var(--text)" }}>My Status</p>
            <p className="text-xs" style={{ color: "var(--text3)" }}>
              {myStatusGroup ? `${myStatusGroup.statuses.length} update${myStatusGroup.statuses.length > 1 ? "s" : ""}` : "Tap to add status"}
            </p>
          </div>
        </div>
      </div>
      {statuses.filter(s => s.user._id !== user._id && s.user._id?.toString() !== user._id?.toString()).length > 0 && (
        <div className="px-1 py-2">
          <p className="text-xs font-semibold mb-2 px-2" style={{ color: "var(--text3)" }}>RECENT UPDATES</p>
          {statuses.filter(s => s.user._id !== user._id && s.user._id?.toString() !== user._id?.toString()).map(sg => (
            <div key={sg.user._id} className="chat-item flex items-center gap-3 p-2.5" onClick={() => setViewingStatus(sg)}>
              <div className="rounded-full p-0.5 flex-shrink-0" style={{ background: "linear-gradient(135deg,var(--accent),#0078c8)", width: 46, height: 46 }}>
                <Avatar user={sg.user} size={40} />
              </div>
              <div className="min-w-0">
                <p className="font-medium text-sm" style={{ color: "var(--text)" }}>{sg.user.username}</p>
                <p className="text-xs" style={{ color: "var(--text3)" }}>{sg.statuses.length} update{sg.statuses.length > 1 ? "s" : ""}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );

  return (
    <div className="flex flex-col h-full w-full" style={{ background: "var(--bg2)", borderRight: "1px solid var(--border)" }}>
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 flex-shrink-0" style={{ borderBottom: "1px solid var(--border)" }}>
        <div className="flex items-center gap-2">
          <div style={{ width: 28, height: 28, borderRadius: 8, background: "var(--accent)", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <svg viewBox="0 0 24 24" style={{ width: 16, height: 16 }} fill="#000">
              <path d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2z" />
            </svg>
          </div>
          <span className="font-bold text-sm" style={{ color: "var(--text)" }}>ChatFar</span>
        </div>
        <div className="flex gap-1">
          {activeTab === "groups" && (
            <button className="icon-btn" onClick={() => setShowCreateGroup(true)} title="New group">
              <svg viewBox="0 0 24 24" style={{ width: 16, height: 16 }} fill="currentColor">
                <path d="M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z" />
              </svg>
            </button>
          )}
          {activeTab === "status" && (
            <button className="icon-btn" onClick={() => setShowStatusUpload(true)}>
              <svg viewBox="0 0 24 24" style={{ width: 16, height: 16 }} fill="currentColor"><path d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z" /></svg>
            </button>
          )}
        </div>
      </div>

      {/* Search */}
      <div className="px-3 py-2 flex-shrink-0">
        <div style={{ position: "relative" }}>
          <svg viewBox="0 0 24 24" style={{ width: 14, height: 14, position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)" }} fill="var(--text3)">
            <path d="M15.5 14h-.79l-.28-.27C15.41 12.59 16 11.11 16 9.5 16 5.91 13.09 3 9.5 3S3 5.91 3 9.5 5.91 16 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z" />
          </svg>
          <input value={search} onChange={e => handleSearch(e.target.value)}
            type="text" placeholder="Search…"
            className="glass-input w-full rounded-xl text-sm"
            style={{ paddingLeft: 32, paddingRight: 12, paddingTop: 8, paddingBottom: 8 }} />
        </div>
      </div>

      {/* Tabs */}
      <div className="flex px-3 pb-2 gap-1 flex-shrink-0">
        {["chats", "groups", "status"].map(tab => (
          <button key={tab} onClick={() => setActiveTab(tab)}
            className="flex-1 py-1.5 rounded-lg text-xs font-medium capitalize transition-all"
            style={{
              background: activeTab === tab ? "rgba(0,200,154,0.12)" : "transparent",
              color: activeTab === tab ? "var(--accent)" : "var(--text3)",
            }}>
            {tab}
          </button>
        ))}
      </div>

      {/* List */}
      <div className="flex-1 overflow-y-auto px-2 pb-2">
        {activeTab === "chats"  && renderChats()}
        {activeTab === "groups" && renderGroups()}
        {activeTab === "status" && renderStatus()}
      </div>

      {/* Bottom bar: avatar + settings + logout */}
      <div className="flex items-center gap-2 px-3 py-3 flex-shrink-0" style={{ borderTop: "1px solid var(--border)" }}>
        <button onClick={() => setShowProfile(true)}
          className="flex items-center gap-2 flex-1 min-w-0 hover:opacity-80 transition-opacity">
          <Avatar user={user} size={32} />
          <div className="min-w-0">
            <p className="text-sm font-medium truncate" style={{ color: "var(--text)" }}>{user.username}</p>
            <p className="text-xs" style={{ color: "var(--accent)" }}>● Online</p>
          </div>
        </button>
        <button className="icon-btn flex-shrink-0" onClick={() => setShowSettings(true)} title="Settings">
          <svg viewBox="0 0 24 24" style={{ width: 16, height: 16 }} fill="currentColor">
            <path d="M19.14 12.94c.04-.3.06-.61.06-.94 0-.32-.02-.64-.07-.94l2.03-1.58c.18-.14.23-.41.12-.61l-1.92-3.32c-.12-.22-.37-.29-.59-.22l-2.39.96c-.5-.38-1.03-.7-1.62-.94l-.36-2.54c-.04-.24-.24-.41-.48-.41h-3.84c-.24 0-.43.17-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96c-.22-.08-.47 0-.59.22L2.74 8.87c-.12.21-.08.47.12.61l2.03 1.58c-.05.3-.09.63-.09.94s.02.64.07.94l-2.03 1.58c-.18.14-.23.41-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32c.12-.22.07-.47-.12-.61l-2.01-1.58zM12 15.6c-1.98 0-3.6-1.62-3.6-3.6s1.62-3.6 3.6-3.6 3.6 1.62 3.6 3.6-1.62 3.6-3.6 3.6z" />
          </svg>
        </button>
        <button className="icon-btn flex-shrink-0" onClick={() => setShowLogoutModal(true)} title="Logout"
          style={{ color: "var(--red)" }}>
          <svg viewBox="0 0 24 24" style={{ width: 16, height: 16 }} fill="currentColor">
            <path d="M17 7l-1.41 1.41L18.17 11H8v2h10.17l-2.58 2.58L17 17l5-5zM4 5h8V3H4c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h8v-2H4V5z" />
          </svg>
        </button>
      </div>

      {/* Logout modal */}
      {showLogoutModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center" style={{ background: "rgba(0,0,0,0.6)" }}>
          <div className="rounded-2xl p-6 w-72" style={{ background: "var(--bg2)", border: "1px solid var(--border2)" }}>
            <h3 className="font-semibold text-base mb-2" style={{ color: "var(--text)" }}>Logout?</h3>
            <p className="text-sm mb-5" style={{ color: "var(--text3)" }}>Are you sure you want to logout?</p>
            <div className="flex gap-3">
              <button onClick={() => setShowLogoutModal(false)}
                className="flex-1 py-2.5 rounded-xl text-sm font-medium" style={{ background: "var(--bg4)", color: "var(--text)" }}>Cancel</button>
              <button onClick={logout}
                className="flex-1 py-2.5 rounded-xl text-sm font-semibold" style={{ background: "var(--red)", color: "#fff" }}>Logout</button>
            </div>
          </div>
        </div>
      )}

      {viewingStatus && (
        <StatusViewer statusGroup={viewingStatus}
          isOwn={viewingStatus.user._id === user._id || viewingStatus.user._id?.toString() === user._id?.toString()}
          onClose={() => { setViewingStatus(null); fetchStatuses(); }} />
      )}
      {showStatusUpload && <StatusUpload onClose={() => setShowStatusUpload(false)} onUploaded={fetchStatuses} />}
      {showProfile && <ProfileModal onClose={() => setShowProfile(false)} />}
      {showSettings && <SettingsPanel onClose={() => setShowSettings(false)} />}
      {showCreateGroup && <CreateGroup onClose={() => { setShowCreateGroup(false); fetchGroups(); }} />}
    </div>
  );
};

export default Sidebar;
