import { useRef, useCallback, useState } from "react";
import Peer from "simple-peer";
import { useSocket } from "../context/SocketContext";
import { useCall } from "../context/CallContext";

// For 1:1 calls we use simple-peer (full mesh is fine for 2 peers)
// For group calls we use a star-like mesh: each new joiner creates a peer with EVERY existing member
// This scales fine to 8 people (n*(n-1)/2 = 28 connections max)

const useWebRTC = () => {
  const { emit, on, off } = useSocket();
  const { peerRef, localStreamRef, startCall, endCallState, addIncomingCallLog } = useCall();
  const remoteVideoRef = useRef(null);
  const localVideoRef  = useRef(null);
  // Group call peers: { socketId: Peer }
  const groupPeersRef = useRef({});
  const [groupStreams, setGroupStreams] = useState([]); // [{ socketId, stream, user }]

  const getMedia = useCallback(async (type = "video") => {
    const constraints = type === "video" ? { video: true, audio: true } : { video: false, audio: true };
    try {
      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      localStreamRef.current = stream;
      if (localVideoRef.current) localVideoRef.current.srcObject = stream;
      return stream;
    } catch (err) {
      throw new Error("Camera/mic access denied");
    }
  }, [localStreamRef, localVideoRef]);

  // ── 1:1 CALL ─────────────────────────────────────────────────
  const callUser = useCallback(async (targetUser, callType = "video") => {
    const stream = await getMedia(callType);
    const peer = new Peer({ initiator: true, trickle: true, stream,
      config: { iceServers: [{ urls: "stun:stun.l.google.com:19302" }] } });

    peer.on("signal", sd => emit("call_user", { userToCall: targetUser._id, signalData: sd, callType }));
    peer.on("stream", rs => { if (remoteVideoRef.current) remoteVideoRef.current.srcObject = rs; });
    peer.on("error",  e  => console.error("Peer error:", e));

    const onAccepted = ({ signalData }) => peer.signal(signalData);
    const onEnded    = () => endCall(targetUser._id);
    const onIce      = ({ candidate }) => { if (candidate) peer.signal(candidate); };

    on("call_accepted", onAccepted);
    on("call_ended",    onEnded);
    on("ice_candidate", onIce);

    peer._cleanupWebRTC = () => { off("call_accepted", onAccepted); off("call_ended", onEnded); off("ice_candidate", onIce); };
    peerRef.current = peer;
    startCall(targetUser, callType, stream);
  }, [emit, on, off, getMedia, peerRef, localStreamRef, startCall, endCallState]);

  const answerCall = useCallback(async (callData) => {
    const { from, fromUser, signalData, callType } = callData;
    const stream = await getMedia(callType);
    const peer = new Peer({ initiator: false, trickle: true, stream,
      config: { iceServers: [{ urls: "stun:stun.l.google.com:19302" }] } });

    peer.on("signal", sd => emit("accept_call", { to: from, signalData: sd }));
    peer.on("stream", rs => { if (remoteVideoRef.current) remoteVideoRef.current.srcObject = rs; });
    peer.on("error",  e  => console.error("Peer error:", e));
    peer.signal(signalData);

    const onEnded = () => endCall();
    on("call_ended", onEnded);
    peer._cleanupWebRTC = () => off("call_ended", onEnded);
    peerRef.current = peer;
    startCall(fromUser, callType, stream);
  }, [emit, on, off, getMedia, peerRef, startCall]);

  const rejectCall = useCallback((from, callData) => {
    emit("reject_call", { to: from });
    if (callData) addIncomingCallLog(callData, "rejected");
    endCallState();
  }, [emit, endCallState, addIncomingCallLog]);

  const endCall = useCallback((to) => {
    if (to) emit("end_call", { to });
    peerRef.current?._cleanupWebRTC?.();
    off("call_accepted");
    off("call_ended");
    off("ice_candidate");
    endCallState();
  }, [emit, off, peerRef, endCallState]);

  // ── GROUP CALL (Star mesh - each pair connects) ───────────────
  const joinGroupCall = useCallback(async (roomId, callType = "audio") => {
    const stream = await getMedia(callType);

    // When someone already in the room signals us
    const onSignal = ({ from, fromSocketId, signalData, fromUser }) => {
      if (groupPeersRef.current[fromSocketId]) {
        groupPeersRef.current[fromSocketId].signal(signalData);
        return;
      }
      // New peer connecting to us
      const peer = new Peer({ initiator: false, trickle: true, stream,
        config: { iceServers: [{ urls: "stun:stun.l.google.com:19302" }] } });
      peer.on("signal", sd => emit("group_call_answer", { to: fromSocketId, signalData: sd }));
      peer.on("stream", rs => setGroupStreams(prev => {
        const exists = prev.find(s => s.socketId === fromSocketId);
        return exists ? prev.map(s => s.socketId === fromSocketId ? { ...s, stream: rs } : s)
          : [...prev, { socketId: fromSocketId, stream: rs, user: fromUser }];
      }));
      peer.signal(signalData);
      groupPeersRef.current[fromSocketId] = peer;
    };

    // When we answer someone
    const onAnswer = ({ from, fromSocketId, signalData }) => {
      groupPeersRef.current[fromSocketId]?.signal(signalData);
    };

    // New user joined — we initiate a peer to them
    const onUserJoined = ({ userId, socketId, username, avatar }) => {
      const peer = new Peer({ initiator: true, trickle: true, stream,
        config: { iceServers: [{ urls: "stun:stun.l.google.com:19302" }] } });
      peer.on("signal", sd => emit("group_call_signal", { to: socketId, signalData: sd, callType }));
      peer.on("stream", rs => setGroupStreams(prev => {
        const exists = prev.find(s => s.socketId === socketId);
        return exists ? prev.map(s => s.socketId === socketId ? { ...s, stream: rs } : s)
          : [...prev, { socketId, stream: rs, user: { _id: userId, username, avatar } }];
      }));
      groupPeersRef.current[socketId] = peer;
    };

    const onUserLeft = ({ socketId }) => {
      groupPeersRef.current[socketId]?.destroy();
      delete groupPeersRef.current[socketId];
      setGroupStreams(prev => prev.filter(s => s.socketId !== socketId));
    };

    on("group_call_signal",    onSignal);
    on("group_call_answered",  onAnswer);
    on("user_joined_call",     onUserJoined);
    on("user_left_call",       onUserLeft);

    emit("join_call_room", { roomId });

    return () => {
      off("group_call_signal",   onSignal);
      off("group_call_answered", onAnswer);
      off("user_joined_call",    onUserJoined);
      off("user_left_call",      onUserLeft);
      Object.values(groupPeersRef.current).forEach(p => p.destroy());
      groupPeersRef.current = {};
      setGroupStreams([]);
      emit("leave_call_room", { roomId });
    };
  }, [emit, on, off, getMedia]);

  const toggleMute = useCallback(() => {
    if (localStreamRef.current) {
      const track = localStreamRef.current.getAudioTracks()[0];
      if (track) { track.enabled = !track.enabled; return !track.enabled; }
    }
    return false;
  }, [localStreamRef]);

  const toggleVideo = useCallback(() => {
    if (localStreamRef.current) {
      const track = localStreamRef.current.getVideoTracks()[0];
      if (track) { track.enabled = !track.enabled; return !track.enabled; }
    }
    return false;
  }, [localStreamRef]);

  return {
    callUser, answerCall, rejectCall, endCall,
    joinGroupCall, groupStreams,
    toggleMute, toggleVideo,
    localVideoRef, remoteVideoRef,
  };
};

export default useWebRTC;
