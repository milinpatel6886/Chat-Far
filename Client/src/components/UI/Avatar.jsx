import React from "react";
import { getInitials, getAvatarGradient } from "../../utils/helpers";

// Use relative path - proxied through React dev server to Express /uploads
const getAvatarSrc = (avatar) => {
  if (!avatar) return null;
  // If already a full URL, use as-is
  if (avatar.startsWith("http")) return avatar;
  // Relative path like /uploads/file.jpg - will be proxied
  return avatar;
};

const Avatar = ({ user, size = 42, showStatus = false, isOnline = false }) => {
  const initials = getInitials(user?.username || "?");
  const gradient = getAvatarGradient(user?._id || "");
  const avatarSrc = getAvatarSrc(user?.avatar);

  return (
    <div className="relative flex-shrink-0" style={{ width: size, height: size }}>
      <div
        className="rounded-full flex items-center justify-center font-semibold text-white overflow-hidden"
        style={{ width: size, height: size, background: gradient, fontSize: Math.max(size * 0.35, 10) }}
      >
        {avatarSrc ? (
          <img
            src={avatarSrc}
            alt={user?.username || "user"}
            className="w-full h-full object-cover"
            onError={(e) => { e.target.style.display = "none"; }}
          />
        ) : (
          initials
        )}
      </div>
      {showStatus && (
        <span
          className="absolute bottom-0 right-0 rounded-full border-2"
          style={{
            width: Math.max(size * 0.25, 8),
            height: Math.max(size * 0.25, 8),
            background: isOnline ? "var(--accent)" : "var(--text3)",
            borderColor: "var(--bg2)",
          }}
        />
      )}
    </div>
  );
};

export default Avatar;
