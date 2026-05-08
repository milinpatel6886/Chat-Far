import React from "react";

// Animated shimmer skeleton block
export const SkeletonBlock = ({ width = "100%", height = 16, radius = 8, className = "" }) => (
  <div
    className={`skeleton ${className}`}
    style={{ width, height, borderRadius: radius }}
  />
);

// Chat list item skeleton
export const ChatItemSkeleton = () => (
  <div className="flex items-center gap-3 p-2.5 rounded-xl">
    <SkeletonBlock width={44} height={44} radius={22} />
    <div className="flex-1 space-y-2">
      <div className="flex items-center justify-between">
        <SkeletonBlock width="55%" height={12} radius={6} />
        <SkeletonBlock width={36} height={10} radius={5} />
      </div>
      <SkeletonBlock width="75%" height={10} radius={5} />
    </div>
  </div>
);

// Message skeleton
export const MessageSkeleton = ({ isMine = false }) => (
  <div className={`flex ${isMine ? "justify-end" : "justify-start"} px-1`}>
    {!isMine && <SkeletonBlock width={28} height={28} radius={14} className="mr-2 flex-shrink-0 self-end" />}
    <div style={{ maxWidth: 220 }}>
      {!isMine && <SkeletonBlock width={80} height={10} radius={5} className="mb-1" />}
      <SkeletonBlock width={isMine ? 160 : 200} height={38} radius={12} />
      <SkeletonBlock width={50} height={8} radius={4} className={`mt-1 ${isMine ? "ml-auto" : ""}`} />
    </div>
  </div>
);

// Loading messages skeleton list
export const MessageSkeletonList = () => {
  const pattern = [false, true, false, false, true, true, false, true];
  return (
    <div className="flex flex-col gap-3 px-4 py-4">
      {pattern.map((isMine, i) => (
        <MessageSkeleton key={i} isMine={isMine} />
      ))}
    </div>
  );
};

export default SkeletonBlock;
