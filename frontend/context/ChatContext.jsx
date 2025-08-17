import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  useCallback,
} from "react";
import { AuthContext } from "./AuthContext";

export const ChatContext = createContext();

export const ChatProvider = ({ children }) => {
  const { socket, axios, authUser } = useContext(AuthContext);

  const [users, setUsers] = useState([]);
  const [onlineUsers, setOnlineUsers] = useState([]);
  const [selectedUser, setSelectedUser] = useState(null);
  const [messages, setMessages] = useState([]);
  const [loadingUsers, setLoadingUsers] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [unseenMessages, setUnseenMessages] = useState({});

  const getUsers = useCallback(async () => {
    try {
      setLoadingUsers(true);
      const { data } = await axios.get("/messages/user");
      if (data?.success) setUsers(data.users || []);
      if (data?.unseenMessages) setUnseenMessages(data.unseenMessages || {});
    } catch (err) {
      console.error("Error fetching users:", err);
    } finally {
      setLoadingUsers(false);
    }
  }, [axios]);

  const getMessages = useCallback(
    async (userId) => {
      if (!userId) return;
      try {
        setLoadingMessages(true);
        const { data } = await axios.get(`/messages/${userId}`);
        if (data?.success) {
          setMessages(data.messages || []);
          // Clear unseen count when messages are loaded
          setUnseenMessages((prev) => ({
            ...prev,
            [userId]: 0,
          }));
        }
      } catch (err) {
        console.error("Error fetching messages:", err);
      } finally {
        setLoadingMessages(false);
      }
    },
    [axios]
  );

  const sendMessage = useCallback(
    async ({ text, image }) => {
      if (!selectedUser?._id) return;
      try {
        const payload = image ? { image } : { text };
        const { data } = await axios.post(
          `/messages/send/${selectedUser._id}`,
          payload
        );
        if (data?.success) {
          // Don't update messages here - let the socket event handle it
          return data.message;
        }
      } catch (err) {
        console.error("Error sending message:", err);
        throw err;
      }
    },
    [axios, selectedUser]
  );

  const markSeen = useCallback(
    async (messageId) => {
      try {
        await axios.put(`/messages/mark/${messageId}`);
        setMessages((prev) =>
          prev.map((m) => (m._id === messageId ? { ...m, seen: true } : m))
        );
      } catch (err) {
        console.error("Error marking seen:", err);
      }
    },
    [axios]
  );

  useEffect(() => {
    if (!socket) return;

    const onOnline = (list) => setOnlineUsers(list || []);
    const onNewMessage = (newMsg) => {
      if (
        selectedUser &&
        (newMsg.senderId === selectedUser._id ||
          newMsg.receiverId === selectedUser._id)
      ) {
        setMessages((prev) => [...prev, newMsg]);
      }
      // Update unseen count
      if (
        newMsg.senderId !== authUser._id &&
        newMsg.receiverId === authUser._id
      ) {
        setUnseenMessages((prev) => ({
          ...prev,
          [newMsg.senderId]: (prev[newMsg.senderId] || 0) + 1,
        }));
      }
    };

    socket.on("getOnlineUsers", onOnline);
    socket.on("newMessage", onNewMessage);

    return () => {
      socket.off("getOnlineUsers", onOnline);
      socket.off("newMessage", onNewMessage);
    };
  }, [socket, selectedUser, authUser]);

  useEffect(() => {
    if (authUser) getUsers();
  }, [authUser, getUsers]);

  useEffect(() => {
    if (selectedUser?._id) getMessages(selectedUser._id);
  }, [selectedUser?._id, getMessages]);

  const value = useMemo(
    () => ({
      users,
      onlineUsers,
      selectedUser,
      setSelectedUser,
      messages,
      sendMessage,
      markSeen,
      loadingUsers,
      loadingMessages,
      getUsers,
      getMessages,
      unseenMessages,
      setUnseenMessages,
    }),
    [
      users,
      onlineUsers,
      selectedUser,
      messages,
      sendMessage,
      markSeen,
      loadingUsers,
      loadingMessages,
      getUsers,
      getMessages,
      unseenMessages,
    ]
  );

  return <ChatContext.Provider value={value}>{children}</ChatContext.Provider>;
};

export const useChat = () => useContext(ChatContext);
