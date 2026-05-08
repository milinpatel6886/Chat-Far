const { Server } = require("socket.io");
const jwt    = require("jsonwebtoken");
const crypto = require("crypto");
const User    = require("../models/User");
const Message = require("../models/Message");
const Group   = require("../models/Group");
const Chat    = require("../models/Chat");

let io;
const onlineMap = new Map(); // userId -> { socketId, username, avatar }

const ENCRYPTION_KEY = process.env.MSG_ENCRYPTION_KEY || "chatfar_aes256_secure_key_32bytes!";
const encryptText = (text) => {
  if (!text) return "";
  try {
    const key = Buffer.from(ENCRYPTION_KEY.padEnd(32).slice(0,32));
    const iv  = crypto.randomBytes(16);
    const cipher = crypto.createCipheriv("aes-256-cbc", key, iv);
    let enc = cipher.update(text,"utf8","hex"); enc += cipher.final("hex");
    return iv.toString("hex") + ":" + enc;
  } catch { return text; }
};

const initSocket = (server) => {
  io = new Server(server, {
    cors: { origin: process.env.CLIENT_URL, credentials: true },
    pingTimeout: 60000, pingInterval: 25000,
  });

  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth.token;
      if (!token) return next(new Error("No token"));
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.id).select("-password");
      if (!user) return next(new Error("User not found"));
      socket.user = user;
      next();
    } catch { next(new Error("Auth failed")); }
  });

  io.on("connection", async (socket) => {
    const userId   = socket.user._id.toString();
    const username = socket.user.username;
    console.log(`🟢 ${username} [${socket.id}]`);

    // Mark online
    await User.findByIdAndUpdate(userId, { isOnline: true, socketId: socket.id });
    onlineMap.set(userId, { socketId: socket.id, username, avatar: socket.user.avatar });
    socket.join(userId);

    // Auto-join group rooms
    const groups = await Group.find({ members: userId }).select("_id");
    groups.forEach(g => socket.join(g._id.toString()));

    // Broadcast online status
    if (!socket.user.settings?.hideOnlineStatus) {
      socket.broadcast.emit("user_online", { userId, username, avatar: socket.user.avatar });
    }

    // ── On reconnect: deliver undelivered messages ────────────────
    try {
      const undelivered = await Message.find({
        receiverId: userId, status: "sent",
      }).select("_id chatId senderId");
      if (undelivered.length > 0) {
        const ids = undelivered.map(m => m._id);
        await Message.updateMany({ _id: { $in: ids } }, { status: "delivered", deliveredAt: new Date() });
        // Notify senders
        const senderGroups = {};
        undelivered.forEach(m => {
          const sid = m.senderId.toString();
          if (!senderGroups[sid]) senderGroups[sid] = [];
          senderGroups[sid].push({ messageId: m._id.toString(), chatId: m.chatId?.toString() });
        });
        Object.entries(senderGroups).forEach(([sid, items]) => {
          io.to(sid).emit("messages_delivered_bulk", { items });
        });
      }
    } catch {}

    // ── PRESENCE ──────────────────────────────────────────────────
    socket.on("get_user_status", async ({ userId: tid }) => {
      const isOnline = onlineMap.has(tid);
      let lastSeen = null;
      if (!isOnline) { const u = await User.findById(tid).select("lastSeen"); lastSeen = u?.lastSeen; }
      socket.emit("user_status_response", { userId: tid, isOnline, lastSeen });
    });

    // ── MESSAGING ─────────────────────────────────────────────────
    socket.on("broadcast_message", ({ receiverId, groupId, message }) => {
      if (receiverId) {
        io.to(receiverId).emit("receive_message", message);
        if (onlineMap.has(receiverId)) {
          Message.findByIdAndUpdate(message._id, { status: "delivered", deliveredAt: new Date() }).catch(()=>{});
          io.to(userId).emit("message_delivered", { messageId: message._id, chatId: message.chatId });
        }
      }
      if (groupId) socket.to(groupId).emit("receive_message", message);
    });

    socket.on("join_group",  gid => socket.join(gid));
    socket.on("leave_group", gid => socket.leave(gid));

    // ── TYPING ────────────────────────────────────────────────────
    socket.on("typing", ({ receiverId, chatId, groupId }) => {
      if (receiverId) io.to(receiverId).emit("typing", { senderId: userId, username, chatId });
      if (groupId)    socket.to(groupId).emit("typing", { senderId: userId, username, groupId });
    });
    socket.on("stop_typing", ({ receiverId, chatId, groupId }) => {
      if (receiverId) io.to(receiverId).emit("stop_typing", { senderId: userId, chatId });
      if (groupId)    socket.to(groupId).emit("stop_typing", { senderId: userId, groupId });
    });

    // ── SEEN ──────────────────────────────────────────────────────
    socket.on("message_seen", async ({ messageId, senderId, chatId }) => {
      try {
        const now = new Date();
        const msg = await Message.findById(messageId);
        if (!msg) return;
        const alreadySeen = msg.seenBy?.some(s => s.userId?.toString() === userId);
        if (!alreadySeen) {
          await Message.findByIdAndUpdate(messageId, {
            status: "seen", seenAt: msg.seenAt || now,
            $push: { seenBy: { userId, seenAt: now } },
          });
        }
        io.to(senderId).emit("message_seen", { messageId, seenBy: userId, seenAt: now, chatId });
      } catch {}
    });

    socket.on("messages_seen_bulk", async ({ chatId, senderId }) => {
      try {
        const now = new Date();
        const msgs = await Message.find({
          chatId, senderId, status: { $ne: "seen" }, "seenBy.userId": { $ne: userId },
        }).select("_id");
        if (!msgs.length) return;
        await Message.updateMany({ _id: { $in: msgs.map(m=>m._id) } }, {
          status: "seen", seenAt: now, $push: { seenBy: { userId, seenAt: now } },
        });
        io.to(senderId).emit("messages_seen_bulk", {
          chatId, seenBy: userId, seenAt: now, messageIds: msgs.map(m=>m._id.toString()),
        });
      } catch {}
    });

    // ── PIN MESSAGE ───────────────────────────────────────────────
    socket.on("pin_message", async ({ messageId, chatId, groupId, pinned }) => {
      try {
        await Message.findByIdAndUpdate(messageId, { isPinned: pinned });
        const payload = { messageId, pinned, chatId, groupId, pinnedBy: userId };
        if (chatId) {
          const chat = await Chat.findById(chatId);
          chat?.members?.forEach(m => {
            if (m.toString() !== userId) io.to(m.toString()).emit("message_pinned", payload);
          });
          socket.emit("message_pinned", payload);
        }
        if (groupId) { socket.to(groupId).emit("message_pinned", payload); socket.emit("message_pinned", payload); }
      } catch {}
    });

    // ── EDIT / DELETE ─────────────────────────────────────────────
    socket.on("edit_message", async ({ messageId, newText, chatId, groupId }) => {
      try {
        const msg = await Message.findById(messageId);
        if (!msg || msg.senderId.toString() !== userId) return;
        await Message.findByIdAndUpdate(messageId, { text: encryptText(newText), editedAt: new Date() });
        const payload = { messageId, newText, editedAt: new Date(), chatId, groupId };
        if (chatId) {
          const chat = await Chat.findById(chatId);
          chat?.members?.forEach(m => { if(m.toString()!==userId) io.to(m.toString()).emit("message_edited", payload); });
          socket.emit("message_edited", payload);
        }
        if (groupId) { socket.to(groupId).emit("message_edited", payload); socket.emit("message_edited", payload); }
      } catch {}
    });

    socket.on("delete_message", async ({ messageId, deleteFor, chatId, groupId }) => {
      try {
        const msg = await Message.findById(messageId);
        if (!msg || deleteFor !== "everyone" || msg.senderId.toString() !== userId) return;
        await Message.findByIdAndUpdate(messageId, { isDeletedForEveryone: true, text: "This message was deleted" });
        const payload = { messageId, chatId, groupId };
        if (chatId) {
          const chat = await Chat.findById(chatId);
          chat?.members?.forEach(m => { if(m.toString()!==userId) io.to(m.toString()).emit("message_deleted_everyone", payload); });
          socket.emit("message_deleted_everyone", payload);
        }
        if (groupId) { socket.to(groupId).emit("message_deleted_everyone", payload); socket.emit("message_deleted_everyone", payload); }
      } catch {}
    });

    // ── GROUP UPDATES ─────────────────────────────────────────────
    socket.on("group_updated", ({ groupId, update }) => socket.to(groupId).emit("group_updated", { groupId, update }));
    socket.on("member_added",  ({ groupId, newMember }) => {
      io.to(groupId).emit("group_member_added", { groupId, newMember });
      io.to(newMember._id).emit("added_to_group", { groupId });
    });
    socket.on("member_removed", ({ groupId, removedUserId, removedByUsername, removedUsername }) => {
      io.to(groupId).emit("group_member_removed", { groupId, removedUserId, removedByUsername, removedUsername });
      io.to(removedUserId).emit("removed_from_group", { groupId });
    });
    socket.on("admin_promoted", ({ groupId, userId: pid, username: pname }) => {
      io.to(groupId).emit("admin_promoted", { groupId, userId: pid, username: pname });
    });

    // ── CALL LOGGING HELPER ───────────────────────────────────────
    socket.on("call_user", ({ userToCall, signalData, callType, callId }) => {
      io.to(userToCall).emit("incoming_call", {
        from: userId, fromUser: { _id: userId, username, avatar: socket.user.avatar },
        signalData, callType, callId,
      });
      const isOnline = onlineMap.has(userToCall);
      socket.emit("call_status", { status: isOnline ? "ringing" : "calling", callId });
    });
    socket.on("accept_call",  ({ to, signalData, callId }) => {
      io.to(to).emit("call_accepted",  { signalData, from: userId, callId });
      io.to(to).emit("call_status",    { status: "answered", callId });
    });
    socket.on("reject_call",  ({ to, callId }) => io.to(to).emit("call_rejected",  { by: userId, callId }));
    socket.on("end_call",     ({ to, callId }) => io.to(to).emit("call_ended",     { by: userId, callId }));
    socket.on("ice_candidate",({ to, candidate }) => io.to(to).emit("ice_candidate", { from: userId, candidate }));
    socket.on("screen_share_start", ({ to, roomId }) => {
      if (to)    io.to(to).emit("screen_share_started",  { by: userId });
      if (roomId) socket.to(roomId).emit("screen_share_started", { by: userId });
    });
    socket.on("screen_share_stop", ({ to, roomId }) => {
      if (to)    io.to(to).emit("screen_share_stopped",  { by: userId });
      if (roomId) socket.to(roomId).emit("screen_share_stopped", { by: userId });
    });

    // ── GROUP CALL ────────────────────────────────────────────────
    socket.on("join_call_room", ({ roomId }) => {
      const room = io.sockets.adapter.rooms.get(roomId);
      if (room && room.size >= 8) { socket.emit("call_room_full"); return; }
      socket.join(roomId);
      socket.to(roomId).emit("user_joined_call", { userId, socketId: socket.id, username, avatar: socket.user.avatar });
    });
    socket.on("leave_call_room", ({ roomId }) => {
      socket.leave(roomId);
      socket.to(roomId).emit("user_left_call", { userId, socketId: socket.id });
    });
    socket.on("group_call_signal", ({ to, signalData, callType }) => {
      io.to(to).emit("group_call_signal", { from: userId, fromSocketId: socket.id, signalData, callType,
        fromUser: { _id: userId, username, avatar: socket.user.avatar } });
    });
    socket.on("group_call_answer", ({ to, signalData }) => {
      io.to(to).emit("group_call_answered", { from: userId, fromSocketId: socket.id, signalData });
    });

    // ── DISCONNECT ────────────────────────────────────────────────
    socket.on("disconnect", async () => {
      console.log(`🔴 ${username} disconnected`);
      onlineMap.delete(userId);
      const lastSeen = new Date();
      await User.findByIdAndUpdate(userId, { isOnline: false, lastSeen, socketId: null });
      socket.broadcast.emit("user_offline", { userId, lastSeen });
    });
  });

  return io;
};

const getIO = () => { if (!io) throw new Error("Socket.IO not initialized"); return io; };
module.exports = { initSocket, getIO };
