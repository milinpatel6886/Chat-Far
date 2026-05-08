import React from "react";

const TypingIndicator = ({ name }) => (
  <div className="flex justify-start msg-enter px-1">
    <div className="flex items-end gap-2">
      <div className="bubble-theirs flex items-center gap-2 py-2.5 px-4">
        {name && <span className="text-xs font-medium mr-1" style={{ color: "var(--accent)" }}>{name}</span>}
        <div className="flex gap-1">
          {[0, 1, 2].map(i => (
            <div key={i} className="w-1.5 h-1.5 rounded-full"
              style={{ background: "var(--text3)", animation: `bounce 1.2s ease-in-out ${i * 0.2}s infinite` }} />
          ))}
        </div>
      </div>
    </div>
  </div>
);

export default TypingIndicator;
