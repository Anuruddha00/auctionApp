import React, { createContext, useContext, useEffect, useRef, useState } from "react";
import { io } from "socket.io-client";

const Ctx = createContext(null);

export function SocketProvider({ children }) {
  const ref = useRef(null);
  const [connected, setConnected] = useState(false);
  useEffect(() => {
    const socketUrl = process.env.REACT_APP_SOCKET_URL || process.env.REACT_APP_API_URL?.replace(/\/api\/?$/, "") || "http://localhost:4000";
    ref.current = io(socketUrl);
    ref.current.on("connect", () => setConnected(true));
    ref.current.on("disconnect", () => setConnected(false));
    return () => ref.current?.disconnect();
  }, []);
  return <Ctx.Provider value={{ socket: ref.current, connected }}>{children}</Ctx.Provider>;
}

export function useSocket() { return useContext(Ctx); }
