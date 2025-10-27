"use client";

import { useEffect, useRef, useState } from "react";
import io from "socket.io-client";

export default function KycPage() {
  const localVideoRef = useRef<HTMLVideoElement>(null);
  const remoteVideoRef = useRef<HTMLVideoElement>(null);
  const pcRef = useRef<RTCPeerConnection | null>(null);
  const socketRef = useRef<any>(null);
  const [room, setRoom] = useState("kyc-room");

  useEffect(() => {
    // Connect to signaling server
    socketRef.current = io("http://192.168.1.19:5000");

    // Receive offer → create answer
    socketRef.current.on("offer", async (data: any) => {
      await pcRef.current?.setRemoteDescription(new RTCSessionDescription(data.sdp));
      const answer = await pcRef.current?.createAnswer();
      await pcRef.current?.setLocalDescription(answer);
      socketRef.current.emit("answer", { sdp: answer, room });
    });

    // Receive answer → set remote description
    socketRef.current.on("answer", async (data: any) => {
      await pcRef.current?.setRemoteDescription(new RTCSessionDescription(data.sdp));
    });

    // Receive ICE candidate
    socketRef.current.on("candidate", (data: any) => {
      pcRef.current?.addIceCandidate(new RTCIceCandidate(data.candidate));
    });

    return () => socketRef.current.disconnect();
  }, []);

  const startCall = async () => {
  if (typeof window === "undefined" || !navigator?.mediaDevices) {
    alert("Camera access not supported in this environment");
    return;
  }

  try {
    const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
    if (localVideoRef.current) localVideoRef.current.srcObject = stream;

    pcRef.current = new RTCPeerConnection();
    stream.getTracks().forEach(track => pcRef.current!.addTrack(track, stream));

    pcRef.current.ontrack = (event) => {
      if (remoteVideoRef.current) remoteVideoRef.current.srcObject = event.streams[0];
    };

    pcRef.current.onicecandidate = (event) => {
      if (event.candidate) {
        socketRef.current.emit("candidate", { candidate: event.candidate, room });
      }
    };

    socketRef.current.emit("join", room);

    const offer = await pcRef.current.createOffer();
    await pcRef.current.setLocalDescription(offer);
    socketRef.current.emit("offer", { sdp: offer, room });
  } catch (err) {
    console.error("Error accessing camera:", err);
    alert("Could not access camera/mic — please check permissions or HTTPS");
  }
};


  return (
    <div style={{ padding: 20 }}>
      <h2>Video KYC Demo</h2>
      <button onClick={startCall} style={{ marginBottom: 10 }}>
        Start Call
      </button>
      <div style={{ display: "flex", gap: 10 }}>
        <div>
          <h3>You</h3>
          <video ref={localVideoRef} autoPlay playsInline muted style={{ width: 320, height: 240, background: "#000" }} />
        </div>
        <div>
          <h3>Remote</h3>
          <video ref={remoteVideoRef} autoPlay playsInline style={{ width: 320, height: 240, background: "#000" }} />
        </div>
      </div>
    </div>
  );
}
