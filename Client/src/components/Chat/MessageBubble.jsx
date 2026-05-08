import React, { useState, useRef, useEffect } from "react";
import { formatTime } from "../../utils/helpers";
import SeenTick from "../UI/SeenTick";
import Avatar from "../UI/Avatar";
import api from "../../utils/api";
import toast from "react-hot-toast";

const MessageBubble = ({
  message, isMine, onDelete, onReply, onForward,
  currentUserId, showSender, isGroup, onAvatarClick,
  onEditLocal,
  // Global menu state (only one menu open at a time)
  openMenuId, setOpenMenuId,
}) => {
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [editing, setEditing] = useState(false);
  const [editText, setEditText] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);
  const menuRef = useRef();
  const editRef = useRef();

  const isMenuOpen = openMenuId === message._id;
  const hasMedia = !!message.media?.url;
  const mediaUrl  = hasMedia ? message.media.url : null;
  const isDeleted = message.isDeletedForEveryone;
  const isSystem  = message.isSystem;
  const deletedForMe = message.deletedFor?.some(id => id === currentUserId || id?._id === currentUserId);

  if (deletedForMe) return null;

  useEffect(() => {
    const handler = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        if (isMenuOpen) setOpenMenuId(null);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [isMenuOpen, setOpenMenuId]);

  useEffect(() => {
    if (editing) editRef.current?.focus();
  }, [editing]);

  if (isSystem) {
    return (
      <div className="flex justify-center my-2">
        <span className="text-xs px-3 py-1 rounded-full"
          style={{ background: "rgba(0,0,0,0.25)", color: "var(--text3)" }}>
          {message.text}
        </span>
      </div>
    );
  }

  const toggleMenu = (e) => {
    e.stopPropagation();
    setOpenMenuId(isMenuOpen ? null : message._id);
  };

  const handleStartEdit = () => {
    setEditText(message.text);
    setEditing(true);
    setOpenMenuId(null);
  };

  const handleSaveEdit = async () => {
    const trimmed = editText.trim();
    if (!trimmed || trimmed === message.text) { setEditing(false); return; }
    setSavingEdit(true);
    try {
      await api.put(`/messages/${message._id}/edit`, { text: trimmed });
      onEditLocal?.(message._id, trimmed, new Date());
      toast.success("Message edited");
    } catch { toast.error("Failed to edit"); }
    finally { setSavingEdit(false); setEditing(false); }
  };

  const renderMedia = () => {
    if (!hasMedia) return null;
    const t = message.media.type;
    if (t === "image") return (
      <img src={mediaUrl} alt="media" className="rounded-xl w-full object-cover cursor-pointer"
        style={{ maxHeight: 260, display: "block" }}
        onClick={() => window.open(mediaUrl, "_blank")} />
    );
    if (t === "video") return (
      <video src={mediaUrl} controls className="rounded-xl w-full" style={{ maxHeight: 260 }} />
    );
    if (t === "voice" || t === "audio") return (
      <div className="flex items-center gap-2 px-3 py-2.5" style={{ minWidth: 200 }}>
        <div className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0"
          style={{ background: isMine ? "rgba(0,0,0,0.15)" : "rgba(0,200,154,0.15)" }}>
          <svg viewBox="0 0 24 24" className="w-4 h-4" fill={isMine ? "#000" : "var(--accent)"}>
            <path d={t === "voice"
              ? "M12 14c1.66 0 3-1.34 3-3V5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3zm5.3-3c0 3-2.54 5.1-5.3 5.1S6.7 14 6.7 11H5c0 3.41 2.72 6.23 6 6.72V21h2v-3.28c3.28-.48 6-3.3 6-6.72h-1.7z"
              : "M12 3v10.55c-.59-.34-1.27-.55-2-.55-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4V7h4V3h-6z"} />
          </svg>
        </div>
        <audio src={mediaUrl} controls className="flex-1" style={{ height: 32, maxWidth: 180 }} />
      </div>
    );
    if (t === "file") return (
      <a href={mediaUrl} download target="_blank" rel="noreferrer"
        className="flex items-center gap-3 px-4 py-3 rounded-xl"
        style={{ background: "rgba(0,0,0,0.15)" }}>
        <svg viewBox="0 0 24 24" className="w-5 h-5 flex-shrink-0" fill="currentColor">
          <path d="M14 2H6c-1.1 0-2 .9-2 2v16c0 1.1.89 2 2 2h12c1.1 0 2-.9 2-2V8l-6-6zm4 18H6V4h7v5h5v11z" />
        </svg>
        <span className="text-sm truncate">{message.media.name}</span>
      </a>
    );
    return null;
  };

  const seenTime = message.seenAt
    ? new Date(message.seenAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
    : null;

  return (
    <div className={`flex ${isMine ? "justify-end" : "justify-start"} msg-enter group px-1`}
      onClick={() => isMenuOpen && setOpenMenuId(null)}>

      {/* Avatar (group non-mine) */}
      {isGroup && !isMine && (
        <div className="flex-shrink-0 mr-2 self-end">
          {showSender
            ? <button onClick={onAvatarClick}><Avatar user={message.senderId} size={28} /></button>
            : <div style={{ width: 28 }} />}
        </div>
      )}

      <div className="relative" style={{ maxWidth: "min(300px, 70vw)" }}>

        {/* ─── 3-dot context menu trigger ─── */}
        {!isDeleted && !editing && (
          <button
            ref={menuRef}
            onClick={toggleMenu}
            className={`absolute ${isMine ? "-left-8" : "-right-8"} top-1 opacity-0 group-hover:opacity-100 transition-opacity icon-btn`}
            style={{ width: 28, height: 28, zIndex: 10 }}
          >
            <svg viewBox="0 0 24 24" className="w-4 h-4" fill="var(--text3)">
              <path d="M12 8c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zm0 2c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm0 6c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2z" />
            </svg>
          </button>
        )}

        {/* ─── Context menu (only this message) ─── */}
        {isMenuOpen && (
          <div
            className="absolute z-30 rounded-xl overflow-hidden shadow-2xl"
            style={{
              background: "var(--bg4)",
              border: "1px solid var(--border2)",
              minWidth: 160,
              [isMine ? "right" : "left"]: 0,
              bottom: "calc(100% + 4px)",
            }}
            onClick={e => e.stopPropagation()}
          >
            <MenuItem icon="↩" label="Reply" onClick={() => { onReply(message); setOpenMenuId(null); }} />
            <MenuItem icon="↪" label="Forward" onClick={() => { onForward(message); setOpenMenuId(null); }} />
            {isMine && !hasMedia && !isDeleted && (
              <MenuItem icon="✏️" label="Edit" onClick={handleStartEdit} />
            )}
            {!isDeleted && (
              <MenuItem
                icon={message.isPinned ? "📌" : "📍"}
                label={message.isPinned ? "Unpin" : "Pin"}
                onClick={() => { onPin?.(message._id, !message.isPinned); setOpenMenuId(null); }}
              />
            )}
            <MenuItem
              icon="🗑️" label="Delete"
              danger
              onClick={() => { setShowDeleteModal(true); setOpenMenuId(null); }}
            />
          </div>
        )}

        {/* ─── Delete modal ─── */}
        {showDeleteModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center"
            style={{ background: "rgba(0,0,0,0.6)" }}>
            <div className="rounded-2xl p-6 w-72"
              style={{ background: "var(--bg2)", border: "1px solid var(--border2)" }}>
              <h3 className="font-semibold text-base mb-2" style={{ color: "var(--text)" }}>Delete Message?</h3>
              <p className="text-sm mb-5" style={{ color: "var(--text3)" }}>Choose how to delete this message.</p>
              <div className="flex flex-col gap-2">
                <button onClick={() => { onDelete(message._id, "me"); setShowDeleteModal(false); }}
                  className="w-full py-2.5 rounded-xl text-sm font-medium"
                  style={{ background: "rgba(255,255,255,0.08)", color: "var(--text)" }}>
                  Delete for me
                </button>
                {isMine && (
                  <button onClick={() => { onDelete(message._id, "everyone"); setShowDeleteModal(false); }}
                    className="w-full py-2.5 rounded-xl text-sm font-semibold"
                    style={{ background: "var(--red)", color: "#fff" }}>
                    Delete for everyone
                  </button>
                )}
                <button onClick={() => setShowDeleteModal(false)}
                  className="w-full py-2 text-sm" style={{ color: "var(--text3)" }}>
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ─── Sender name (group) ─── */}
        {showSender && message.senderId?.username && (
          <p className="text-xs font-semibold mb-0.5 px-1" style={{ color: "var(--accent)" }}>
            {message.senderId.username}
          </p>
        )}

        {/* ─── Forwarded label ─── */}
        {message.isForwarded && !isDeleted && (
          <div className={`flex items-center gap-1 mb-0.5 ${isMine ? "justify-end" : "justify-start"}`}>
            <svg viewBox="0 0 24 24" className="w-3 h-3" fill="var(--text3)">
              <path d="M14 8.83L17.17 12 14 15.17V14c-5 0-8.5 1.6-11 5.1C4 14.1 7 9.1 14 9.1V8.83z" />
            </svg>
            <span className="text-xs italic" style={{ color: "var(--text3)" }}>Forwarded</span>
          </div>
        )}

        {/* ─── Reply preview ─── */}
        {message.replyTo && !isDeleted && (
          <div className="rounded-xl px-3 py-1.5 mb-1 border-l-2 text-xs overflow-hidden"
            style={{ background: "rgba(0,0,0,0.15)", borderColor: "var(--accent)" }}>
            <p className="font-semibold truncate" style={{ color: "var(--accent)" }}>
              {message.replyTo.senderId?.username || "Unknown"}
            </p>
            <p className="truncate" style={{ color: "var(--text3)" }}>
              {message.replyTo.media?.type ? `📎 ${message.replyTo.media.type}` : message.replyTo.text}
            </p>
          </div>
        )}

        {/* ─── Bubble ─── */}
        {editing ? (
          <div className={isMine ? "bubble-mine" : "bubble-theirs"} style={{ padding: "8px 12px" }}>
            <textarea
              ref={editRef}
              value={editText}
              onChange={e => setEditText(e.target.value)}
              onKeyDown={e => {
                if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleSaveEdit(); }
                if (e.key === "Escape") { setEditing(false); }
              }}
              className="bg-transparent outline-none resize-none text-sm w-full"
              style={{ color: isMine ? "#000" : "var(--text)", fontFamily: "var(--font)", minWidth: 100 }}
              rows={2}
            />
            <div className="flex gap-2 mt-1.5">
              <button onClick={() => setEditing(false)}
                className="text-xs px-2 py-1 rounded-lg"
                style={{ background: "rgba(0,0,0,0.15)", color: isMine ? "#000" : "var(--text3)" }}>
                Cancel
              </button>
              <button onClick={handleSaveEdit} disabled={savingEdit}
                className="text-xs px-2 py-1 rounded-lg font-semibold"
                style={{ background: isMine ? "rgba(0,0,0,0.2)" : "var(--accent)", color: isMine ? "#000" : "#000" }}>
                {savingEdit ? "…" : "Save"}
              </button>
            </div>
          </div>
        ) : (
          <div
            className={isMine ? "bubble-mine" : "bubble-theirs"}
            style={{ padding: hasMedia && !message.text ? "0" : hasMedia ? "0 0 6px 0" : "9px 13px", overflow: "hidden" }}
          >
            {isDeleted ? (
              <span className="italic text-sm px-3 py-2 block" style={{ opacity: 0.55 }}>
                🚫 This message was deleted
              </span>
            ) : (
              <>
                {renderMedia()}
                {message.text && (!hasMedia
                  ? <p className="text-sm leading-relaxed break-words">{message.text}</p>
                  : <p className="text-sm px-3 pb-2 pt-1 break-words">{message.text}</p>
                )}
              </>
            )}
          </div>
        )}

        {/* ─── Meta row (time + tick + edited + seen time) ─── */}
        <div className={`flex items-center gap-1.5 mt-0.5 ${isMine ? "justify-end" : "justify-start"}`}>
          {message.editedAt && !isDeleted && (
            <span className="text-xs italic" style={{ color: "var(--text3)", opacity: 0.7 }}>edited</span>
          )}
          <span className="text-xs" style={{ color: "var(--text3)" }}>
            {formatTime(message.createdAt)}
          </span>
          {isMine && <SeenTick status={message.status} seenTime={seenTime} />}
        </div>
      </div>
    </div>
  );
};

// Small helper for menu items
const MenuItem = ({ icon, label, onClick, danger }) => (
  <button
    onClick={onClick}
    className="w-full px-4 py-2.5 text-left text-sm flex items-center gap-2 transition-colors"
    style={{ color: danger ? "var(--red)" : "var(--text)" }}
    onMouseEnter={e => e.currentTarget.style.background = danger ? "rgba(255,92,92,0.08)" : "rgba(255,255,255,0.06)"}
    onMouseLeave={e => e.currentTarget.style.background = "transparent"}
  >
    <span className="text-base w-5 text-center">{icon}</span>
    {label}
  </button>
);

export default MessageBubble;
