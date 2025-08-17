import React, { useEffect, useRef, useState, useCallback } from "react";
import assets from "../src/assets/assets";
import { formatMessageTime } from "../library/utils";
import { useChat } from "../context/ChatContext";
import { useAuth } from "../context/AuthContext";

const ChatContainer = () => {
  const scrollEnd = useRef();
  const [messageInput, setMessageInput] = useState("");
  const { socket, authUser } = useAuth();
  const {
    selectedUser,
    messages,
    getMessages,
    markSeen,
    sendMessage,
    loadingMessages,
  } = useChat();

  // Fetch messages when user is selected
  useEffect(() => {
    if (selectedUser?._id) {
      getMessages(selectedUser._id);
    }
  }, [selectedUser?._id, getMessages]);

  // Auto-scroll to bottom when messages change
  useEffect(() => {
    if (scrollEnd.current) {
      scrollEnd.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages]);

  // Mark messages as seen
  useEffect(() => {
    if (selectedUser && authUser) {
      messages.forEach((msg) => {
        if (
          msg.senderId === selectedUser._id &&
          msg.receiverId === authUser._id &&
          !msg.seen
        ) {
          markSeen(msg._id);
        }
      });
    }
  }, [messages, selectedUser, markSeen, authUser]);

  // Socket.io message listener
  useEffect(() => {
    if (!socket || !selectedUser) return;

    const handleNewMessage = (newMsg) => {
      if (
        newMsg.senderId === selectedUser._id ||
        newMsg.receiverId === selectedUser._id
      ) {
        getMessages(selectedUser._id);
      }
    };

    socket.on("newMessage", handleNewMessage);

    return () => {
      socket.off("newMessage", handleNewMessage);
    };
  }, [socket, selectedUser, getMessages]);

  const handleSendMessage = useCallback(async () => {
    if (!messageInput.trim() || !selectedUser || !authUser) return;

    try {
      await sendMessage({
        text: messageInput,
        receiverId: selectedUser._id,
      });
      setMessageInput("");
    } catch (error) {
      console.error("Error sending message:", error);
    }
  }, [messageInput, selectedUser, sendMessage, authUser]);

  const handleKeyPress = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  if (!selectedUser) {
    return (
      <div className="flex flex-col justify-center items-center gap-3 py-3 mx-4">
        <img src={assets.logo_icon} alt="logo" className="max-w-16" />
        <p className="text-white font-medium text-lg">Chat Anytime, Anywhere</p>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="flex items-center gap-3 py-3 mx-4 border-b border-stone-500">
        <img
          src={selectedUser?.profilePic || assets.avatar_icon}
          alt={selectedUser?.fullName}
          className="w-8 rounded-full"
        />
        <p className="flex flex-1 items-center gap-2 text-lg text-white">
          {selectedUser?.fullName}
          <span className="w-2 h-2 rounded-full bg-green-500"></span>
        </p>
      </div>

      {/* Messages Container */}
      <div className="flex-1 overflow-y-auto p-3 pb-6">
        {loadingMessages ? (
          <div className="flex justify-center items-center h-full">
            <p className="text-white">Loading messages...</p>
          </div>
        ) : (
          messages.map((msg) => (
            <div
              key={msg._id}
              className={`flex items-end gap-2 mb-4 ${
                msg.senderId !== selectedUser._id
                  ? "justify-end"
                  : "justify-start"
              }`}
            >
              {msg.senderId === selectedUser._id && (
                <img
                  src={selectedUser.profilePic || assets.avatar_icon}
                  alt=""
                  className="w-7 h-7 rounded-full"
                />
              )}
              <div
                className={`max-w-[70%] p-3 rounded-lg ${
                  msg.senderId === selectedUser._id
                    ? "bg-gray-700 rounded-bl-none"
                    : "bg-violet-600 rounded-br-none"
                }`}
              >
                {msg.image ? (
                  <img
                    src={msg.image}
                    alt="message content"
                    className="max-w-full h-auto rounded-lg mb-2"
                  />
                ) : null}
                <p className="text-white">{msg.text}</p>
                <p className="text-xs text-gray-400 mt-1">
                  {formatMessageTime(msg.createdAt)}
                  {msg.senderId !== selectedUser._id && msg.seen && (
                    <span className="ml-1">✓✓</span>
                  )}
                </p>
              </div>
            </div>
          ))
        )}
        <div ref={scrollEnd} />
      </div>

      {/* Message Input */}
      <div className="p-3 border-t border-stone-500">
        <div className="flex gap-2">
          <input
            type="text"
            value={messageInput}
            onChange={(e) => setMessageInput(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder="Type a message..."
            className="flex-1 bg-gray-700 text-white rounded-full px-4 py-2 focus:outline-none"
            disabled={loadingMessages}
          />
          <button
            onClick={handleSendMessage}
            disabled={!messageInput.trim() || loadingMessages}
            className="bg-violet-600 text-white rounded-full px-4 py-2 disabled:opacity-50"
          >
            Send
          </button>
        </div>
      </div>
    </div>
  );
};

export default ChatContainer;
