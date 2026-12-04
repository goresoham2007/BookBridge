import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';
import { chatApi, notificationsApi } from '../api/chat.api';

const SocketContext = createContext(null);

export function SocketProvider({ children }) {
  const { user } = useAuth();
  const toast = useToast();

  const [chatSocket, setChatSocket] = useState(null);
  const [notificationsSocket, setNotificationsSocket] = useState(null);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [activeConversationId, setActiveConversationId] = useState(null);
  const [chatDrawerTrigger, setChatDrawerTrigger] = useState(0);

  const refreshUnreadCount = useCallback(async () => {
    if (!user) {
      setUnreadNotifications(0);
      return;
    }
    try {
      const res = await notificationsApi.list({ limit: 1 });
      setUnreadNotifications(res.data?.unreadCount || 0);
    } catch {
      // Ignore silent background failure
    }
  }, [user]);

  useEffect(() => {
    if (!user) {
      setChatSocket(null);
      setNotificationsSocket(null);
      setUnreadNotifications(0);
      setActiveConversationId(null);
      return undefined;
    }

    refreshUnreadCount();

    const baseUrl = import.meta.env.VITE_SOCKET_URL || window.location.origin;
    const cSock = io(`${baseUrl}/chat`, { withCredentials: true, autoConnect: true });
    const nSock = io(`${baseUrl}/notifications`, { withCredentials: true, autoConnect: true });

    nSock.on('notification:new', (notif) => {
      setUnreadNotifications((prev) => prev + 1);
      if (notif?.title) {
        toast.info(notif.body ? `${notif.title}: ${notif.body}` : notif.title);
      }
    });

    setChatSocket(cSock);
    setNotificationsSocket(nSock);

    return () => {
      cSock.disconnect();
      nSock.disconnect();
    };
  }, [user, refreshUnreadCount, toast]);

  const openChatWith = async ({ recipientId, bookId, requestId }) => {
    const res = await chatApi.createConversation({ recipientId, bookId, requestId });
    const conv = res.data.conversation;
    setActiveConversationId(conv.id);
    setChatDrawerTrigger((t) => t + 1);
    return conv;
  };

  return (
    <SocketContext.Provider
      value={{
        chatSocket,
        notificationsSocket,
        unreadNotifications,
        setUnreadNotifications,
        refreshUnreadCount,
        activeConversationId,
        setActiveConversationId,
        chatDrawerTrigger,
        openChatWith,
      }}
    >
      {children}
    </SocketContext.Provider>
  );
}

export function useSocket() {
  const ctx = useContext(SocketContext);
  if (!ctx) throw new Error('useSocket must be used within SocketProvider');
  return ctx;
}
