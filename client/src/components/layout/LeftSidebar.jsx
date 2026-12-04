import { Link, NavLink } from 'react-router-dom';
import {
  Home,
  Bookmark,
  Heart,
  BookOpen,
  Bell,
  Moon,
  Sun,
  Plus,
  Compass,
  ClipboardList,
  Shield,
  HandHeart,
} from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import { useI18n } from '../../i18n/index.jsx';

export default function LeftSidebar({ unreadNotifications = 0 }) {
  const { isDark, toggleTheme } = useTheme();
  const { user } = useAuth();
  const { t } = useI18n();

  const navItems = [
    { to: '/', label: 'Home', icon: Home, end: true },
    { to: '/explore', label: 'Explore Books', icon: Compass },
    { to: '/wanted', label: t('wantedBoard'), icon: HandHeart },
    { to: '/wishlist', label: 'Saved / Wishlist', icon: Bookmark },
    { to: '/favorites', label: 'Favorites', icon: Heart },
    { to: '/requests', label: 'Requests & Tracking', icon: ClipboardList },
    { to: '/my-donations', label: 'My Donations', icon: BookOpen },
    { to: '/notifications', label: 'Notifications', icon: Bell, badge: unreadNotifications },
    ...(user?.role === 'ADMIN' ? [{ to: '/admin', label: 'Admin Panel', icon: Shield }] : []),
  ];

  return (
    <aside
      aria-label="Primary sidebar navigation"
      className="hidden md:flex flex-col items-center justify-between w-[76px] shrink-0 bg-brand-panel dark:bg-[#181520] py-5 border-r border-brand-border dark:border-[#2E293B]"
    >
      <div className="flex flex-col items-center gap-6">
        <Link
          to={user ? '/profile' : '/'}
          title={user ? user.profile?.fullName || 'My Profile' : 'BookBridge'}
          className="h-11 w-11 rounded-full overflow-hidden border-2 border-white dark:border-[#322C42] shadow-card bg-brand-coral flex items-center justify-center text-white font-extrabold text-sm"
        >
          {user?.profile?.avatarUrl ? (
            <img
              src={user.profile.avatarUrl}
              alt={user.profile.fullName || 'Profile avatar'}
              className="h-full w-full object-cover"
            />
          ) : (
            <span>BB</span>
          )}
        </Link>

        <nav className="flex flex-col items-center gap-2.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                title={item.label}
                aria-label={item.label}
                className={({ isActive }) =>
                  `relative h-11 w-11 rounded-2xl flex items-center justify-center transition ${
                    isActive
                      ? 'bg-white dark:bg-[#2A2636] text-brand-coral shadow-card'
                      : 'text-brand-muted hover:text-brand-ink dark:hover:text-white hover:bg-white/60 dark:hover:bg-[#2A2636]/60'
                  }`
                }
              >
                <Icon className="h-5 w-5" />
                {item.badge > 0 && (
                  <span className="absolute top-1.5 right-1.5 min-w-[16px] h-4 px-1 rounded-full bg-brand-coral text-white text-[10px] font-extrabold flex items-center justify-center">
                    {item.badge > 9 ? '9+' : item.badge}
                  </span>
                )}
              </NavLink>
            );
          })}

          <button
            type="button"
            onClick={toggleTheme}
            title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            className="h-11 w-11 rounded-2xl flex items-center justify-center text-brand-muted hover:text-brand-ink dark:hover:text-white hover:bg-white/60 dark:hover:bg-[#2A2636]/60 transition"
          >
            {isDark ? <Sun className="h-5 w-5 text-brand-warning" /> : <Moon className="h-5 w-5" />}
          </button>
        </nav>
      </div>

      <Link
        to="/donate"
        title="Donate a Book"
        className="group w-11 rounded-full bg-brand-purple hover:bg-brand-purple-deep text-white py-3.5 px-2 flex flex-col items-center gap-2.5 shadow-card transition"
      >
        <span className="h-7 w-7 rounded-full bg-white/20 flex items-center justify-center">
          <Plus className="h-4 w-4" />
        </span>
        <span className="[writing-mode:vertical-rl] rotate-180 text-[11px] font-extrabold tracking-wide whitespace-nowrap">
          {t('donateBook')}
        </span>
      </Link>
    </aside>
  );
}
