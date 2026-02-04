import { useEffect, useRef } from 'react';
import { io } from 'socket.io-client';

const SOCKET_URL = import.meta.env.VITE_API_URL || 'http://localhost:5001';

export const useSocket = (userId) => {
  const socket = useRef(null);

  useEffect(() => {
    if (userId) {
      socket.current = io(SOCKET_URL, {
        withCredentials: true
      });

      socket.current.on('connect', () => {
        console.log('Connected to socket server');
        socket.current.emit('join_room', userId);
      });

      return () => {
        if (socket.current) {
          socket.current.disconnect();
        }
      };
    }
  }, [userId]);

  return socket.current;
};
