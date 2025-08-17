// context/AuthContext.jsx
import { createContext, useContext, useEffect, useMemo, useState } from "react";
import axiosOrig from "axios";
import { io } from "socket.io-client";

export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [token, setToken] = useState(localStorage.getItem("token"));
  const [authUser, setAuthUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // --- Axios instance: baseURL = http://localhost:3000/api by default ---
  const axios = useMemo(() => {
    const instance = axiosOrig.create({
      baseURL: import.meta.env.VITE_API_BASE_URL || "http://localhost:3000/api",
      withCredentials: false,
    });

    instance.interceptors.request.use((config) => {
      const t = localStorage.getItem("token");
      if (t) config.headers.Authorization = `Bearer ${t}`;
      config.headers["Content-Type"] = "application/json";
      return config;
    });

    return instance;
  }, []);

  // --- Socket.io: connect only after we know the userId ---
  const socket = useMemo(
    () =>
      io(import.meta.env.VITE_SOCKET_URL || "http://localhost:3000", {
        autoConnect: false,
      }),
    []
  );

  const login = async ({ email, password }) => {
    const { data } = await axios.post("/auth/login", { email, password });
    if (!data.success) throw new Error(data.message || "Login failed");
    localStorage.setItem("token", data.token);
    setToken(data.token);
    setAuthUser(data.userData);
    socket.io.opts.query = { userId: data.userData._id };
    socket.connect();
    return data;
  };

  const signup = async ({ fullName, email, password, bio }) => {
    const { data } = await axios.post("/auth/signup", {
      fullName,
      email,
      password,
      bio,
    });
    if (!data.success) throw new Error(data.message || "Signup failed");
    localStorage.setItem("token", data.token);
    setToken(data.token);
    setAuthUser(data.userData);
    socket.io.opts.query = { userId: data.userData._id };
    socket.connect();
    return data;
  };

  const updateProfile = async (profileData) => {
    const { data } = await axios.put("/auth/update-profile", profileData);
    if (!data.success) throw new Error(data.message || "Update failed");
    setAuthUser(data.user); // backend returns { user: updatedUser }
    return data;
  };

  const logout = () => {
    localStorage.removeItem("token");
    setToken(null);
    setAuthUser(null);
    if (socket.connected) socket.disconnect();
  };

  useEffect(() => {
    const verify = async () => {
      try {
        const t = localStorage.getItem("token");
        if (!t) return;
        const { data } = await axios.get("/auth/check");
        // expect { success:true, user: {...} } from backend
        if (data?.success && data?.user) {
          setAuthUser(data.user);
          socket.io.opts.query = { userId: data.user._id };
          socket.connect();
        } else {
          localStorage.removeItem("token");
          setToken(null);
        }
      } catch {
        localStorage.removeItem("token");
        setToken(null);
      } finally {
        setLoading(false);
      }
    };
    verify();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const value = {
    token,
    authUser,
    loading,
    axios,
    socket,
    login,
    signup,
    logout,
    updateProfile,
  };

  return (
    <AuthContext.Provider value={value}>
      {!loading && children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
