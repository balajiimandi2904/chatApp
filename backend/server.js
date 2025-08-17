import express from "express";
import "dotenv/config";
import cors from "cors";
import http from "http";
import { connectDB } from "./library/db.js";
import userRouter from "./routes/userRoutes.js";
import msgRouter from "./routes/messageRoutes.js";
import bodyParser from "body-parser";
import { Server } from "socket.io";

const app = express();
const server = http.createServer(app);

app.use(
  cors({
    origin: "http://localhost:5173",
    credentials: true,
  })
);

export const io = new Server(server, {
  cors: {
    origin: "http://localhost:5173",
    methods: ["GET", "POST"],
    credentials: true,
  },
});

export const userSocketMap = {};

io.on("connection", (socket) => {
  socket.on("joinChat", (chatId) => {
    socket.join(chatId);
  });

  socket.on("sendMessage", async ({ chatId, message }) => {
    try {
      // Save to DB
      const newMessage = await Message.create(message);

      // Broadcast to room
      io.to(chatId).emit("newMessage", newMessage);
    } catch (err) {
      console.error("Error sending message:", err);
    }
  });
});

app.use((req, res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.path}`);
  next();
});
app.use(express.json());
app.use(bodyParser.urlencoded({ extended: true }));
app.use("/api/status", (req, res) => res.send("live"));
app.use("/api/auth", userRouter);
app.use("/api/messages", msgRouter);

await connectDB();

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log(`Server running on port ${PORT}`));
