import React, { useState, useEffect } from "react";
import api from "../../utils/api";

import Avatar from "../UI/Avatar";

const UserProfileModal = ({ user: targetUser, chatId, onClose, onStartCall }) => {
  const [tab, setTab] = useState("media");
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!chatId) { setLoading(false); return; }
    api.get(`/chats/${chatId}/messages`)
      .then(r => { setMessages(r.data.messages); setLoading(false); })
      .catch(() => setLoading(false));
  }, [chatId]);

  const media = messages.filter(m => m.media?.type === "image" || m.media?.type === "video");
  const links = messages.filter(m => {
    const urlRegex = /(https?:\/\/[^\s]+)/g;
    return m.text && urlRegex.test(m.text);
  });
  const docs = messages.filter(m => m.media?.type === "file" || m.media?.type === "audio");

  const avatarUrl = targetUser?.avatar || null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-end" style={{ background: "rgba(0,0,0,0.5)" }} onClick={onClose}>
      <div className="h-full w-80 sm:w-96 flex flex-col overflow-hidden"
        style={{ background: "var(--bg2)", borderLeft: "1px solid var(--border)" }}
        onClick={e => e.stopPropagation()}>

        {/* Header */}
        <div className="flex items-center gap-3 p-4 flex-shrink-0" style={{ borderBottom: "1px solid var(--border)" }}>
          <button onClick={onClose} className="icon-btn">
            <svg viewBox="0 0 24 24" className="w-5 h-5" fill="currentColor"><path d="M19 11H7.83l4.88-4.88c.39-.39.39-1.03 0-1.42-.39-.39-1.02-.39-1.41 0l-6.59 6.59c-.39.39-.39 1.02 0 1.41l6.59 6.59c.39.39 1.02.39 1.41 0 .39-.39.39-1.02 0-1.41L7.83 13H19c.55 0 1-.45 1-1s-.45-1-1-1z" /></svg>
          </button>
          <span className="font-semibold" style={{ color: "var(--text)" }}>Contact Info</span>
        </div>

        <div className="flex-1 overflow-y-auto">
          {/* Profile section */}
          <div className="flex flex-col items-center py-8 px-4" style={{ borderBottom: "1px solid var(--border)" }}>
            {avatarUrl ? (
              <img src={avatarUrl} alt="" className="w-24 h-24 rounded-full object-cover mb-3 cursor-pointer"
                onClick={() => window.open(avatarUrl, "_blank")} />
            ) : (
              <div className="mb-3"><Avatar user={targetUser} size={96} /></div>
            )}
            <h2 className="text-xl font-bold mb-1" style={{ color: "var(--text)" }}>{targetUser?.username}</h2>
            {targetUser?.bio && (
              <p className="text-sm text-center px-4" style={{ color: "var(--text3)" }}>{targetUser.bio}</p>
            )}
            <div className="flex items-center gap-1.5 mt-2">
              <div className="w-2 h-2 rounded-full" style={{ background: targetUser?.isOnline ? "var(--accent)" : "var(--text3)" }} />
              <span className="text-xs" style={{ color: targetUser?.isOnline ? "var(--accent)" : "var(--text3)" }}>
                {targetUser?.isOnline ? "Online" : "Offline"}
              </span>
            </div>
          </div>

          {/* Call buttons */}
          {onStartCall && (
            <div className="flex gap-3 px-4 py-4" style={{ borderBottom: "1px solid var(--border)" }}>
              <button onClick={() => { onStartCall("audio"); onClose(); }}
                className="flex-1 flex flex-col items-center gap-1 py-3 rounded-xl transition-colors hover:opacity-80"
                style={{ background: "rgba(0,200,154,0.1)", color: "var(--accent)" }}>
                <svg viewBox="0 0 24 24" className="w-6 h-6" fill="currentColor">
                  <path d="M6.62 10.79c1.44 2.83 3.76 5.14 6.59 6.59l2.2-2.2c.27-.27.67-.36 1.02-.24 1.12.37 2.33.57 3.57.57.55 0 1 .45 1 1V20c0 .55-.45 1-1 1-9.39 0-17-7.61-17-17 0-.55.45-1 1-1h3.5c.55 0 1 .45 1 1 0 1.25.2 2.45.57 3.57.11.35.03.74-.25 1.02l-2.2 2.2z" />
                </svg>
                <span className="text-xs font-medium">Voice</span>
              </button>
              <button onClick={() => { onStartCall("video"); onClose(); }}
                className="flex-1 flex flex-col items-center gap-1 py-3 rounded-xl transition-colors hover:opacity-80"
                style={{ background: "rgba(0,200,154,0.1)", color: "var(--accent)" }}>
                <svg viewBox="0 0 24 24" className="w-6 h-6" fill="currentColor">
                  <path d="M17 10.5V7c0-.55-.45-1-1-1H4c-.55 0-1 .45-1 1v10c0 .55.45 1 1 1h12c.55 0 1-.45 1-1v-3.5l4 4v-11l-4 4z" />
                </svg>
                <span className="text-xs font-medium">Video</span>
              </button>
            </div>
          )}

          {/* Media/Links/Docs Tabs */}
          {chatId && (
            <>
              <div className="flex px-4 pt-3 gap-0" style={{ borderBottom: "1px solid var(--border)" }}>
                {["media", "links", "docs"].map(t => (
                  <button key={t} onClick={() => setTab(t)}
                    className="flex-1 py-2.5 text-xs font-semibold capitalize border-b-2 transition-colors"
                    style={{
                      borderColor: tab === t ? "var(--accent)" : "transparent",
                      color: tab === t ? "var(--accent)" : "var(--text3)",
                    }}>
                    {t} {t === "media" ? `(${media.length})` : t === "links" ? `(${links.length})` : `(${docs.length})`}
                  </button>
                ))}
              </div>

              <div className="p-3">
                {loading ? (
                  <p className="text-center text-sm py-8" style={{ color: "var(--text3)" }}>Loading…</p>
                ) : tab === "media" ? (
                  media.length === 0 ? (
                    <p className="text-center text-sm py-8" style={{ color: "var(--text3)" }}>No media shared</p>
                  ) : (
                    <div className="grid grid-cols-3 gap-1">
                      {media.map(m => {
                        const url = m.media.url;
                        return (
                          <div key={m._id} className="aspect-square rounded-lg overflow-hidden bg-black/20 cursor-pointer"
                            onClick={() => window.open(url, "_blank")}>
                            {m.media.type === "video"
                              ? <video src={url} className="w-full h-full object-cover" />
                              : <img src={url} alt="" className="w-full h-full object-cover" />}
                          </div>
                        );
                      })}
                    </div>
                  )
                ) : tab === "links" ? (
                  links.length === 0 ? (
                    <p className="text-center text-sm py-8" style={{ color: "var(--text3)" }}>No links shared</p>
                  ) : (
                    <div className="space-y-2">
                      {links.map(m => {
                        const urls = m.text.match(/(https?:\/\/[^\s]+)/g) || [];
                        return urls.map((url, i) => (
                          <a key={`${m._id}-${i}`} href={url} target="_blank" rel="noreferrer"
                            className="flex items-start gap-3 p-3 rounded-xl hover:opacity-80"
                            style={{ background: "var(--bg4)" }}>
                            <svg viewBox="0 0 24 24" className="w-4 h-4 flex-shrink-0 mt-0.5" fill="var(--accent)">
                              <path d="M3.9 12c0-1.71 1.39-3.1 3.1-3.1h4V7H7c-2.76 0-5 2.24-5 5s2.24 5 5 5h4v-1.9H7c-1.71 0-3.1-1.39-3.1-3.1zM8 13h8v-2H8v2zm9-6h-4v1.9h4c1.71 0 3.1 1.39 3.1 3.1s-1.39 3.1-3.1 3.1h-4V17h4c2.76 0 5-2.24 5-5s-2.24-5-5-5z" />
                            </svg>
                            <span className="text-xs truncate" style={{ color: "var(--accent)" }}>{url}</span>
                          </a>
                        ));
                      })}
                    </div>
                  )
                ) : (
                  docs.length === 0 ? (
                    <p className="text-center text-sm py-8" style={{ color: "var(--text3)" }}>No documents shared</p>
                  ) : (
                    <div className="space-y-2">
                      {docs.map(m => {
                        const url = m.media.url;
                        return (
                          <a key={m._id} href={url} download target="_blank" rel="noreferrer"
                            className="flex items-center gap-3 p-3 rounded-xl hover:opacity-80"
                            style={{ background: "var(--bg4)" }}>
                            <div className="w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0"
                              style={{ background: "rgba(0,200,154,0.1)" }}>
                              <svg viewBox="0 0 24 24" className="w-5 h-5" fill="var(--accent)">
                                <path d="M14 2H6c-1.1 0-2 .9-2 2v16c0 1.1.89 2 2 2h12c1.1 0 2-.9 2-2V8l-6-6zm4 18H6V4h7v5h5v11z" />
                              </svg>
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="text-sm truncate" style={{ color: "var(--text)" }}>{m.media.name || "File"}</p>
                              <p className="text-xs" style={{ color: "var(--text3)" }}>{m.media.type}</p>
                            </div>
                          </a>
                        );
                      })}
                    </div>
                  )
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default UserProfileModal;
