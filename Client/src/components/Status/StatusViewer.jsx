import React, { useState, useEffect, useRef } from "react";
import api from "../../utils/api";
import Avatar from "../UI/Avatar";
import { useAuth } from "../../context/AuthContext";
import { useSocket } from "../../context/SocketContext";
import { formatDistanceToNow } from "date-fns";

const StatusViewer = ({ statusGroup: initialGroup, onClose, isOwn }) => {
  const { user } = useAuth();
  const { registerStatusViewedHandler } = useSocket();
  const [group, setGroup] = useState(initialGroup);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [progress,   setProgress]   = useState(0);
  const [showViewers, setShowViewers] = useState(false);
  const timerRef    = useRef();
  const progressRef = useRef();

  const statuses = group.statuses;
  const current  = statuses[currentIdx];
  const DURATION = current?.media?.type === "video" ? 30000 : 5000;

  // Listen for new views in real-time (for owner)
  useEffect(() => {
    if (!isOwn) return;
    return registerStatusViewedHandler(({ statusId, viewer }) => {
      setGroup(prev => ({
        ...prev,
        statuses: prev.statuses.map(s =>
          s._id === statusId
            ? { ...s, viewedBy: [...(s.viewedBy || []), viewer] }
            : s
        ),
      }));
    });
  }, [isOwn, registerStatusViewedHandler]);

  useEffect(() => {
    if (current && !isOwn) {
      api.put(`/status/${current._id}/view`).catch(() => {});
    }
    setProgress(0);
    const start = Date.now();
    progressRef.current = setInterval(() => {
      setProgress(Math.min(((Date.now() - start) / DURATION) * 100, 100));
    }, 50);
    timerRef.current = setTimeout(() => {
      if (currentIdx < statuses.length - 1) setCurrentIdx(i => i + 1);
      else onClose();
    }, DURATION);
    return () => { clearInterval(progressRef.current); clearTimeout(timerRef.current); };
  }, [currentIdx]);

  const handleDelete = async () => {
    if (!window.confirm("Delete this status?")) return;
    try {
      await api.delete(`/status/${current._id}`);
      if (statuses.length === 1) onClose();
      else setCurrentIdx(i => Math.max(0, i - 1));
    } catch {}
  };

  const mediaUrl = current?.media?.type !== "text" ? current?.media?.url : null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center" style={{ background: "#000" }}>
      <div className="relative w-full max-w-sm" style={{ height: "100dvh", maxHeight: "100dvh" }}>
        {/* Progress bars */}
        <div className="absolute top-0 left-0 right-0 z-20 flex gap-1 px-2 pt-2">
          {statuses.map((_, i) => (
            <div key={i} className="flex-1 rounded-full overflow-hidden"
              style={{ height: 2, background: "rgba(255,255,255,0.25)" }}>
              <div className="h-full rounded-full"
                style={{ background: "#fff",
                  width: i < currentIdx ? "100%" : i === currentIdx ? `${progress}%` : "0%",
                  transition: i === currentIdx ? "none" : "none" }} />
            </div>
          ))}
        </div>

        {/* Header */}
        <div className="absolute top-4 left-0 right-0 z-20 flex items-center gap-3 px-3 pt-3">
          <Avatar user={group.user} size={36} />
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-white">{group.user.username}</p>
            <p className="text-xs" style={{ color: "rgba(255,255,255,0.6)" }}>
              {current?.createdAt ? formatDistanceToNow(new Date(current.createdAt), { addSuffix: true }) : ""}
            </p>
          </div>
          {isOwn && (
            <button onClick={() => setShowViewers(v => !v)} className="text-white/70 hover:text-white mr-1" title="Viewers">
              <svg viewBox="0 0 24 24" style={{ width: 20, height: 20 }} fill="currentColor">
                <path d="M12 4.5C7 4.5 2.73 7.61 1 12c1.73 4.39 6 7.5 11 7.5s9.27-3.11 11-7.5c-1.73-4.39-6-7.5-11-7.5zM12 17c-2.76 0-5-2.24-5-5s2.24-5 5-5 5 2.24 5 5-2.24 5-5 5zm0-8c-1.66 0-3 1.34-3 3s1.34 3 3 3 3-1.34 3-3-1.34-3-3-3z"/>
              </svg>
            </button>
          )}
          {isOwn && (
            <button onClick={handleDelete} className="text-white/70 hover:text-red-400 mr-1" title="Delete">
              <svg viewBox="0 0 24 24" style={{ width: 18, height: 18 }} fill="currentColor">
                <path d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z"/>
              </svg>
            </button>
          )}
          <button onClick={onClose} className="text-white/70 hover:text-white">
            <svg viewBox="0 0 24 24" style={{ width: 20, height: 20 }} fill="currentColor">
              <path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/>
            </svg>
          </button>
        </div>

        {/* Content */}
        <div className="w-full h-full flex items-center justify-center">
          {current?.media?.type === "text" ? (
            <div className="w-full h-full flex items-center justify-center p-8"
              style={{ background: current.bgColor || "#128C7E" }}>
              <p className="text-white text-2xl font-semibold text-center">{current.media.url}</p>
            </div>
          ) : current?.media?.type === "video" ? (
            <video src={mediaUrl} autoPlay loop className="w-full object-contain"
              style={{ maxHeight: "100dvh" }} />
          ) : (
            <img src={mediaUrl} alt="status" className="w-full object-contain"
              style={{ maxHeight: "100dvh" }} />
          )}
        </div>

        {/* Caption */}
        {current?.caption && (
          <div className="absolute bottom-16 left-0 right-0 px-4 z-20">
            <p className="text-white text-sm text-center px-3 py-2 rounded-xl"
              style={{ background: "rgba(0,0,0,0.5)" }}>{current.caption}</p>
          </div>
        )}

        {/* Navigation tap areas */}
        <div className="absolute inset-0 z-10 flex" style={{ top: 80 }}>
          <div className="flex-1" onClick={() => currentIdx > 0 ? setCurrentIdx(i => i - 1) : null} />
          <div className="flex-1" onClick={() => currentIdx < statuses.length - 1 ? setCurrentIdx(i => i + 1) : onClose()} />
        </div>

        {/* Viewers panel */}
        {showViewers && (
          <div className="absolute bottom-0 left-0 right-0 z-30 rounded-t-2xl p-4"
            style={{ background: "var(--bg2)", maxHeight: "45vh", overflowY: "auto" }}>
            <div className="flex items-center justify-between mb-3">
              <p className="text-sm font-semibold" style={{ color: "var(--text)" }}>
                Seen by {current?.viewedBy?.length || 0}
              </p>
              <button onClick={() => setShowViewers(false)} className="icon-btn">
                <svg viewBox="0 0 24 24" style={{ width: 16, height: 16 }} fill="currentColor">
                  <path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/>
                </svg>
              </button>
            </div>
            {current?.viewedBy?.length === 0 ? (
              <p className="text-sm" style={{ color: "var(--text3)" }}>No views yet</p>
            ) : (
              current?.viewedBy?.map((v, i) => {
                const viewer = v.userId || v;
                const seenAt = v.seenAt;
                return (
                  <div key={viewer._id || i} className="flex items-center gap-3 py-2">
                    <Avatar user={viewer} size={32} />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium" style={{ color: "var(--text)" }}>{viewer.username || "User"}</p>
                      {seenAt && (
                        <p className="text-xs" style={{ color: "var(--text3)" }}>
                          {new Date(seenAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                          {" · "}
                          {formatDistanceToNow(new Date(seenAt), { addSuffix: true })}
                        </p>
                      )}
                    </div>
                    <svg viewBox="0 0 24 24" style={{ width: 14, height: 14 }} fill="#53bdeb">
                      <path d="M12 4.5C7 4.5 2.73 7.61 1 12c1.73 4.39 6 7.5 11 7.5s9.27-3.11 11-7.5c-1.73-4.39-6-7.5-11-7.5zM12 17c-2.76 0-5-2.24-5-5s2.24-5 5-5 5 2.24 5 5-2.24 5-5 5zm0-8c-1.66 0-3 1.34-3 3s1.34 3 3 3 3-1.34 3-3-1.34-3-3-3z"/>
                    </svg>
                  </div>
                );
              })
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default StatusViewer;
