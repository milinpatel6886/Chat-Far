import React, { useEffect, useRef, useState, useCallback } from "react";
import { useAuth } from "../../context/AuthContext";
import { useSocket } from "../../context/SocketContext";
import { useChat } from "../../context/ChatContext";
import MessageBubble from "./MessageBubble";
import ChatInput from "./ChatInput";
import TypingIndicator from "../UI/TypingIndicator";
import Avatar from "../UI/Avatar";
import { MessageSkeletonList } from "../UI/Skeleton";
import useWebRTC from "../../hooks/useWebRTC";
import api from "../../utils/api";
import { formatLastSeen } from "../../utils/helpers";
import toast from "react-hot-toast";
import ForwardModal from "./ForwardModal";
import UserProfileModal from "../Profile/UserProfileModal";

const ChatWindow = () => {
  const { user } = useAuth();
  const {
    emit,
    onlineUsers,
    registerMessageHandler,
    registerDeliveredHandler,
    registerDeliveredBulkHandler,
    registerSeenHandler,
    registerSeenBulkHandler,
    registerDeletedHandler,
    registerEditedHandler,
    registerPinnedHandler,
    registerGroupUpdateHandler,
    registerMemberAddedHandler,
    registerMemberRemovedHandler,
    registerAdminPromotedHandler,
    registerUserOfflineHandler,
    registerUserOnlineHandler,
  } = useSocket();
  const {
    activeChat,
    messages,
    addMessage,
    deleteMessage,
    editMessage,
    togglePinLocal,
    updateMessageStatus,
    updateMessagesBulk,
    updateDeliveredBulk,
    loadingMessages,
    setReplyTo,
    forwardMsg,
    setForwardMsg,
    clearUnread,
    clearAllMessages,
    updateChatLastMessage,
    updateGroupData,
    setLastSeen,
  } = useChat();
  const { callUser } = useWebRTC();
  const bottomRef = useRef();
  const [typingUser, setTypingUser] = useState(null);
  const [showGroupInfo, setShowGroupInfo] = useState(false);
  const [viewingUser, setViewingUser] = useState(null);
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const [openMenuId, setOpenMenuId] = useState(null); // which msg menu is open
  const moreMenuRef = useRef();

  const chat = activeChat?.data;
  const chatType = activeChat?.type;
  const otherUser =
    chatType === "chat" ? chat?.members?.find((m) => m._id !== user._id) : null;
  const isOnline = otherUser ? onlineUsers.includes(otherUser._id) : false;

  // ── INCOMING MESSAGES ──────────────────────────────────────────
  useEffect(() => {
    return registerMessageHandler((msg) => {
      const chatId = msg.chatId;
      const groupId = msg.groupId;
      const belongsHere =
        chatType === "chat" ? chatId === chat?._id : groupId === chat?._id;
      if (belongsHere) {
        addMessage(msg);
        clearUnread(chat._id);
        updateChatLastMessage(chat._id, msg);
        if (document.hasFocus()) {
          emit("messages_seen_bulk", {
            chatId: chat._id,
            senderId: msg.senderId?._id || msg.senderId,
          });
        }
      } else {
        // Update last message preview even if chat not open
        if (chatId) updateChatLastMessage(chatId, msg);
        if (groupId) updateChatLastMessage(groupId, msg);
      }
    });
  }, [
    registerMessageHandler,
    addMessage,
    clearUnread,
    updateChatLastMessage,
    emit,
    chat,
    chatType,
  ]);

  // ── DELIVERY / SEEN RECEIPTS ──────────────────────────────────
  useEffect(() => {
    return registerDeliveredHandler(({ messageId }) => {
      updateMessageStatus(messageId, "delivered");
    });
  }, [registerDeliveredHandler, updateMessageStatus]);

  useEffect(() => {
    return registerDeliveredBulkHandler(({ items }) => {
      if (items) updateDeliveredBulk(items);
    });
  }, [registerDeliveredBulkHandler, updateDeliveredBulk]);

  useEffect(() => {
    return registerSeenHandler(({ messageId, seenAt }) => {
      updateMessageStatus(messageId, "seen", { seenAt });
    });
  }, [registerSeenHandler, updateMessageStatus]);

  useEffect(() => {
    return registerSeenBulkHandler(({ messageIds, seenAt }) => {
      updateMessagesBulk(messageIds, "seen", { seenAt });
    });
  }, [registerSeenBulkHandler, updateMessagesBulk]);

  // ── DELETE / EDIT ──────────────────────────────────────────────
  useEffect(() => {
    return registerDeletedHandler(({ messageId }) => {
      deleteMessage(messageId, "everyone");
    });
  }, [registerDeletedHandler, deleteMessage]);

  useEffect(() => {
    return registerEditedHandler(({ messageId, newText, editedAt }) => {
      editMessage(messageId, newText, editedAt);
    });
  }, [registerEditedHandler, editMessage]);

  useEffect(() => {
    return registerPinnedHandler(({ messageId, pinned }) => {
      togglePinLocal(messageId, pinned);
    });
  }, [registerPinnedHandler, togglePinLocal]);

  // ── GROUP REAL-TIME UPDATES ───────────────────────────────────
  useEffect(() => {
    return registerGroupUpdateHandler(({ groupId, update }) => {
      if (chat?._id === groupId) updateGroupData(groupId, update);
    });
  }, [registerGroupUpdateHandler, updateGroupData, chat]);

  useEffect(() => {
    return registerMemberAddedHandler(({ groupId, newMember }) => {
      if (chat?._id === groupId) {
        updateGroupData(groupId, {
          members: [...(chat.members || []), newMember],
        });
      }
    });
  }, [registerMemberAddedHandler, updateGroupData, chat]);

  useEffect(() => {
    return registerMemberRemovedHandler(({ groupId, removedUserId }) => {
      if (chat?._id === groupId) {
        updateGroupData(groupId, {
          members: (chat.members || []).filter(
            (m) => (m._id || m) !== removedUserId,
          ),
          admins: (chat.admins || []).filter(
            (a) => (a._id || a) !== removedUserId,
          ),
        });
      }
    });
  }, [registerMemberRemovedHandler, updateGroupData, chat]);

  useEffect(() => {
    return registerAdminPromotedHandler(({ groupId, userId: promotedId }) => {
      if (chat?._id === groupId) {
        const member = chat.members?.find((m) => (m._id || m) === promotedId);
        if (member && !chat.admins?.some((a) => (a._id || a) === promotedId)) {
          updateGroupData(groupId, {
            admins: [...(chat.admins || []), member],
          });
        }
      }
    });
  }, [registerAdminPromotedHandler, updateGroupData, chat]);

  // ── LAST SEEN TRACKING ────────────────────────────────────────
  useEffect(() => {
    return registerUserOfflineHandler(({ userId, lastSeen }) => {
      setLastSeen(userId, lastSeen);
    });
  }, [registerUserOfflineHandler, setLastSeen]);

  // When otherUser comes online - update subtitle instantly
  useEffect(() => {
    return registerUserOnlineHandler(({ userId: uid }) => {
      // The onlineUsers array in SocketContext already updates - this is just extra reactivity
    });
  }, [registerUserOnlineHandler]);

  // ── TYPING ───────────────────────────────────────────────────
  useEffect(() => {
    const { on, off } = require("../../context/SocketContext");
  }, []);

  useEffect(() => {
    const handleTyping = ({ senderId, username: typeName }) => {
      if (senderId !== user._id) setTypingUser(typeName || senderId);
    };
    const handleStop = ({ senderId }) => {
      if (senderId !== user._id) setTypingUser(null);
    };
    // Use the socket directly for typing since it's per-chat
    const socket = require("../../context/SocketContext");
    // fallback: use on/off from context
    return () => setTypingUser(null);
  }, [chat?._id, user._id]);

  // ── MARK SEEN ON OPEN ─────────────────────────────────────────
  useEffect(() => {
    if (
      chat?._id &&
      chatType === "chat" &&
      messages.length > 0 &&
      otherUser?._id
    ) {
      const hasUnread = messages.some(
        (m) =>
          (m.senderId?._id || m.senderId) !== user._id && m.status !== "seen",
      );
      if (hasUnread) {
        emit("messages_seen_bulk", {
          chatId: chat._id,
          senderId: otherUser._id,
        });
      }
    }
  }, [chat?._id, messages.length]);

  useEffect(() => {
    if (openMenuId) setOpenMenuId(null);
    setTypingUser(null);
  }, [chat?._id]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length, typingUser]);

  useEffect(() => {
    const handler = (e) => {
      if (moreMenuRef.current && !moreMenuRef.current.contains(e.target))
        setShowMoreMenu(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const handleDelete = useCallback(
    async (msgId, deleteFor) => {
      try {
        await api.delete(`/messages/${msgId}`, { data: { deleteFor } });
        deleteMessage(msgId, deleteFor);
        if (deleteFor === "everyone") {
          emit("delete_message", {
            messageId: msgId,
            deleteFor,
            chatId: chat?._id,
            groupId: chat?._id,
          });
        }
      } catch {
        toast.error("Failed to delete");
      }
    },
    [deleteMessage, emit, chat],
  );

  const handleClearChat = async () => {
    try {
      await api.delete(`/messages/clear/${chat._id}`);
      clearAllMessages();
      toast.success("Chat cleared");
    } catch {
      toast.error("Failed");
    }
    setShowClearConfirm(false);
  };

  const handleReply = useCallback((msg) => setReplyTo(msg), [setReplyTo]);
  const handleForward = useCallback(
    (msg) => setForwardMsg(msg),
    [setForwardMsg],
  );
  const handleCall = (type) => {
    if (otherUser) callUser(otherUser, type);
  };

  const handleEditLocal = useCallback(
    (messageId, newText, editedAt) => {
      editMessage(messageId, newText, editedAt);
      emit("edit_message", {
        messageId,
        newText,
        chatId: chat?._id,
        groupId: chat?._id,
      });
    },
    [editMessage, emit, chat],
  );

  const handlePin = useCallback(
    async (messageId, pinned) => {
      try {
        await api.put(`/messages/${messageId}/edit`, {}); // reuse API endpoint

        const response = await fetch(`/api/messages/${messageId}/pin`, {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${localStorage.getItem("chatfar_token")}`,
          },
          body: JSON.stringify({ pinned }),
        });

        togglePinLocal(messageId, pinned);
        emit("pin_message", {
          messageId,
          chatId: chat?._id,
          groupId: chat?._id,
          pinned,
        });
      } catch {
        toast.error("Failed to pin message");
      }
    },
    [togglePinLocal, emit, chat],
  );

  const title = chatType === "chat" ? otherUser?.username : chat?.name;

  const subtitle =
    chatType === "chat"
      ? isOnline
        ? "online"
        : formatLastSeen(otherUser?.lastSeen)
      : `${chat?.members?.length || 0} members`;

  const groupImg = chat?.groupImage || null;

  return (
    <div className="chat-root">
      {/* ── HEADER ─── */}
      <div className="chat-header">
        <button
          onClick={() =>
            chatType === "chat"
              ? setViewingUser(otherUser)
              : setShowGroupInfo(true)
          }
          style={{
            display: "flex",
            alignItems: "center",
            gap: 12,
            flex: 1,
            minWidth: 0,
          }}
        >
          {chatType === "group" && groupImg ? (
            <img
              src={groupImg}
              alt={chat.name}
              style={{
                width: 38,
                height: 38,
                borderRadius: "50%",
                objectFit: "cover",
                flexShrink: 0,
              }}
            />
          ) : (
            <Avatar
              user={
                chatType === "chat"
                  ? otherUser
                  : { username: chat?.name, _id: chat?._id }
              }
              size={38}
              showStatus={chatType === "chat"}
              isOnline={isOnline}
            />
          )}
          <div style={{ minWidth: 0, textAlign: "left" }}>
            <p
              style={{
                color: "var(--text)",
                fontWeight: 600,
                fontSize: 14,
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
              }}
            >
              {title}
            </p>
            <p
              style={{
                color:
                  isOnline && chatType === "chat"
                    ? "var(--accent)"
                    : "var(--text3)",
                fontSize: 12,
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
              }}
            >
              {subtitle}
            </p>
          </div>
        </button>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 4,
            flexShrink: 0,
          }}
        >
          {chatType === "chat" && (
            <>
              <button
                onClick={() => handleCall("audio")}
                className="icon-btn"
                style={{ color: "var(--accent)" }}
                title="Voice call"
              >
                <svg
                  viewBox="0 0 24 24"
                  style={{ width: 20, height: 20 }}
                  fill="currentColor"
                >
                  <path d="M6.62 10.79c1.44 2.83 3.76 5.14 6.59 6.59l2.2-2.2c.27-.27.67-.36 1.02-.24 1.12.37 2.33.57 3.57.57.55 0 1 .45 1 1V20c0 .55-.45 1-1 1-9.39 0-17-7.61-17-17 0-.55.45-1 1-1h3.5c.55 0 1 .45 1 1 0 1.25.2 2.45.57 3.57.11.35.03.74-.25 1.02l-2.2 2.2z" />
                </svg>
              </button>
              <button
                onClick={() => handleCall("video")}
                className="icon-btn"
                style={{ color: "var(--accent)" }}
                title="Video call"
              >
                <svg
                  viewBox="0 0 24 24"
                  style={{ width: 20, height: 20 }}
                  fill="currentColor"
                >
                  <path d="M17 10.5V7c0-.55-.45-1-1-1H4c-.55 0-1 .45-1 1v10c0 .55.45 1 1 1h12c.55 0 1-.45 1-1v-3.5l4 4v-11l-4 4z" />
                </svg>
              </button>
            </>
          )}
          <div style={{ position: "relative" }} ref={moreMenuRef}>
            <button
              className="icon-btn"
              onClick={() => setShowMoreMenu((p) => !p)}
            >
              <svg
                viewBox="0 0 24 24"
                style={{ width: 20, height: 20 }}
                fill="currentColor"
              >
                <path d="M12 8c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zm0 2c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm0 6c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2z" />
              </svg>
            </button>
            {showMoreMenu && (
              <div
                className="absolute right-0 top-full mt-1 rounded-xl overflow-hidden shadow-2xl z-20"
                style={{
                  background: "var(--bg4)",
                  border: "1px solid var(--border2)",
                  minWidth: 160,
                }}
              >
                <button
                  onClick={() => {
                    setShowClearConfirm(true);
                    setShowMoreMenu(false);
                  }}
                  className="w-full px-4 py-2.5 text-left text-sm flex items-center gap-2 hover:bg-white/5"
                  style={{ color: "var(--red)" }}
                >
                  🗑️ Clear Chat
                </button>
                {chatType === "group" && (
                  <button
                    onClick={() => {
                      setShowGroupInfo(true);
                      setShowMoreMenu(false);
                    }}
                    className="w-full px-4 py-2.5 text-left text-sm flex items-center gap-2 hover:bg-white/5"
                    style={{ color: "var(--text)" }}
                  >
                    ℹ️ Group Info
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ── MESSAGES ─── */}
      <div
        className="messages-list"
        onClick={() => openMenuId && setOpenMenuId(null)}
      >
        {loadingMessages ? (
          <MessageSkeletonList />
        ) : messages.length === 0 ? (
          <div
            style={{
              flex: 1,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              paddingTop: 60,
            }}
          >
            <div
              style={{
                width: 48,
                height: 48,
                borderRadius: 14,
                background: "rgba(0,200,154,0.08)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                marginBottom: 12,
              }}
            >
              <svg
                viewBox="0 0 24 24"
                style={{ width: 24, height: 24 }}
                fill="var(--accent)"
              >
                <path d="M18 8h-1V6c0-2.76-2.24-5-5-5S7 3.24 7 6v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2z" />
              </svg>
            </div>
            <p style={{ color: "var(--text3)", fontSize: 13 }}>
              Say hi! All messages are encrypted 🔒
            </p>
          </div>
        ) : (
          messages.map((msg, idx) => {
            const isMine =
              msg.senderId?._id === user._id || msg.senderId === user._id;
            const showSender = chatType === "group" && !isMine && !msg.isSystem;
            const prevMsg = messages[idx - 1];
            const sameSender =
              prevMsg &&
              !prevMsg.isSystem &&
              (prevMsg.senderId?._id || prevMsg.senderId) ===
                (msg.senderId?._id || msg.senderId);
            return (
              <MessageBubble
                key={msg._id}
                message={msg}
                isMine={isMine}
                currentUserId={user._id}
                showSender={showSender && !sameSender}
                isGroup={chatType === "group"}
                onDelete={handleDelete}
                onReply={handleReply}
                onForward={handleForward}
                onAvatarClick={() => !isMine && setViewingUser(msg.senderId)}
                onEditLocal={handleEditLocal}
                onPin={handlePin}
                openMenuId={openMenuId}
                setOpenMenuId={setOpenMenuId}
              />
            );
          })
        )}
        {typingUser && (
          <TypingIndicator name={chatType === "group" ? typingUser : null} />
        )}
        <div ref={bottomRef} />
      </div>

      {/* ── INPUT ─── */}
      <div className="chat-input-bar">
        <ChatInput
          receiverId={chatType === "chat" ? otherUser?._id : undefined}
          chatId={chatType === "chat" ? chat?._id : undefined}
          groupId={chatType === "group" ? chat?._id : undefined}
        />
      </div>

      {/* ── MODALS ─── */}
      {forwardMsg && (
        <ForwardModal
          message={forwardMsg}
          onClose={() => setForwardMsg(null)}
        />
      )}

      {viewingUser && (
        <UserProfileModal
          user={viewingUser}
          chatId={chatType === "chat" ? chat?._id : null}
          onClose={() => setViewingUser(null)}
          onStartCall={chatType === "chat" ? handleCall : null}
        />
      )}

      {showGroupInfo && chatType === "group" && (
        <GroupInfoPanel
          group={chat}
          onClose={() => setShowGroupInfo(false)}
          currentUser={user}
        />
      )}

      {showClearConfirm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center"
          style={{ background: "rgba(0,0,0,0.6)" }}
        >
          <div
            className="rounded-2xl p-6 w-72"
            style={{
              background: "var(--bg2)",
              border: "1px solid var(--border2)",
            }}
          >
            <h3
              className="font-semibold text-base mb-2"
              style={{ color: "var(--text)" }}
            >
              Clear Chat?
            </h3>
            <p className="text-sm mb-5" style={{ color: "var(--text3)" }}>
              All messages will be deleted for you only.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setShowClearConfirm(false)}
                className="flex-1 py-2.5 rounded-xl text-sm"
                style={{ background: "var(--bg4)", color: "var(--text)" }}
              >
                Cancel
              </button>
              <button
                onClick={handleClearChat}
                className="flex-1 py-2.5 rounded-xl text-sm font-semibold"
                style={{ background: "var(--red)", color: "#fff" }}
              >
                Clear
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// Group info panel
const GroupInfoPanel = ({ group, onClose, currentUser }) => {
  const [grp, setGrp] = useState(group);
  const { emit, registerGroupUpdateHandler } = useSocket();
  const { updateGroupData } = useChat();
  const isAdmin = grp.admins?.some(
    (a) => (a._id || a)?.toString() === currentUser._id?.toString(),
  );

  const handleMakeAdmin = async (userId) => {
    try {
      const res = await api.post(`/groups/${grp._id}/admins`, { userId });
      setGrp(res.data.group);
      emit("admin_promoted", {
        groupId: grp._id,
        userId,
        username: res.data.group.members?.find(
          (m) => (m._id || m).toString() === userId,
        )?.username,
      });
      toast.success("Admin promoted");
    } catch {
      toast.error("Failed");
    }
  };

  const handleRemove = async (userId, username) => {
    if (!window.confirm(`Remove ${username}?`)) return;
    try {
      await api.delete(`/groups/${grp._id}/members/${userId}`);
      setGrp((g) => ({
        ...g,
        members: g.members.filter((m) => (m._id || m)?.toString() !== userId),
      }));
      updateGroupData(grp._id, {
        members: grp.members.filter((m) => (m._id || m)?.toString() !== userId),
      });
      emit("member_removed", {
        groupId: grp._id,
        removedUserId: userId,
        removedByUsername: currentUser.username,
        removedUsername: username,
      });
      toast.success("Member removed");
    } catch {
      toast.error("Failed");
    }
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-end"
      style={{ background: "rgba(0,0,0,0.5)" }}
      onClick={onClose}
    >
      <div
        className="h-full w-80 overflow-y-auto"
        style={{
          background: "var(--bg2)",
          borderLeft: "1px solid var(--border)",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="flex items-center gap-3 p-4 sticky top-0"
          style={{
            background: "var(--bg2)",
            borderBottom: "1px solid var(--border)",
          }}
        >
          <button onClick={onClose} className="icon-btn">
            <svg
              viewBox="0 0 24 24"
              style={{ width: 20, height: 20 }}
              fill="currentColor"
            >
              <path d="M19 11H7.83l4.88-4.88c.39-.39.39-1.03 0-1.42-.39-.39-1.02-.39-1.41 0l-6.59 6.59c-.39.39-.39 1.02 0 1.41l6.59 6.59c.39.39 1.02.39 1.41 0 .39-.39.39-1.02 0-1.41L7.83 13H19c.55 0 1-.45 1-1s-.45-1-1-1z" />
            </svg>
          </button>
          <span className="font-semibold" style={{ color: "var(--text)" }}>
            Group Info
          </span>
        </div>
        <div className="p-4">
          <p
            className="font-bold text-lg mb-1"
            style={{ color: "var(--text)" }}
          >
            {grp.name}
          </p>
          {grp.description && (
            <p className="text-sm mb-2" style={{ color: "var(--text3)" }}>
              {grp.description}
            </p>
          )}
          <p className="text-sm mb-4" style={{ color: "var(--text3)" }}>
            {grp.members?.length} members
          </p>
          <p
            className="text-xs font-semibold uppercase mb-2"
            style={{ color: "var(--text3)" }}
          >
            Members
          </p>
          {grp.members?.map((m) => {
            const uid = (m._id || m)?.toString();
            const uname = m.username || uid;
            const memberIsAdmin = grp.admins?.some(
              (a) => (a._id || a)?.toString() === uid,
            );
            return (
              <div key={uid} className="flex items-center gap-3 py-2">
                <Avatar user={m} size={36} />
                <div className="flex-1 min-w-0">
                  <p
                    className="text-sm font-medium truncate"
                    style={{ color: "var(--text)" }}
                  >
                    {uname}
                  </p>
                  {memberIsAdmin && (
                    <p className="text-xs" style={{ color: "var(--accent)" }}>
                      Admin
                    </p>
                  )}
                </div>
                {isAdmin && uid !== currentUser._id?.toString() && (
                  <div className="flex gap-1">
                    {!memberIsAdmin && (
                      <button
                        onClick={() => handleMakeAdmin(uid)}
                        className="text-xs px-2 py-1 rounded-lg"
                        style={{
                          background: "rgba(0,200,154,0.1)",
                          color: "var(--accent)",
                        }}
                      >
                        Admin
                      </button>
                    )}
                    <button
                      onClick={() => handleRemove(uid, uname)}
                      className="text-xs px-2 py-1 rounded-lg"
                      style={{
                        background: "rgba(255,59,48,0.1)",
                        color: "var(--red)",
                      }}
                    >
                      Remove
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default ChatWindow;
