import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import LeftSidebar from './LeftSidebar';
import TopBar from './TopBar';
import MobileTabBar from './MobileTabBar';
import RightChatPanel from '../chat/RightChatPanel';
import { useSocket } from '../../context/SocketContext';

export default function AppShell({
  children,
  searchValue,
  onSearchChange,
  onSearchSubmit,
  wishlistCount = 0,
  chatBooks = [],
}) {
  const { unreadNotifications, chatDrawerTrigger } = useSocket();
  const [desktopChatOpen, setDesktopChatOpen] = useState(true);
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    if (chatDrawerTrigger > 0) {
      if (window.innerWidth >= 1024) setDesktopChatOpen(true);
      else setDrawerOpen(true);
    }
  }, [chatDrawerTrigger]);

  const handleToggleChat = () => {
    if (window.innerWidth >= 1024) {
      setDesktopChatOpen((prev) => !prev);
    } else {
      setDrawerOpen((prev) => !prev);
    }
  };

  return (
    <div className="min-h-screen bg-brand-canvas dark:bg-[#14121A] p-0 sm:p-4 lg:p-6 transition-colors">
      <div className="mx-auto max-w-[1440px] sm:rounded-shell bg-brand-shell dark:bg-[#1C1924] shadow-shell border-0 sm:border border-brand-border dark:border-[#2E293B] overflow-hidden flex min-h-screen sm:min-h-[calc(100vh-3rem)]">
        <LeftSidebar unreadNotifications={unreadNotifications} />

        <div className="flex-1 min-w-0 bg-white dark:bg-[#211E2B] flex flex-col">
          <TopBar
            searchValue={searchValue}
            onSearchChange={onSearchChange}
            onSearchSubmit={onSearchSubmit}
            wishlistCount={wishlistCount}
            chatOpen={desktopChatOpen}
            onToggleChat={handleToggleChat}
          />

          <main className="flex-1 px-4 sm:px-7 pb-24 md:pb-6 overflow-y-auto flex flex-col justify-between">
            <div>{children}</div>

            <footer className="mt-8 pt-4 border-t border-brand-border/60 dark:border-[#2E293B] flex flex-wrap items-center justify-between gap-3 text-[11px] font-bold text-brand-muted">
              <span>© {new Date().getFullYear()} BookBridge • Donate. Share. Educate.</span>
              <nav className="flex flex-wrap gap-3">
                <Link to="/wanted" className="hover:text-brand-ink dark:hover:text-white">Wanted Board</Link>
                <Link to="/about" className="hover:text-brand-ink dark:hover:text-white">About</Link>
                <Link to="/faq" className="hover:text-brand-ink dark:hover:text-white">FAQ</Link>
                <Link to="/safety-tips" className="hover:text-brand-ink dark:hover:text-white">Safety Tips</Link>
                <Link to="/privacy" className="hover:text-brand-ink dark:hover:text-white">Privacy</Link>
                <Link to="/terms" className="hover:text-brand-ink dark:hover:text-white">Terms</Link>
                <Link to="/contact" className="hover:text-brand-ink dark:hover:text-white">Contact</Link>
              </nav>
            </footer>
          </main>
        </div>

        {desktopChatOpen && (
          <div className="hidden lg:flex">
            <RightChatPanel
              books={chatBooks}
              isOpen={desktopChatOpen}
              onClose={() => setDesktopChatOpen(false)}
            />
          </div>
        )}
      </div>

      {drawerOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-xs">
          <div className="w-full max-w-sm h-full">
            <RightChatPanel
              books={chatBooks}
              isOpen
              onClose={() => setDrawerOpen(false)}
            />
          </div>
        </div>
      )}

      <MobileTabBar />
    </div>
  );
}
