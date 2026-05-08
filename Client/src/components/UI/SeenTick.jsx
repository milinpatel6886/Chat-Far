import React from "react";

const SeenTick = ({ status, seenTime }) => {
  if (!status) return null;

  const title = seenTime ? `Seen at ${seenTime}` : undefined;

  if (status === "seen") return (
    <span className="flex items-center relative group/tick" title={title}>
      {/* Blue double tick */}
      <svg viewBox="0 0 18 12" width="18" height="12" fill="none">
        <path d="M1 6l4 4L14 1" stroke="#53bdeb" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
        <path d="M5 6l4 4L18 1" stroke="#53bdeb" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
      </svg>
      {seenTime && (
        <span className="absolute bottom-full right-0 mb-1 px-2 py-1 rounded-lg text-xs whitespace-nowrap opacity-0 group-hover/tick:opacity-100 transition-opacity pointer-events-none"
          style={{ background: "var(--bg4)", color: "var(--text2)", border: "1px solid var(--border2)", zIndex: 50 }}>
          Read at {seenTime}
        </span>
      )}
    </span>
  );

  if (status === "delivered") return (
    <span className="flex items-center" title="Delivered">
      {/* Grey double tick */}
      <svg viewBox="0 0 18 12" width="18" height="12" fill="none">
        <path d="M1 6l4 4L14 1" stroke="var(--text3)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
        <path d="M5 6l4 4L18 1" stroke="var(--text3)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
      </svg>
    </span>
  );

  // sent — single grey tick
  return (
    <span className="flex items-center" title="Sent">
      <svg viewBox="0 0 12 12" width="14" height="14" fill="none">
        <path d="M1 6l4 4L11 1" stroke="var(--text3)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
      </svg>
    </span>
  );
};

export default SeenTick;
