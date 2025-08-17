import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import assets from "../src/assets/assets";
import { useAuth } from "../context/AuthContext";
import { useChat } from "../context/ChatContext";

const Sidebar = () => {
  const navigate = useNavigate();
  const { logout } = useAuth();
  const {
    users = [],
    selectedUser,
    unseenMessages = {},
    getUsers,
    setUnseenMessages,
    setSelectedUser,
    onlineUsers = [],
    loadingUsers,
  } = useChat();

  const [input, setInput] = useState("");
  const [filteredUsers, setFilteredUsers] = useState([]);

  useEffect(() => {
    getUsers();
  }, [getUsers]);

  useEffect(() => {
    const filtered = users
      .filter((user) => user != null)
      .filter((user) =>
        input
          ? user.fullName?.toLowerCase().includes(input.toLowerCase())
          : true
      );
    setFilteredUsers(filtered);
  }, [users, input]);

  if (loadingUsers) {
    return (
      <div className="bg-[#818582]/10 h-full p-5 rounded-r-xl flex items-center justify-center">
        <p className="text-white">Loading users...</p>
      </div>
    );
  }

  return (
    <div
      className={`bg-[#818582]/10 h-full p-5 rounded-r-xl overflow-y-scroll text-white ${
        selectedUser ? "max-wd:hidden" : ""
      }`}
    >
      {/* Profile Section */}
      <div className="flex items-center justify-between mb-5">
        <div className="flex items-center gap-2">
          <img
            src={assets.avatar_icon}
            alt="profile"
            className="w-10 h-10 rounded-full"
          />
          <div>
            <p className="font-medium">My Profile</p>
            <button
              onClick={() => navigate("/profile")}
              className="text-xs text-blue-400 hover:underline"
            >
              Edit Profile
            </button>
          </div>
        </div>
        <button
          onClick={logout}
          className="text-sm text-red-400 hover:text-red-600"
        >
          Logout
        </button>
      </div>

      {/* Search */}
      <input
        type="text"
        placeholder="Search users..."
        value={input}
        onChange={(e) => setInput(e.target.value)}
        className="w-full p-2 mb-4 rounded bg-gray-800 text-white outline-none text-sm"
      />

      {/* User List */}
      <div className="flex flex-col">
        {filteredUsers.length === 0 ? (
          <p className="text-gray-400 text-center py-4">No users found</p>
        ) : (
          filteredUsers.map((user) => (
            <div
              onClick={() => {
                setSelectedUser(user);
                setUnseenMessages((prev) => ({ ...prev, [user._id]: 0 }));
              }}
              key={user._id}
              className={`flex relative items-center gap-2 p-2 pl-4 rounded cursor-pointer max-sm:text-sm ${
                selectedUser?._id === user._id ? "bg-[#282142]/50" : ""
              }`}
            >
              <img
                src={user.profilePic || assets.avatar_icon}
                alt="avatar"
                className="aspect-[1/1] rounded-full w-[35px]"
              />
              <div className="flex flex-col leading-5">
                <p>{user.fullName || "Unknown User"}</p>
                {onlineUsers.includes(user._id) ? (
                  <span className="text-green-400 text-xs">Online</span>
                ) : (
                  <span className="text-gray-400 text-xs">Offline</span>
                )}
              </div>
              {unseenMessages[user._id] > 0 && (
                <p className="absolute top-4 right-4 text-xs h-5 w-5 flex justify-center items-center rounded-full bg-violet-500/50">
                  {unseenMessages[user._id]}
                </p>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default Sidebar;
