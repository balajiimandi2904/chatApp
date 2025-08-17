import cloudinary from "../library/cloudinary.js";
import Message from "../models/Message.js";
import User from "../models/User.js";
import { userSocketMap } from "../server.js";
import mongoose from "mongoose";

export const getUserFromSidebar = async (req, res) => {
  try {
    const userId = req.user._id;
    const filteredUsers = await User.find({ _id: { $ne: userId } }).select(
      "-password"
    );
    const unseenMessages = {};

    const promises = filteredUsers.map(async (user) => {
      const messages = await Message.find({
        senderId: user._id,
        receiverId: userId, // Fixed spelling
        seen: false,
      });
      if (messages.length) {
        unseenMessages[user._id] = messages.length;
      }
    });

    await Promise.all(promises);
    res.json({ success: true, users: filteredUsers, unseenMessages });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

export const getMessages = async (req, res) => {
  try {
    const { id: userId } = req.params;
    const currentUserId = req.user._id;

    if (!mongoose.Types.ObjectId.isValid(userId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid user ID",
      });
    }

    // Mark messages as seen
    await Message.updateMany(
      {
        senderId: userId,
        receiverId: currentUserId,
        seen: false,
      },
      { $set: { seen: true } }
    );

    // Get conversation between users
    const messages = await Message.find({
      $or: [
        { senderId: currentUserId, receiverId: userId },
        { senderId: userId, receiverId: currentUserId },
      ],
    })
      .sort({ createdAt: 1 })
      .populate("senderId", "fullName profilePic")
      .populate("receiverId", "fullName profilePic");

    // Transform messages to match frontend expectations
    const formattedMessages = messages.map((msg) => ({
      _id: msg._id,
      text: msg.text,
      senderId: msg.senderId._id,
      receiverId: msg.receiverId._id,
      createdAt: msg.createdAt,
      seen: msg.seen,
      image: msg.image,
    }));

    res.status(200).json({
      success: true,
      messages: formattedMessages,
    });
  } catch (error) {
    console.error("Error in getMessages:", error);
    res.status(500).json({
      success: false,
      message: "Error fetching messages",
      error: error.message,
    });
  }
};

export const markMessagesSeen = async (req, res) => {
  try {
    const { id } = req.params;
    await Message.findByIdAndUpdate(id, { seen: true });
    res.json({ success: true });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

export const sendMessage = async (req, res) => {
  try {
    const { text, image } = req.body;
    const senderId = req.user._id;
    const { id: receiverId } = req.params;

    let messageData = {
      senderId,
      receiverId,
      text,
      seen: false,
    };

    if (image) {
      const uploader = await cloudinary.uploader.upload(image);
      messageData.image = uploader.secure_url;
    }

    const newMessage = await Message.create(messageData);
    const populatedMessage = await Message.findById(newMessage._id)
      .populate("senderId", "fullName profilePic")
      .populate("receiverId", "fullName profilePic");

    // Emit to both sender and receiver
    const receiverSocketId = userSocketMap[receiverId];
    const senderSocketId = userSocketMap[senderId];

    const formattedMessage = {
      _id: populatedMessage._id,
      text: populatedMessage.text,
      senderId: populatedMessage.senderId._id,
      receiverId: populatedMessage.receiverId._id,
      createdAt: populatedMessage.createdAt,
      seen: populatedMessage.seen,
      image: populatedMessage.image,
    };

    if (receiverSocketId) {
      req.io.to(receiverSocketId).emit("newMessage", formattedMessage);
    }
    if (senderSocketId) {
      req.io.to(senderSocketId).emit("newMessage", formattedMessage);
    }

    res.status(201).json({
      success: true,
      message: formattedMessage,
    });
  } catch (error) {
    console.error("Error sending message:", error);
    res.status(500).json({
      success: false,
      message: "Failed to send message",
      error: error.message,
    });
  }
};
