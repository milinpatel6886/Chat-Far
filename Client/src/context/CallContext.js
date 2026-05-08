import React, { createContext, useContext, useState, useRef, useCallback } from "react";

const CallContext = createContext();

export const CallProvider = ({ children }) => {
  const [incomingCall, setIncomingCall] = useState(null);
  const [activeCall, setActiveCall]     = useState(null);
  const [minimized, setMinimized]       = useState(false);
  // callLogs: [{ id, type, callType, with: {_id, username, avatar}, startedAt, endedAt, duration, status }]
  const [callLogs, setCallLogs]         = useState([]);
  const peerRef       = useRef(null);
  const localStreamRef = useRef(null);
  const callStartRef  = useRef(null);

  const setIncoming = useCallback((data) => setIncomingCall(data), []);
  const clearIncoming = useCallback(() => setIncomingCall(null), []);

  const startCall = useCallback((user, type, stream) => {
    setActiveCall({ user, type, stream });
    setIncomingCall(null);
    setMinimized(false);
    callStartRef.current = Date.now();
  }, []);

  const addCallLog = useCallback((log) => {
    setCallLogs(prev => [log, ...prev.slice(0, 99)]); // keep last 100
  }, []);

  const endCallState = useCallback(() => {
    if (activeCall && callStartRef.current) {
      const duration = Math.floor((Date.now() - callStartRef.current) / 1000);
      addCallLog({
        id: Date.now(),
        callType: activeCall.type,
        with: activeCall.user,
        startedAt: new Date(callStartRef.current),
        endedAt: new Date(),
        duration,
        status: duration < 3 ? "cancelled" : "completed",
        direction: "outgoing",
      });
    }
    setActiveCall(null);
    setIncomingCall(null);
    setMinimized(false);
    callStartRef.current = null;
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach(t => t.stop());
      localStreamRef.current = null;
    }
    if (peerRef.current) { peerRef.current.destroy(); peerRef.current = null; }
  }, [activeCall, addCallLog]);

  const addIncomingCallLog = useCallback((callData, status) => {
    addCallLog({
      id: Date.now(),
      callType: callData.callType,
      with: callData.fromUser,
      startedAt: new Date(),
      endedAt: new Date(),
      duration: 0,
      status,
      direction: "incoming",
    });
  }, [addCallLog]);

  return (
    <CallContext.Provider value={{
      incomingCall, activeCall, minimized, setMinimized,
      callLogs, addCallLog, addIncomingCallLog,
      peerRef, localStreamRef,
      setIncoming, clearIncoming, startCall, endCallState,
    }}>
      {children}
    </CallContext.Provider>
  );
};

export const useCall = () => useContext(CallContext);
