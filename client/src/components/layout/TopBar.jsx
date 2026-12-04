import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search, BookmarkCheck, MessageCircle, Menu } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useI18n } from '../../i18n/index.jsx';

export default function TopBar({
  searchValue = '',
  onSearchChange,
  onSearchSubmit,
  wishlistCount = 0,
  chatOpen = true,
  onToggleChat,
}) {
  const { user } = useAuth();
  const { lang, setLang, t } = useI18n();
  const navigate = useNavigate();
  const [localQuery, setLocalQuery] = useState(searchValue);

  const query = onSearchChange ? searchValue : localQuery;
  const setQuery = onSearchChange || setLocalQuery;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (onSearchSubmit) {
      onSearchSubmit(query);
    } else {
      navigate(`/explore?q=${encodeURIComponent(query.trim())}`);
    }
  };

  return (
    <header className="px-4 sm:px-7 pt-5 pb-3 flex items-center gap-2.5 sm:gap-3">
      <Link
        to="/"
        className="md:hidden h-10 w-10 rounded-full bg-brand-coral text-white font-extrabold text-xs flex items-center justify-center shrink-0 shadow-card"
        aria-label="BookBridge Home"
      >
        BB
      </Link>

      <form onSubmit={handleSubmit} className="flex-1 flex items-center gap-2 sm:gap-3 min-w-0">
        <div className="flex-1 flex items-center gap-2.5 rounded-full bg-brand-shell dark:bg-[#2A2636] border border-brand-border dark:border-[#3A3548] px-4 py-2.5 focus-within:ring-2 focus-within:ring-brand-purple">
          <Search className="h-4 w-4 text-brand-muted shrink-0" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('searchPlaceholder')}
            aria-label="Search for books"
            className="w-full bg-transparent text-sm font-semibold text-brand-ink dark:text-[#F5EFE7] placeholder:text-brand-muted focus:outline-none"
          />
        </div>

        <button
          type="submit"
          className="rounded-full bg-rainbow-search text-white font-extrabold text-xs sm:text-sm px-5 sm:px-7 py-2.5 shadow-card hover:opacity-95 transition shrink-0"
        >
          {t('searchBtn')}
        </button>
      </form>

      <select
        aria-label="Select language"
        value={lang}
        onChange={(e) => setLang(e.target.value)}
        className="hidden sm:block rounded-full border border-brand-border dark:border-[#3A3548] bg-brand-shell dark:bg-[#2A2636] px-2.5 py-2 text-[11px] font-extrabold text-brand-ink dark:text-[#F5EFE7]"
      >
        <option value="en">EN</option>
        <option value="hi">हिं</option>
        <option value="mr">म</option>
      </select>

      <Link
        to="/wishlist"
        title="Requests & Saved Books"
        aria-label="Requests and Wishlist"
        className="relative h-10 w-10 rounded-full bg-brand-shell dark:bg-[#2A2636] border border-brand-border dark:border-[#3A3548] flex items-center justify-center text-brand-ink dark:text-[#F5EFE7] hover:border-brand-coral transition shrink-0"
      >
        <BookmarkCheck className="h-4 w-4" />
        {wishlistCount > 0 && (
          <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-brand-coral text-white text-[10px] font-extrabold flex items-center justify-center shadow">
            {wishlistCount}
          </span>
        )}
      </Link>

      {onToggleChat && (
        <button
          type="button"
          onClick={onToggleChat}
          title={chatOpen ? 'Collapse chat' : 'Open chat'}
          aria-label={chatOpen ? 'Collapse chat' : 'Open chat'}
          className={`h-10 w-10 rounded-full border flex items-center justify-center transition shrink-0 ${
            chatOpen
              ? 'lg:hidden bg-brand-purple text-white border-brand-purple'
              : 'bg-brand-shell dark:bg-[#2A2636] border-brand-border dark:border-[#3A3548] text-brand-ink dark:text-[#F5EFE7]'
          }`}
        >
          <MessageCircle className="h-4 w-4" />
        </button>
      )}

      {user ? (
        <Link
          to="/profile"
          title={user.profile?.fullName || 'Profile'}
          className="hidden sm:flex h-10 w-10 rounded-full overflow-hidden border-2 border-brand-border dark:border-[#3A3548] shrink-0 bg-brand-panel"
        >
          <img
            src={
              user.profile?.avatarUrl ||
              `https://api.dicebear.com/9.x/initials/svg?seed=${encodeURIComponent(
                user.profile?.fullName || user.email
              )}`
            }
            alt={user.profile?.fullName || 'User avatar'}
            className="h-full w-full object-cover"
          />
        </Link>
      ) : (
        <Link
          to="/login"
          className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-brand-ink dark:bg-brand-purple text-white font-bold text-xs px-4 py-2.5 shrink-0 hover:opacity-90 transition"
        >
          <Menu className="h-3.5 w-3.5 sm:hidden" />
          Sign In
        </Link>
      )}
    </header>
  );
}
