import { NavLink } from 'react-router-dom';
import { Home, Bookmark, PlusCircle, BookOpen, MessageCircle } from 'lucide-react';

export default function MobileTabBar() {
  const tabs = [
    { to: '/', label: 'Home', icon: Home, end: true },
    { to: '/wishlist', label: 'Saved', icon: Bookmark },
    { to: '/donate', label: 'Donate', icon: PlusCircle, highlight: true },
    { to: '/my-donations', label: 'Donations', icon: BookOpen },
    { to: '/chat', label: 'Chat', icon: MessageCircle },
  ];

  return (
    <nav
      aria-label="Mobile bottom navigation"
      className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 dark:bg-[#1E1A29]/95 backdrop-blur border-t border-brand-border dark:border-[#2E293B] px-3 py-2 flex items-center justify-around"
    >
      {tabs.map((tab) => {
        const Icon = tab.icon;
        return (
          <NavLink
            key={tab.to}
            to={tab.to}
            end={tab.end}
            className={({ isActive }) =>
              `flex flex-col items-center gap-0.5 text-[11px] font-bold transition ${
                tab.highlight
                  ? 'text-brand-coral'
                  : isActive
                  ? 'text-brand-purple-deep dark:text-brand-purple'
                  : 'text-brand-muted'
              }`
            }
          >
            <Icon className={tab.highlight ? 'h-6 w-6' : 'h-5 w-5'} />
            <span>{tab.label}</span>
          </NavLink>
        );
      })}
    </nav>
  );
}
