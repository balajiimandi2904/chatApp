import axios from "axios";

const yourAxiosInstance = axios.create({
  baseURL: "http://localhost:3000",
  withCredentials: true,
});

yourAxiosInstance.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export default yourAxiosInstance;
