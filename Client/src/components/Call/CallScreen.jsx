import React, { useState, useEffect, useRef } from "react";
import { useCall } from "../../context/CallContext";
import { useSocket } from "../../context/SocketContext";
import useWebRTC from "../../hooks/useWebRTC";
import Avatar from "../UI/Avatar";

const CallScreen = () => {
  const { incomingCall, activeCall, endCallState, minimized, setMinimized, addIncomingCallLog } = useCall();
  const { emit, on, off, callStatus, setCallStatus } = useSocket();
  const { answerCall, rejectCall, endCall, toggleMute, toggleVideo, localVideoRef, remoteVideoRef } = useWebRTC();
  const [muted,    setMuted]    = useState(false);
  const [videoOff, setVideoOff] = useState(false);
  const [seconds,  setSeconds]  = useState(0);
  const [sharing,  setSharing]  = useState(false);
  const [screenStream, setScreenStream] = useState(null);
  const timerRef = useRef(null);

  useEffect(() => {
    if (activeCall) {
      timerRef.current = setInterval(() => setSeconds(s => s + 1), 1000);
    } else {
      clearInterval(timerRef.current);
      setSeconds(0);
    }
    return () => clearInterval(timerRef.current);
  }, [activeCall]);

  const fmt = (s) => `${Math.floor(s/60).toString().padStart(2,"0")}:${(s%60).toString().padStart(2,"0")}`;

  const handleMute    = () => { const v = toggleMute();  setMuted(v); };
  const handleVideo   = () => { const v = toggleVideo(); setVideoOff(v); };
  const handleEnd = () => {
    if (sharing) stopScreenShare();
    if (activeCall) endCall(activeCall.user?._id);
    else endCallState();
    setCallStatus(null);
  };

  const startScreenShare = async () => {
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({ video: true });
      setScreenStream(stream); setSharing(true);
      emit("screen_share_start", { to: activeCall?.user?._id });
      stream.getVideoTracks()[0].onended = stopScreenShare;
    } catch {}
  };
  const stopScreenShare = () => {
    screenStream?.getTracks().forEach(t => t.stop());
    setScreenStream(null); setSharing(false);
    emit("screen_share_stop", { to: activeCall?.user?._id });
  };

  const statusLabel = () => {
    if (callStatus === "calling")  return "Calling…";
    if (callStatus === "ringing")  return "Ringing…";
    if (callStatus === "answered") return "Connected";
    if (activeCall) return fmt(seconds);
    return "Connecting…";
  };

  if (!incomingCall && !activeCall) return null;

  // Minimized floating bubble
  if (minimized && activeCall) {
    return (
      <div
        className="fixed z-50 flex flex-col items-center gap-2 p-3 rounded-2xl shadow-2xl cursor-pointer"
        style={{ bottom: 80, right: 16, background: "var(--bg2)", border: "1px solid var(--border2)", minWidth: 120 }}
        onClick={() => setMinimized(false)}
      >
        {activeCall.type === "video" && (
          <video ref={remoteVideoRef} autoPlay playsInline
            className="rounded-xl object-cover" style={{ width: 100, height: 70 }} />
        )}
        <div className="flex items-center gap-2">
          <Avatar user={activeCall.user} size={28} />
          <p className="text-xs font-medium" style={{ color: "var(--text)" }}>{activeCall.user?.username}</p>
        </div>
        <p className="text-xs font-mono" style={{ color: "var(--accent)" }}>{fmt(seconds)}</p>
        <button onClick={e => { e.stopPropagation(); handleEnd(); }}
          className="w-8 h-8 rounded-full flex items-center justify-center"
          style={{ background: "var(--red)" }}>
          <svg viewBox="0 0 24 24" style={{ width: 14, height: 14 }} fill="white">
            <path d="M20.01 15.38c-1.23 0-2.42-.2-3.53-.56-.35-.12-.74-.03-1.01.24l-1.57 1.97c-2.83-1.35-5.48-3.9-6.89-6.83l1.95-1.66c.27-.28.35-.67.24-1.02-.37-1.11-.56-2.3-.56-3.53 0-.54-.45-.99-.99-.99H4.19C3.65 3 3 3.24 3 3.99 3 13.28 10.73 21 20.01 21c.71 0 .99-.63.99-1.18v-3.45c0-.54-.45-.99-.99-.99z"/>
          </svg>
        </button>
      </div>
    );
  }

  const Btn = ({ onClick, bg, children, label, small }) => (
    <button onClick={onClick} className="flex flex-col items-center gap-1" title={label}>
      <div className={`${small ? "w-10 h-10" : "w-12 h-12"} rounded-full flex items-center justify-center transition-opacity hover:opacity-80`}
        style={{ background: bg }}>
        {children}
      </div>
      {label && <span className="text-xs" style={{ color: "var(--text3)" }}>{label}</span>}
    </button>
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center"
      style={{ background: "rgba(0,0,0,0.9)", backdropFilter: "blur(24px)" }}>
      <div className="w-80 sm:w-96 rounded-3xl overflow-hidden"
        style={{ background: "var(--bg2)", border: "1px solid var(--border2)" }}>

        {/* Video area */}
        {activeCall?.type === "video" && (
          <div className="relative w-full bg-black" style={{ height: 240 }}>
            {sharing && screenStream
              ? <video ref={r => { if (r) r.srcObject = screenStream; }} autoPlay muted
                  className="absolute inset-0 w-full h-full object-contain" />
              : <video ref={remoteVideoRef} autoPlay playsInline
                  className="absolute inset-0 w-full h-full object-cover" />}
            <video ref={localVideoRef} autoPlay playsInline muted
              className="absolute bottom-2 right-2 rounded-xl object-cover"
              style={{ width: 80, height: 60, display: videoOff ? "none" : "block" }} />
          </div>
        )}

        <div className="p-6 text-center">
          {/* INCOMING CALL */}
          {incomingCall && !activeCall && (
            <>
              <p className="text-xs mb-3" style={{ color: "var(--text3)" }}>
                Incoming {incomingCall.callType === "video" ? "📹 video" : "📞 voice"} call
              </p>
              <div className="relative w-20 h-20 mx-auto mb-4">
                <div className="call-pulse absolute inset-0 rounded-full"
                  style={{ border: "1.5px solid rgba(0,200,154,0.3)" }} />
                <div className="call-pulse-2 absolute inset-0 rounded-full"
                  style={{ border: "1px solid rgba(0,200,154,0.15)", transform: "scale(1.2)" }} />
                <div className="w-20 h-20 rounded-full overflow-hidden">
                  <Avatar user={incomingCall.fromUser} size={80} />
                </div>
              </div>
              <h2 className="text-xl font-semibold mb-1" style={{ color: "var(--text)" }}>
                {incomingCall.fromUser?.username}
              </h2>
              <p className="text-sm mb-8" style={{ color: "var(--text3)" }}>
                Incoming {incomingCall.callType || "voice"} call…
              </p>
              <div className="flex justify-center gap-10">
                <Btn onClick={() => { addIncomingCallLog(incomingCall, "declined"); rejectCall(incomingCall.from, incomingCall); }}
                  bg="rgba(255,59,48,0.9)" label="Decline">
                  <svg viewBox="0 0 24 24" style={{ width: 22, height: 22 }} fill="white">
                    <path d="M20.01 15.38c-1.23 0-2.42-.2-3.53-.56-.35-.12-.74-.03-1.01.24l-1.57 1.97c-2.83-1.35-5.48-3.9-6.89-6.83l1.95-1.66c.27-.28.35-.67.24-1.02-.37-1.11-.56-2.3-.56-3.53 0-.54-.45-.99-.99-.99H4.19C3.65 3 3 3.24 3 3.99 3 13.28 10.73 21 20.01 21c.71 0 .99-.63.99-1.18v-3.45c0-.54-.45-.99-.99-.99z"/>
                  </svg>
                </Btn>
                <Btn onClick={() => answerCall(incomingCall)} bg="rgba(0,200,154,0.9)" label="Accept">
                  <svg viewBox="0 0 24 24" style={{ width: 22, height: 22 }} fill="white">
                    <path d="M6.62 10.79c1.44 2.83 3.76 5.14 6.59 6.59l2.2-2.2c.27-.27.67-.36 1.02-.24 1.12.37 2.33.57 3.57.57.55 0 1 .45 1 1V20c0 .55-.45 1-1 1-9.39 0-17-7.61-17-17 0-.55.45-1 1-1h3.5c.55 0 1 .45 1 1 0 1.25.2 2.45.57 3.57.11.35.03.74-.25 1.02l-2.2 2.2z"/>
                  </svg>
                </Btn>
              </div>
            </>
          )}

          {/* ACTIVE CALL */}
          {activeCall && (
            <>
              <Avatar user={activeCall.user} size={64} />
              <h2 className="text-lg font-semibold mt-3 mb-1" style={{ color: "var(--text)" }}>
                {activeCall.user?.username}
              </h2>
              <p className="text-sm mb-5 font-mono" style={{ color: "var(--accent)" }}>{statusLabel()}</p>
              <div className="flex justify-center gap-3 flex-wrap">
                <Btn onClick={handleMute} bg={muted ? "rgba(255,59,48,0.15)" : "rgba(255,255,255,0.08)"} label={muted?"Unmute":"Mute"}>
                  <svg viewBox="0 0 24 24" style={{ width: 20, height: 20 }} fill={muted ? "var(--red)" : "white"}>
                    {muted
                      ? <path d="M19 11h-1.7c0 .74-.16 1.43-.43 2.05l1.23 1.23c.56-.98.9-2.09.9-3.28zm-4.02.17c0-.06.02-.11.02-.17V5c0-1.66-1.34-3-3-3S9 3.34 9 5v.18l5.98 5.99zM4.27 3L3 4.27l6.01 6.01V11c0 1.66 1.33 3 2.99 3 .22 0 .44-.03.65-.08l1.66 1.66c-.71.33-1.5.52-2.31.52-2.76 0-5.3-2.1-5.3-5.1H5c0 3.41 2.72 6.23 6 6.72V21h2v-3.28c.91-.13 1.77-.45 2.54-.9L19.73 21 21 19.73 4.27 3z"/>
                      : <path d="M12 14c1.66 0 3-1.34 3-3V5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3zm5.3-3c0 3-2.54 5.1-5.3 5.1S6.7 14 6.7 11H5c0 3.41 2.72 6.23 6 6.72V21h2v-3.28c3.28-.48 6-3.3 6-6.72h-1.7z"/>}
                  </svg>
                </Btn>
                {activeCall.type === "video" && (
                  <>
                    <Btn onClick={handleVideo} bg={videoOff ? "rgba(255,59,48,0.15)" : "rgba(255,255,255,0.08)"} label={videoOff?"Cam On":"Cam Off"}>
                      <svg viewBox="0 0 24 24" style={{ width: 20, height: 20 }} fill={videoOff ? "var(--red)" : "white"}>
                        {videoOff
                          ? <path d="M21 6.5l-4-4-15 15 4 4 1.5-1.5L9.37 18H18c1.1 0 2-.9 2-2v-9.63L21 8V6.5z"/>
                          : <path d="M17 10.5V7c0-.55-.45-1-1-1H4c-.55 0-1 .45-1 1v10c0 .55.45 1 1 1h12c.55 0 1-.45 1-1v-3.5l4 4v-11l-4 4z"/>}
                      </svg>
                    </Btn>
                    <Btn onClick={sharing ? stopScreenShare : startScreenShare}
                      bg={sharing ? "rgba(0,200,154,0.2)" : "rgba(255,255,255,0.08)"}
                      label={sharing ? "Stop" : "Screen"}>
                      <svg viewBox="0 0 24 24" style={{ width: 20, height: 20 }} fill={sharing ? "var(--accent)" : "white"}>
                        <path d="M20 18c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2H4c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2H0v2h24v-2h-4z"/>
                      </svg>
                    </Btn>
                  </>
                )}
                {/* Minimize button */}
                <Btn onClick={() => setMinimized(true)} bg="rgba(255,255,255,0.08)" label="Minimize">
                  <svg viewBox="0 0 24 24" style={{ width: 20, height: 20 }} fill="white">
                    <path d="M19 13H5v-2h14v2z"/>
                  </svg>
                </Btn>
                <Btn onClick={handleEnd} bg="rgba(255,59,48,0.9)" label="End">
                  <svg viewBox="0 0 24 24" style={{ width: 20, height: 20 }} fill="white">
                    <path d="M20.01 15.38c-1.23 0-2.42-.2-3.53-.56-.35-.12-.74-.03-1.01.24l-1.57 1.97c-2.83-1.35-5.48-3.9-6.89-6.83l1.95-1.66c.27-.28.35-.67.24-1.02-.37-1.11-.56-2.3-.56-3.53 0-.54-.45-.99-.99-.99H4.19C3.65 3 3 3.24 3 3.99 3 13.28 10.73 21 20.01 21c.71 0 .99-.63.99-1.18v-3.45c0-.54-.45-.99-.99-.99z"/>
                  </svg>
                </Btn>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default CallScreen;
