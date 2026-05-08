import React from "react";
import { useCall } from "../../context/CallContext";
import Avatar from "../UI/Avatar";
import { formatDistanceToNow } from "date-fns";

const fmt = (s) => {
  if (!s) return "";
  const m = Math.floor(s / 60);
  const sec = s % 60;
  if (m === 0) return `${sec}s`;
  return `${m}m ${sec}s`;
};

const statusColor = (s) => ({
  completed: "var(--accent)",
  cancelled: "var(--red)",
  declined:  "var(--red)",
}[s] || "var(--text3)");

const statusLabel = (log) => {
  if (log.status === "completed") return fmt(log.duration);
  if (log.status === "cancelled") return "Cancelled";
  if (log.status === "declined")  return "Declined";
  return log.status;
};

const CallLogs = () => {
  const { callLogs } = useCall();

  if (callLogs.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center flex-1 py-16">
        <div style={{ width: 56, height: 56, borderRadius: 16, background: "var(--bg4)", display: "flex", alignItems: "center", justifyContent: "center", marginBottom: 12 }}>
          <svg viewBox="0 0 24 24" style={{ width: 28, height: 28 }} fill="var(--text3)">
            <path d="M6.62 10.79c1.44 2.83 3.76 5.14 6.59 6.59l2.2-2.2c.27-.27.67-.36 1.02-.24 1.12.37 2.33.57 3.57.57.55 0 1 .45 1 1V20c0 .55-.45 1-1 1-9.39 0-17-7.61-17-17 0-.55.45-1 1-1h3.5c.55 0 1 .45 1 1 0 1.25.2 2.45.57 3.57.11.35.03.74-.25 1.02l-2.2 2.2z"/>
          </svg>
        </div>
        <p style={{ color: "var(--text3)", fontSize: 13 }}>No call history yet</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col flex-1 overflow-y-auto px-2 py-2">
      {callLogs.map(log => (
        <div key={log.id} className="chat-item flex items-center gap-3 p-2.5">
          <Avatar user={log.with} size={44} />
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-medium truncate" style={{ color: "var(--text)" }}>
                {log.with?.username || "Unknown"}
              </p>
              <span className="text-xs flex-shrink-0" style={{ color: "var(--text3)" }}>
                {log.startedAt ? formatDistanceToNow(new Date(log.startedAt), { addSuffix: true }) : ""}
              </span>
            </div>
            <div className="flex items-center gap-1.5 mt-0.5">
              {/* Direction arrow */}
              <svg viewBox="0 0 24 24" style={{ width: 12, height: 12, flexShrink: 0 }}
                fill={log.status === "completed" ? "var(--accent)" : "var(--red)"}
                className={log.direction === "incoming" ? "" : "rotate-180"}>
                <path d="M20 5.41L18.59 4 7 15.59V9H5v10h10v-2H8.41z"/>
              </svg>
              {/* Call type icon */}
              {log.callType === "video"
                ? <svg viewBox="0 0 24 24" style={{ width: 12, height: 12 }} fill="var(--text3)">
                    <path d="M17 10.5V7c0-.55-.45-1-1-1H4c-.55 0-1 .45-1 1v10c0 .55.45 1 1 1h12c.55 0 1-.45 1-1v-3.5l4 4v-11l-4 4z"/>
                  </svg>
                : <svg viewBox="0 0 24 24" style={{ width: 12, height: 12 }} fill="var(--text3)">
                    <path d="M6.62 10.79c1.44 2.83 3.76 5.14 6.59 6.59l2.2-2.2c.27-.27.67-.36 1.02-.24 1.12.37 2.33.57 3.57.57.55 0 1 .45 1 1V20c0 .55-.45 1-1 1-9.39 0-17-7.61-17-17 0-.55.45-1 1-1h3.5c.55 0 1 .45 1 1 0 1.25.2 2.45.57 3.57.11.35.03.74-.25 1.02l-2.2 2.2z"/>
                  </svg>}
              <span className="text-xs" style={{ color: statusColor(log.status) }}>
                {statusLabel(log)}
              </span>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};

export default CallLogs;
