import React, { createContext, useContext, useState, useCallback, useEffect } from "react";
import api from "../utils/api";

const ChatContext = createContext();

export const ChatProvider = ({ children }) => {
  const [chats, setChats]           = useState([]);
  const [groups, setGroups]         = useState([]);
  const [loadingChats, setLoadingChats]   = useState(false);
  const [loadingGroups, setLoadingGroups] = useState(false);
  const [activeChat, setActiveChat] = useState(null);
  const [messages, setMessages]     = useState([]);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [sendingMessage, setSendingMessage]   = useState(false);
  const [replyTo, setReplyTo]       = useState(null);
  const [forwardMsg, setForwardMsg] = useState(null);
  const [unreadCounts, setUnreadCounts] = useState({});
  const [lastSeenTimes, setLastSeenTimes] = useState({});
  const [isOnlineStatus, setIsOnlineStatus] = useState(navigator.onLine); // navigator-based

  // Track navigator.onLine
  useEffect(() => {
    const setOnline  = () => setIsOnlineStatus(true);
    const setOffline = () => setIsOnlineStatus(false);
    window.addEventListener("online",  setOnline);
    window.addEventListener("offline", setOffline);
    return () => { window.removeEventListener("online", setOnline); window.removeEventListener("offline", setOffline); };
  }, []);

  const fetchChats = useCallback(async () => {
    setLoadingChats(true);
    try { const res = await api.get("/chats"); setChats(res.data.chats); }
    catch {} finally { setLoadingChats(false); }
  }, []);

  const fetchGroups = useCallback(async () => {
    setLoadingGroups(true);
    try { const res = await api.get("/groups"); setGroups(res.data.groups); }
    catch {} finally { setLoadingGroups(false); }
  }, []);

  const openChat = useCallback(async (chat, type = "chat") => {
    setActiveChat({ type, data: chat });
    setMessages([]);
    setLoadingMessages(true);
    setUnreadCounts(prev => ({ ...prev, [chat._id]: 0 }));
    try {
      const res = type === "chat"
        ? await api.get(`/chats/${chat._id}/messages`)
        : await api.get(`/groups/${chat._id}/messages`);
      setMessages(res.data.messages);
    } catch { setMessages([]); }
    finally { setLoadingMessages(false); }
  }, []);

  const addMessage = useCallback((msg) => {
    setMessages(prev => prev.find(m => m._id === msg._id) ? prev : [...prev, msg]);
  }, []);

  const incrementUnread = useCallback((chatId) =>
    setUnreadCounts(prev => ({ ...prev, [chatId]: (prev[chatId] || 0) + 1 })), []);

  const clearUnread = useCallback((chatId) =>
    setUnreadCounts(prev => ({ ...prev, [chatId]: 0 })), []);

  const updateMessageStatus = useCallback((messageId, status, extra = {}) => {
    setMessages(prev => prev.map(m => m._id === messageId ? { ...m, status, ...extra } : m));
  }, []);

  const updateMessagesBulk = useCallback((messageIds, status, extra = {}) => {
    const idSet = new Set(messageIds);
    setMessages(prev => prev.map(m => idSet.has(m._id?.toString()) ? { ...m, status, ...extra } : m));
  }, []);

  const updateDeliveredBulk = useCallback((items) => {
    const ids = new Set(items.map(i => i.messageId));
    setMessages(prev => prev.map(m => ids.has(m._id?.toString()) ? { ...m, status: "delivered" } : m));
  }, []);

  const deleteMessageLocal = useCallback((messageId, deleteFor) => {
    if (deleteFor === "everyone") {
      setMessages(prev => prev.map(m => m._id === messageId
        ? { ...m, isDeletedForEveryone: true, text: "This message was deleted" } : m));
    } else {
      setMessages(prev => prev.filter(m => m._id !== messageId));
    }
  }, []);

  const editMessageLocal = useCallback((messageId, newText, editedAt) => {
    setMessages(prev => prev.map(m => m._id === messageId ? { ...m, text: newText, editedAt } : m));
  }, []);

  const togglePinLocal = useCallback((messageId, isPinned) => {
    setMessages(prev => prev.map(m => m._id === messageId ? { ...m, isPinned } : m));
  }, []);

  const clearAllMessages = useCallback(() => setMessages([]), []);

  const updateChatLastMessage = useCallback((chatId, message) => {
    setChats(prev => prev.map(c =>
      c._id === chatId ? { ...c, lastMessage: message, updatedAt: new Date() } : c
    ).sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt)));
    setGroups(prev => prev.map(g =>
      g._id === chatId ? { ...g, lastMessage: message, updatedAt: new Date() } : g
    ).sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt)));
  }, []);

  const updateGroupData = useCallback((groupId, updates) => {
    setGroups(prev => prev.map(g => g._id === groupId ? { ...g, ...updates } : g));
    setActiveChat(prev => {
      if (prev?.type === "group" && prev?.data?._id === groupId)
        return { ...prev, data: { ...prev.data, ...updates } };
      return prev;
    });
  }, []);

  const setLastSeen = useCallback((userId, lastSeen) =>
    setLastSeenTimes(prev => ({ ...prev, [userId]: lastSeen })), []);

  return (
    <ChatContext.Provider value={{
      chats, setChats, fetchChats, loadingChats,
      groups, setGroups, fetchGroups, loadingGroups,
      activeChat, setActiveChat, openChat,
      messages, setMessages, addMessage,
      updateMessageStatus, updateMessagesBulk, updateDeliveredBulk,
      deleteMessage: deleteMessageLocal, editMessage: editMessageLocal,
      togglePinLocal, clearAllMessages, updateChatLastMessage, updateGroupData,
      loadingMessages, sendingMessage, setSendingMessage,
      replyTo, setReplyTo, forwardMsg, setForwardMsg,
      unreadCounts, incrementUnread, clearUnread,
      lastSeenTimes, setLastSeen,
      isOnlineStatus,
    }}>
      {children}
    </ChatContext.Provider>
  );
};

export const useChat = () => useContext(ChatContext);
