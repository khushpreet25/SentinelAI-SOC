import { createContext, useContext, useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from './AuthContext.jsx';
import { getToken } from '../services/api.js';

const SocketCtx = createContext({ connected: false, liveHealth: null, lastEvent: null });

export const useSocket = () => useContext(SocketCtx);

export function SocketProvider({ children }) {
  const { user } = useAuth();
  const [connected, setConnected] = useState(false);
  const [liveHealth, setLiveHealth] = useState(null);
  const [lastEvent, setLastEvent] = useState(null);

  useEffect(() => {
    const token = getToken();
    if (!user || !token) {
      setConnected(false);
      setLiveHealth(null);
      return;
    }

    const socket = io('/', {
      auth: { token },
      transports: ['websocket', 'polling'],
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1500,
    });

    socket.on('connect', () => setConnected(true));
    socket.on('disconnect', () => setConnected(false));
    socket.on('connect_error', () => setConnected(false));

    socket.on('health:update', (payload) => {
      setLiveHealth(payload);
    });

    socket.on('soc:update', (payload) => {
      setLastEvent(payload);
      window.dispatchEvent(new CustomEvent('sentinel:soc-update', { detail: payload }));
    });

    return () => {
      socket.disconnect();
      setConnected(false);
    };
  }, [user]);

  return (
    <SocketCtx.Provider value={{ connected, liveHealth, lastEvent }}>
      {children}
    </SocketCtx.Provider>
  );
}
