import React, { createContext, useContext, useEffect, useRef, useState, useCallback } from "react";
import { io } from "socket.io-client";
import { useAuth } from "./AuthContext";
import toast from "react-hot-toast";

const SocketContext = createContext();

const playSound = (type) => {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (type === "message") {
      const buf = ctx.createBuffer(1, ctx.sampleRate * 0.15, ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++)
        d[i] = Math.sin(2 * Math.PI * 880 * i / ctx.sampleRate) * Math.exp(-i / (ctx.sampleRate * 0.08));
      const src = ctx.createBufferSource();
      const gain = ctx.createGain(); gain.gain.value = 0.4;
      src.buffer = buf; src.connect(gain); gain.connect(ctx.destination); src.start();
    } else if (type === "call") {
      [0, 0.6, 1.2].forEach(t => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.frequency.value = 440; osc.connect(g); g.connect(ctx.destination);
        g.gain.setValueAtTime(0.3, ctx.currentTime + t);
        g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + t + 0.5);
        osc.start(ctx.currentTime + t); osc.stop(ctx.currentTime + t + 0.5);
      });
    }
  } catch {}
};

export const SocketProvider = ({ children }) => {
  const { user, token } = useAuth();
  const socketRef  = useRef(null);
  const handlersRef = useRef({
    onMessage: [], onDelivered: [], onDeliveredBulk: [], onSeen: [], onSeenBulk: [],
    onDeleted: [], onEdited: [], onPinned: [],
    onGroupUpdate: [], onMemberAdded: [], onMemberRemoved: [], onAdminPromoted: [],
    onUserOffline: [], onUserOnline: [],
    onNewStatus: [], onStatusViewed: [], onStatusDeleted: [],
  });
  const listenersRef = useRef({});
  const [onlineUsers, setOnlineUsers] = useState([]);
  const [callStatus, setCallStatus]   = useState(null);

  const register = useCallback((key, fn) => {
    handlersRef.current[key]?.push(fn);
    return () => { handlersRef.current[key] = handlersRef.current[key]?.filter(f => f !== fn); };
  }, []);

  const fire = useCallback((key, data) => handlersRef.current[key]?.forEach(fn => fn(data)), []);

  // Named registrations
  const registerMessageHandler       = useCallback(fn => register("onMessage",       fn), [register]);
  const registerDeliveredHandler     = useCallback(fn => register("onDelivered",     fn), [register]);
  const registerDeliveredBulkHandler = useCallback(fn => register("onDeliveredBulk", fn), [register]);
  const registerSeenHandler          = useCallback(fn => register("onSeen",          fn), [register]);
  const registerSeenBulkHandler      = useCallback(fn => register("onSeenBulk",      fn), [register]);
  const registerDeletedHandler       = useCallback(fn => register("onDeleted",       fn), [register]);
  const registerEditedHandler        = useCallback(fn => register("onEdited",        fn), [register]);
  const registerPinnedHandler        = useCallback(fn => register("onPinned",        fn), [register]);
  const registerGroupUpdateHandler   = useCallback(fn => register("onGroupUpdate",   fn), [register]);
  const registerMemberAddedHandler   = useCallback(fn => register("onMemberAdded",   fn), [register]);
  const registerMemberRemovedHandler = useCallback(fn => register("onMemberRemoved", fn), [register]);
  const registerAdminPromotedHandler = useCallback(fn => register("onAdminPromoted", fn), [register]);
  const registerUserOfflineHandler   = useCallback(fn => register("onUserOffline",   fn), [register]);
  const registerUserOnlineHandler    = useCallback(fn => register("onUserOnline",    fn), [register]);
  const registerNewStatusHandler     = useCallback(fn => register("onNewStatus",     fn), [register]);
  const registerStatusViewedHandler  = useCallback(fn => register("onStatusViewed",  fn), [register]);
  const registerStatusDeletedHandler = useCallback(fn => register("onStatusDeleted", fn), [register]);

  // Manual on/off (for typing, call events, etc.)
  const on  = useCallback((event, cb) => {
    if (!listenersRef.current[event]) listenersRef.current[event] = [];
    listenersRef.current[event].push(cb);
    socketRef.current?.on(event, cb);
  }, []);
  const off = useCallback((event, cb) => {
    socketRef.current?.off(event, cb);
    listenersRef.current[event] = listenersRef.current[event]?.filter(f => f !== cb);
  }, []);

  useEffect(() => {
    if (!user || !token) return;
    const SERVER_URL = process.env.REACT_APP_SERVER_URL || "http://localhost:5000";
    const socket = io(SERVER_URL, {
      auth: { token }, transports: ["websocket","polling"],
      reconnection: true, reconnectionDelay: 1000, reconnectionAttempts: 15,
    });
    socketRef.current = socket;

    socket.on("connect", () => {
      console.log("🟢 Socket connected");
      Object.entries(listenersRef.current).forEach(([ev, cbs]) => cbs.forEach(cb => socket.on(ev, cb)));
    });
    socket.on("disconnect", () => console.log("🔴 Socket disconnected"));
    socket.on("connect_error", err => console.error("Socket:", err.message));

    // Presence
    socket.on("user_online",  ({ userId, username, avatar }) => {
      setOnlineUsers(prev => [...new Set([...prev, userId])]);
      fire("onUserOnline", { userId, username, avatar });
    });
    socket.on("user_offline", ({ userId, lastSeen }) => {
      setOnlineUsers(prev => prev.filter(id => id !== userId));
      fire("onUserOffline", { userId, lastSeen });
    });

    // Messages
    socket.on("receive_message",       msg   => { playSound("message"); fire("onMessage",       msg); });
    socket.on("message_delivered",     data  => fire("onDelivered",     data));
    socket.on("messages_delivered_bulk", data => fire("onDeliveredBulk", data));
    socket.on("message_seen",          data  => fire("onSeen",          data));
    socket.on("messages_seen_bulk",    data  => fire("onSeenBulk",      data));
    socket.on("message_deleted_everyone", data => fire("onDeleted",     data));
    socket.on("message_edited",        data  => fire("onEdited",        data));
    socket.on("message_pinned",        data  => fire("onPinned",        data));

    // Groups
    socket.on("group_updated",       data => fire("onGroupUpdate",   data));
    socket.on("group_member_added",  data => fire("onMemberAdded",   data));
    socket.on("group_member_removed",data => {
      fire("onMemberRemoved", data);
      toast(`${data.removedByUsername} removed ${data.removedUsername}`, { icon:"👥" });
    });
    socket.on("admin_promoted", data => { fire("onAdminPromoted", data); toast(`${data.username} is now admin`, { icon:"⭐" }); });
    socket.on("removed_from_group", () => toast("You were removed from a group", { icon:"⚠️" }));
    socket.on("added_to_group",     () => toast("You were added to a group",    { icon:"👥" }));

    // Status
    socket.on("new_status",     data => fire("onNewStatus",     data));
    socket.on("status_viewed",  data => fire("onStatusViewed",  data));
    socket.on("status_deleted", data => fire("onStatusDeleted", data));

    // Calls
    socket.on("call_status",   ({ status }) => setCallStatus(status));
    socket.on("call_accepted", ()  => setCallStatus("answered"));
    socket.on("call_rejected", ()  => setCallStatus(null));
    socket.on("call_ended",    ()  => setCallStatus(null));
    socket.on("incoming_call", ()  => { playSound("call"); setCallStatus("ringing"); });

    return () => { socket.disconnect(); socketRef.current = null; };
  }, [user, token, fire]);

  const emit = useCallback((event, data) => {
    if (socketRef.current?.connected) socketRef.current.emit(event, data);
  }, []);

  return (
    <SocketContext.Provider value={{
      emit, on, off, onlineUsers, callStatus, setCallStatus,
      registerMessageHandler, registerDeliveredHandler, registerDeliveredBulkHandler,
      registerSeenHandler, registerSeenBulkHandler,
      registerDeletedHandler, registerEditedHandler, registerPinnedHandler,
      registerGroupUpdateHandler, registerMemberAddedHandler,
      registerMemberRemovedHandler, registerAdminPromotedHandler,
      registerUserOfflineHandler, registerUserOnlineHandler,
      registerNewStatusHandler, registerStatusViewedHandler, registerStatusDeletedHandler,
      socket: socketRef.current,
    }}>
      {children}
    </SocketContext.Provider>
  );
};

export const useSocket = () => useContext(SocketContext);
