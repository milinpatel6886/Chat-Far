import React, { useState, useRef, useEffect, useCallback } from "react";
import toast from "react-hot-toast";
import api from "../../utils/api";
import { useSocket } from "../../context/SocketContext";
import { useChat } from "../../context/ChatContext";
import { useAuth } from "../../context/AuthContext";
import Picker from "@emoji-mart/react";
import data from "@emoji-mart/data";

const ChatInput = ({ receiverId, chatId, groupId }) => {
  const { emit, on, off } = useSocket();
  const { addMessage, replyTo, setReplyTo, updateChatLastMessage, sendingMessage, setSendingMessage } = useChat();
  const { user } = useAuth();
  const [text, setText] = useState("");
  const [typing, setTyping] = useState(false);
  const [showEmoji, setShowEmoji] = useState(false);
  const [recording, setRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [typingUsers, setTypingUsers] = useState([]); // for group typing display in input hint
  const fileRef = useRef();
  const typingTimer = useRef();
  const inputRef = useRef();
  const mediaRecorderRef = useRef();
  const audioChunksRef = useRef([]);
  const recordingTimerRef = useRef();
  const emojiRef = useRef();

  // Listen for typing in this specific chat
  useEffect(() => {
    const handleTyping = ({ senderId, username, chatId: tChatId, groupId: tGroupId }) => {
      const relevant = chatId ? tChatId === chatId : tGroupId === groupId;
      if (!relevant || senderId === user._id) return;
      setTypingUsers(prev => {
        if (prev.find(u => u.id === senderId)) return prev;
        return [...prev, { id: senderId, name: username }];
      });
    };
    const handleStop = ({ senderId }) => {
      setTypingUsers(prev => prev.filter(u => u.id !== senderId));
    };
    on("typing",      handleTyping);
    on("stop_typing", handleStop);
    return () => { off("typing", handleTyping); off("stop_typing", handleStop); };
  }, [on, off, chatId, groupId, user._id]);

  useEffect(() => {
    const handler = (e) => {
      if (emojiRef.current && !emojiRef.current.contains(e.target)) setShowEmoji(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const handleTyping = useCallback((val) => {
    setText(val);
    if (!typing) {
      setTyping(true);
      emit("typing", { receiverId, chatId, groupId });
    }
    clearTimeout(typingTimer.current);
    typingTimer.current = setTimeout(() => {
      setTyping(false);
      emit("stop_typing", { receiverId, chatId, groupId });
    }, 1500);
  }, [typing, emit, receiverId, chatId, groupId]);

  const sendMsg = useCallback(async (e, overrideFile, isVoice = false) => {
    e?.preventDefault();
    const trimmed = text.trim();
    const file = overrideFile || fileRef.current?.files?.[0];
    if (!trimmed && !file) return;
    if (sendingMessage) return;

    setSendingMessage(true);
    clearTimeout(typingTimer.current);
    emit("stop_typing", { receiverId, chatId, groupId });

    try {
      const formData = new FormData();
      if (trimmed)  formData.append("text", trimmed);
      if (chatId)   formData.append("chatId", chatId);
      if (groupId)  formData.append("groupId", groupId);
      if (receiverId) formData.append("receiverId", receiverId);
      if (file)     formData.append("media", file);
      if (isVoice)  formData.append("isVoice", "true");
      if (replyTo)  formData.append("replyTo", replyTo._id);

      const res = await api.post("/messages", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      const msg = res.data.message;
      addMessage(msg);
      updateChatLastMessage(chatId || groupId, msg);
      // Broadcast to recipients
      emit("broadcast_message", { receiverId, groupId, message: msg });

      setText("");
      setReplyTo(null);
      if (fileRef.current) fileRef.current.value = "";
      inputRef.current?.focus();
    } catch { toast.error("Failed to send message"); }
    finally { setSendingMessage(false); }
  }, [text, sendingMessage, setSendingMessage, emit, receiverId, chatId, groupId, replyTo, addMessage, updateChatLastMessage, setReplyTo]);

  const handleKey = (e) => {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendMsg(); }
  };

  const handleFile = () => {
    const file = fileRef.current?.files?.[0];
    if (!file) return;
    if (file.size > 50 * 1024 * 1024) { toast.error("File too large (max 50MB)"); return; }
    sendMsg(null, file);
  };

  const onEmojiSelect = (emoji) => {
    setText(prev => prev + emoji.native);
    inputRef.current?.focus();
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];
      mediaRecorder.ondataavailable = (e) => audioChunksRef.current.push(e.data);
      mediaRecorder.onstop = () => {
        stream.getTracks().forEach(t => t.stop());
        const blob = new Blob(audioChunksRef.current, { type: "audio/webm" });
        if (blob.size < 500) return;
        sendMsg(null, new File([blob], `voice-${Date.now()}.webm`, { type: "audio/webm" }), true);
      };
      mediaRecorder.start();
      setRecording(true);
      setRecordingTime(0);
      recordingTimerRef.current = setInterval(() => setRecordingTime(t => t + 1), 1000);
    } catch { toast.error("Microphone access denied"); }
  };

  const stopRecording = () => {
    clearInterval(recordingTimerRef.current);
    mediaRecorderRef.current?.stop();
    setRecording(false);
    setRecordingTime(0);
  };

  const cancelRecording = () => {
    clearInterval(recordingTimerRef.current);
    if (mediaRecorderRef.current?.state !== "inactive") {
      mediaRecorderRef.current.ondataavailable = null;
      mediaRecorderRef.current.onstop = null;
      mediaRecorderRef.current.stop();
      mediaRecorderRef.current.stream?.getTracks().forEach(t => t.stop());
    }
    audioChunksRef.current = [];
    setRecording(false);
    setRecordingTime(0);
  };

  const fmt = (s) => `${Math.floor(s / 60).toString().padStart(2, "0")}:${(s % 60).toString().padStart(2, "0")}`;

  if (recording) {
    return (
      <div className="flex items-center gap-3 px-4 py-3">
        <button onClick={cancelRecording} className="icon-btn" style={{ color: "var(--red)" }}>
          <svg viewBox="0 0 24 24" className="w-5 h-5" fill="currentColor">
            <path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z" />
          </svg>
        </button>
        <div className="flex-1 flex items-center gap-2">
          <div className="w-2 h-2 rounded-full animate-pulse" style={{ background: "var(--red)" }} />
          <span className="text-sm font-mono" style={{ color: "var(--accent)" }}>{fmt(recordingTime)}</span>
          <div className="flex-1 flex items-end gap-0.5" style={{ height: 24 }}>
            {[...Array(24)].map((_, i) => (
              <div key={i} className="animate-pulse rounded-full" style={{ width: 3, flex: 1,
                height: `${14 + Math.abs(Math.sin(i * 0.7)) * 10}px`,
                background: "var(--accent)", opacity: 0.7, animationDelay: `${i * 40}ms` }} />
            ))}
          </div>
        </div>
        <button onClick={stopRecording} className="send-btn">
          <svg viewBox="0 0 24 24" fill="#000" style={{ width: 20, height: 20 }}>
            <path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z" />
          </svg>
        </button>
      </div>
    );
  }

  return (
    <div className="relative">
      {/* Emoji picker */}
      {showEmoji && (
        <div ref={emojiRef} style={{ position: "absolute", bottom: "100%", left: 0, zIndex: 30, marginBottom: 4 }}>
          <Picker data={data} onEmojiSelect={onEmojiSelect} theme="dark"
            previewPosition="none" skinTonePosition="none" set="native" perLine={8} />
        </div>
      )}

      {/* Reply bar */}
      {replyTo && (
        <div className="flex items-center gap-3 px-4 py-2"
          style={{ borderLeft: "3px solid var(--accent)", background: "rgba(0,200,154,0.06)", borderTop: "1px solid var(--border)" }}>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-semibold" style={{ color: "var(--accent)" }}>
              Replying to {replyTo.senderId?.username || "message"}
            </p>
            <p className="text-xs truncate" style={{ color: "var(--text3)" }}>
              {replyTo.media?.type ? `📎 ${replyTo.media.type}` : replyTo.text}
            </p>
          </div>
          <button onClick={() => setReplyTo(null)} className="icon-btn flex-shrink-0">
            <svg viewBox="0 0 24 24" className="w-4 h-4" fill="var(--text3)">
              <path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z" />
            </svg>
          </button>
        </div>
      )}

      <div className="flex items-end gap-2 px-3 py-2.5">
        {/* Emoji toggle */}
        <button className="icon-btn flex-shrink-0" onClick={() => setShowEmoji(p => !p)}
          style={{ color: showEmoji ? "var(--accent)" : "var(--text3)" }}>
          <svg viewBox="0 0 24 24" className="w-5 h-5" fill="currentColor">
            <path d="M11.99 2C6.47 2 2 6.48 2 12s4.47 10 9.99 10C17.52 22 22 17.52 22 12S17.52 2 11.99 2zM12 20c-4.42 0-8-3.58-8-8s3.58-8 8-8 8 3.58 8 8-3.58 8-8 8zm3.5-9c.83 0 1.5-.67 1.5-1.5S16.33 8 15.5 8 14 8.67 14 9.5s.67 1.5 1.5 1.5zm-7 0c.83 0 1.5-.67 1.5-1.5S9.33 8 8.5 8 7 8.67 7 9.5 7.67 11 8.5 11zm3.5 6.5c2.33 0 4.31-1.46 5.11-3.5H6.89c.8 2.04 2.78 3.5 5.11 3.5z" />
          </svg>
        </button>

        {/* File attach */}
        <input ref={fileRef} type="file" className="hidden" onChange={handleFile}
          accept="image/*,video/*,audio/*,.pdf,.doc,.docx,.txt" />
        <button className="icon-btn flex-shrink-0" onClick={() => fileRef.current?.click()}
          disabled={sendingMessage}>
          <svg viewBox="0 0 24 24" className="w-5 h-5" fill="currentColor">
            <path d="M16.5 6v11.5c0 2.21-1.79 4-4 4s-4-1.79-4-4V5c0-1.38 1.12-2.5 2.5-2.5s2.5 1.12 2.5 2.5v10.5c0 .55-.45 1-1 1s-1-.45-1-1V6H10v9.5c0 1.38 1.12 2.5 2.5 2.5s2.5-1.12 2.5-2.5V5c0-2.21-1.79-4-4-4S7 2.79 7 5v12.5c0 3.04 2.46 5.5 5.5 5.5s5.5-2.46 5.5-5.5V6h-1.5z" />
          </svg>
        </button>

        {/* Text area */}
        <div className="flex-1 rounded-2xl flex items-end px-3 py-2"
          style={{ background: "var(--bg4)", border: "1px solid var(--border)" }}>
          <textarea
            ref={inputRef}
            value={text}
            onChange={e => handleTyping(e.target.value)}
            onKeyDown={handleKey}
            placeholder={sendingMessage ? "Sending…" : "Message…"}
            disabled={sendingMessage}
            rows={1}
            className="flex-1 bg-transparent outline-none resize-none text-sm leading-relaxed"
            style={{ color: "var(--text)", maxHeight: 120, fontFamily: "var(--font)", opacity: sendingMessage ? 0.6 : 1 }}
            onInput={e => { e.target.style.height = "auto"; e.target.style.height = Math.min(e.target.scrollHeight, 120) + "px"; }}
          />
        </div>

        {/* Voice / Send */}
        {!text.trim() ? (
          <button className="icon-btn flex-shrink-0" onMouseDown={startRecording}
            style={{ color: "var(--accent)" }} disabled={sendingMessage}>
            <svg viewBox="0 0 24 24" className="w-5 h-5" fill="currentColor">
              <path d="M12 14c1.66 0 2.99-1.34 2.99-3L15 5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3zm5.3-3c0 3-2.54 5.1-5.3 5.1S6.7 14 6.7 11H5c0 3.41 2.72 6.23 6 6.72V21h2v-3.28c3.28-.48 6-3.3 6-6.72h-1.7z" />
            </svg>
          </button>
        ) : (
          <button onClick={sendMsg} disabled={sendingMessage}
            className="send-btn flex-shrink-0"
            style={{ opacity: sendingMessage ? 0.5 : 1, transition: "all 0.2s" }}>
            {sendingMessage ? (
              <svg viewBox="0 0 24 24" style={{ width: 18, height: 18, animation: "spin 1s linear infinite" }} fill="#000">
                <path d="M12 4V2C6.48 2 2 6.48 2 12h2c0-4.42 3.58-8 8-8z" />
              </svg>
            ) : (
              <svg viewBox="0 0 24 24" fill="#000" style={{ width: 20, height: 20 }}>
                <path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z" />
              </svg>
            )}
          </button>
        )}
      </div>
    </div>
  );
};

export default ChatInput;
