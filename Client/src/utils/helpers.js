import { formatDistanceToNow, format, isToday, isYesterday } from "date-fns";

export const formatTime = (date) => {
  if (!date) return "";
  return format(new Date(date), "hh:mm a");
};

export const formatChatTime = (date) => {
  if (!date) return "";
  const d = new Date(date);
  if (isToday(d)) return format(d, "hh:mm a");
  if (isYesterday(d)) return "Yesterday";
  return format(d, "dd/MM/yy");
};

export const formatLastSeen = (date) => {
  if (!date) return "last seen recently";
  return "last seen " + formatDistanceToNow(new Date(date), { addSuffix: true });
};

export const getInitials = (name = "") =>
  name.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2);

export const getAvatarGradient = (id = "") => {
  const gradients = [
    "linear-gradient(135deg,#00c89a,#0078c8)",
    "linear-gradient(135deg,#7c3aed,#c026d3)",
    "linear-gradient(135deg,#f59e0b,#ef4444)",
    "linear-gradient(135deg,#06b6d4,#4338ca)",
    "linear-gradient(135deg,#10b981,#3b82f6)",
    "linear-gradient(135deg,#ec4899,#8b5cf6)",
    "linear-gradient(135deg,#f97316,#facc15)",
    "linear-gradient(135deg,#dc2626,#9333ea)",
  ];
  const idx = id ? id.charCodeAt(id.length - 1) % gradients.length : 0;
  return gradients[idx];
};

export const SERVER_URL = process.env.REACT_APP_SERVER_URL || "http://localhost:5000";
