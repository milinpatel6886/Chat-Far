import React, { useState, useEffect } from "react";
import api from "../../utils/api";
import Avatar from "../UI/Avatar";
import { getInitials, getAvatarGradient } from "../../utils/helpers";
import toast from "react-hot-toast";
import { useChat } from "../../context/ChatContext";
import { useSocket } from "../../context/SocketContext";
import { useAuth } from "../../context/AuthContext";

const ForwardModal = ({ message, onClose }) => {
  const [chats,  setChats]  = useState([]);
  const [groups, setGroups] = useState([]);
  const [selected, setSelected] = useState([]);
  const [sending,  setSending]  = useState(false);
  const { addMessage, updateChatLastMessage } = useChat();
  const { emit } = useSocket();
  const { user } = useAuth();

  useEffect(() => {
    api.get("/chats").then(r => setChats(r.data.chats)).catch(() => {});
    api.get("/groups").then(r => setGroups(r.data.groups)).catch(() => {});
  }, []);

  const toggle = (id) =>
    setSelected(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);

  const handleForward = async () => {
    if (!selected.length) return toast.error("Select at least one chat");
    setSending(true);
    try {
      for (const id of selected) {
        const chat  = chats.find(c => c._id === id);
        const group = groups.find(g => g._id === id);
        const payload = {};
        if (chat) {
          const other = chat.members?.find(m => m._id !== user._id);
          payload.chatId = chat._id;
          if (other) payload.receiverId = other._id;
        } else if (group) {
          payload.groupId = group._id;
        }
        const res = await api.post(`/messages/${message._id}/forward`, payload);
        const msg = res.data.message;
        addMessage(msg);
        updateChatLastMessage(id, msg);
        emit("broadcast_message", { receiverId: payload.receiverId, groupId: payload.groupId, message: msg });
      }
      toast.success(`Forwarded to ${selected.length} chat${selected.length > 1 ? "s" : ""}`);
      onClose();
    } catch { toast.error("Failed to forward"); }
    finally { setSending(false); }
  };

  const getOtherUser = (chat) => chat.members?.find(m => m._id !== user._id);

  const allItems = [
    ...chats.map(c => ({ id: c._id, label: getOtherUser(c)?.username || "Chat", avatarUser: getOtherUser(c), type: "chat" })),
    ...groups.map(g => ({ id: g._id, label: g.name, type: "group" })),
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center"
      style={{ background: "rgba(0,0,0,0.6)" }}>
      <div className="w-full sm:w-96 rounded-t-2xl sm:rounded-2xl overflow-hidden"
        style={{ background: "var(--bg2)", border: "1px solid var(--border2)", maxHeight: "70vh", display: "flex", flexDirection: "column" }}>
        <div className="flex items-center justify-between px-4 py-3 flex-shrink-0"
          style={{ borderBottom: "1px solid var(--border)" }}>
          <h3 className="font-semibold text-sm" style={{ color: "var(--text)" }}>Forward to</h3>
          <button onClick={onClose} className="icon-btn">
            <svg viewBox="0 0 24 24" style={{ width: 18, height: 18 }} fill="currentColor">
              <path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/>
            </svg>
          </button>
        </div>
        <div className="flex-1 overflow-y-auto">
          {allItems.map(item => (
            <div key={item.id}
              className="flex items-center gap-3 px-4 py-3 cursor-pointer hover:bg-white/5"
              onClick={() => toggle(item.id)}>
              {item.avatarUser
                ? <Avatar user={item.avatarUser} size={40} />
                : <div style={{ width: 40, height: 40, borderRadius: "50%", background: getAvatarGradient(item.id),
                    display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontSize: 14, fontWeight: 600, flexShrink: 0 }}>
                    {getInitials(item.label)}
                  </div>}
              <span className="flex-1 text-sm" style={{ color: "var(--text)" }}>{item.label}</span>
              <div className="w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0"
                style={{ borderColor: selected.includes(item.id) ? "var(--accent)" : "var(--border2)",
                  background: selected.includes(item.id) ? "var(--accent)" : "transparent" }}>
                {selected.includes(item.id) && (
                  <svg viewBox="0 0 24 24" style={{ width: 12, height: 12 }} fill="#000">
                    <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/>
                  </svg>
                )}
              </div>
            </div>
          ))}
        </div>
        <div className="px-4 py-3 flex-shrink-0" style={{ borderTop: "1px solid var(--border)" }}>
          <button onClick={handleForward} disabled={sending || !selected.length}
            className="w-full py-3 rounded-xl font-semibold text-sm"
            style={{ background: "var(--accent)", color: "#000", opacity: (!selected.length || sending) ? 0.5 : 1 }}>
            {sending ? "Forwarding…" : `Forward${selected.length > 0 ? ` (${selected.length})` : ""}`}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ForwardModal;
