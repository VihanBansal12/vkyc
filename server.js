// server.js
const express = require("express");
const http = require("http");
const { Server } = require("socket.io");

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: "*" } });

io.on("connection", (socket) => {
  socket.on("join", (room) => socket.join(room));

  socket.on("offer", (data) => socket.to(data.room).emit("offer", data.sdp));
  socket.on("answer", (data) => socket.to(data.room).emit("answer", data.sdp));
  socket.on("candidate", (data) =>
    socket.to(data.room).emit("candidate", data.candidate)
  );
});

server.listen(5000, () => console.log("Signaling server running on 5000"));
