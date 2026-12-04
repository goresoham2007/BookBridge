import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, CheckCheck, Circle } from 'lucide-react';
import AppShell from '../components/layout/AppShell';
import { notificationsApi } from '../api/chat.api';
import { useSocket } from '../context/SocketContext';
import { useToast } from '../context/ToastContext';
import { getApiErrorMessage } from '../api/client';

export default function NotificationsPage() {
  const { notificationsSocket, setUnreadNotifications } = useSocket();
  const toast = useToast();
  const [notifications, setNotifications] = useState([]);
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [loading, setLoading] = useState(true);

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    try {
      const res = await notificationsApi.list({ unreadOnly, limit: 40 });
      setNotifications(res.data?.notifications || []);
      setUnreadNotifications(res.data?.unreadCount || 0);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [unreadOnly, setUnreadNotifications, toast]);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  useEffect(() => {
    if (!notificationsSocket) return undefined;
    const onNew = (n) => {
      setNotifications((prev) => [n, ...prev]);
    };
    notificationsSocket.on('notification:new', onNew);
    return () => notificationsSocket.off('notification:new', onNew);
  }, [notificationsSocket]);

  const handleMarkRead = async (id) => {
    try {
      await notificationsApi.markRead(id);
      setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)));
      setUnreadNotifications((c) => Math.max(0, c - 1));
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const handleMarkAll = async () => {
    try {
      await notificationsApi.markAllRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadNotifications(0);
      toast.success('All notifications marked as read');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  return (
    <AppShell>
      <div className="pt-2 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Bell className="h-6 w-6 text-brand-coral" />
            <h1 className="text-2xl font-extrabold text-brand-ink dark:text-[#F5EFE7]">
              Notifications
            </h1>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setUnreadOnly((v) => !v)}
              className={`rounded-full px-4 py-2 text-xs font-extrabold border ${
                unreadOnly
                  ? 'bg-brand-purple text-white border-brand-purple'
                  : 'bg-brand-shell dark:bg-[#2A2636] text-brand-muted border-brand-border'
              }`}
            >
              {unreadOnly ? 'Showing Unread' : 'Filter Unread'}
            </button>
            <button
              type="button"
              onClick={handleMarkAll}
              className="rounded-full bg-brand-coral text-white px-4 py-2 text-xs font-extrabold inline-flex items-center gap-1.5"
            >
              <CheckCheck className="h-4 w-4" />
              Mark All Read
            </button>
          </div>
        </div>

        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-20 rounded-card bg-brand-shell dark:bg-[#2A2636] animate-pulse" />
            ))}
          </div>
        ) : notifications.length === 0 ? (
          <div className="rounded-card bg-brand-shell dark:bg-[#2A2636] border border-brand-border p-10 text-center">
            <Bell className="h-9 w-9 text-brand-muted mx-auto mb-2" />
            <p className="text-sm font-extrabold text-brand-ink dark:text-[#F5EFE7]">
              You’re all caught up!
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {notifications.map((n) => (
              <div
                key={n.id}
                className={`rounded-card border p-4 flex items-start justify-between gap-4 transition ${
                  n.isRead
                    ? 'bg-brand-shell/60 dark:bg-[#2A2636]/50 border-brand-border dark:border-[#3A3548]'
                    : 'bg-white dark:bg-[#2A2636] border-brand-purple/40 shadow-card'
                }`}
              >
                <div className="flex items-start gap-3">
                  {!n.isRead && <Circle className="h-2.5 w-2.5 fill-brand-coral text-brand-coral mt-1.5 shrink-0" />}
                  <div>
                    <p className="text-sm font-extrabold text-brand-ink dark:text-[#F5EFE7]">
                      {n.title}
                    </p>
                    <p className="text-xs font-semibold text-brand-muted mt-0.5">{n.body}</p>
                    {n.link && (
                      <Link
                        to={n.link}
                        onClick={() => !n.isRead && handleMarkRead(n.id)}
                        className="mt-1.5 inline-block text-xs font-extrabold text-brand-purple-deep hover:underline"
                      >
                        Open →
                      </Link>
                    )}
                  </div>
                </div>
                {!n.isRead && (
                  <button
                    type="button"
                    onClick={() => handleMarkRead(n.id)}
                    className="rounded-full border border-brand-border px-3 py-1 text-[11px] font-bold text-brand-muted hover:text-brand-ink shrink-0"
                  >
                    Mark read
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
