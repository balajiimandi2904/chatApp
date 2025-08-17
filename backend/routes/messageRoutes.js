// routes/messageRoutes.js
import express from "express";
import { protectRoute } from "../middleware/auth.js";
import {
  getMessages,
  getUserFromSidebar,
  markMessagesSeen,
  sendMessage,
} from "../controllers/messageContoller.js";

const router = express.Router();

router.get("/user", protectRoute, getUserFromSidebar);
router.get("/:id", protectRoute, getMessages);
router.put("/mark/:id", protectRoute, markMessagesSeen);
router.post("/send/:id", protectRoute, sendMessage);

export default router;
