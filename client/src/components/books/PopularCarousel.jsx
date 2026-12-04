import { useRef } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, BookOpen } from 'lucide-react';
import BookCard from './BookCard';
import { useI18n } from '../../i18n/index.jsx';

export default function PopularCarousel({
  books = [],
  loading = false,
  activeSort = 'recent',
  onSortChange,
  onRequestBook,
  onToggleWishlist,
  onToggleFavorite,
}) {
  const { t } = useI18n();
  const scrollerRef = useRef(null);

  const scrollByAmount = (dir) => {
    if (!scrollerRef.current) return;
    scrollerRef.current.scrollBy({ left: dir * 380, behavior: 'smooth' });
  };

  return (
    <section aria-labelledby="popular-books-heading" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <h2
            id="popular-books-heading"
            className="text-lg sm:text-xl font-extrabold text-brand-ink dark:text-[#F5EFE7]"
          >
            {activeSort === 'popular' ? t('mostRequested') : t('recentlyDonated')}
          </h2>

          <div className="inline-flex rounded-full bg-brand-shell dark:bg-[#2A2636] p-0.5 border border-brand-border dark:border-[#3A3548]">
            <button
              type="button"
              onClick={() => onSortChange?.('recent')}
              className={`rounded-full px-3 py-1 text-[11px] font-extrabold transition ${
                activeSort === 'recent'
                  ? 'bg-white dark:bg-[#3A3548] text-brand-ink dark:text-white shadow-sm'
                  : 'text-brand-muted'
              }`}
            >
              Recent
            </button>
            <button
              type="button"
              onClick={() => onSortChange?.('popular')}
              className={`rounded-full px-3 py-1 text-[11px] font-extrabold transition ${
                activeSort === 'popular'
                  ? 'bg-white dark:bg-[#3A3548] text-brand-ink dark:text-white shadow-sm'
                  : 'text-brand-muted'
              }`}
            >
              Most Requested
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Link
            to="/explore"
            className="rounded-full bg-brand-shell dark:bg-[#2A2636] border border-brand-border dark:border-[#3A3548] px-4 py-1.5 text-xs font-extrabold text-brand-ink dark:text-[#F5EFE7] hover:border-brand-coral transition"
          >
            View All
          </Link>
          <button
            type="button"
            onClick={() => scrollByAmount(-1)}
            aria-label="Scroll books left"
            className="h-8 w-8 rounded-full border border-brand-border dark:border-[#3A3548] bg-white dark:bg-[#2A2636] flex items-center justify-center text-brand-muted hover:text-brand-ink dark:hover:text-white transition"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => scrollByAmount(1)}
            aria-label="Scroll books right"
            className="h-8 w-8 rounded-full border border-brand-border dark:border-[#3A3548] bg-white dark:bg-[#2A2636] flex items-center justify-center text-brand-muted hover:text-brand-ink dark:hover:text-white transition"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {loading ? (
        <div className="flex gap-4 overflow-hidden">
          {[1, 2, 3, 4, 5].map((n) => (
            <div key={n} className="w-[172px] sm:w-[186px] shrink-0 space-y-2.5 animate-pulse">
              <div className="aspect-[3/4] rounded-2xl bg-brand-panel dark:bg-[#2A2636]" />
              <div className="h-3.5 w-3/4 rounded-full bg-brand-panel dark:bg-[#2A2636]" />
              <div className="h-3 w-1/2 rounded-full bg-brand-panel dark:bg-[#2A2636]" />
            </div>
          ))}
        </div>
      ) : books.length === 0 ? (
        <div className="rounded-card bg-brand-shell dark:bg-[#2A2636] border border-brand-border dark:border-[#3A3548] p-8 text-center">
          <BookOpen className="h-8 w-8 text-brand-muted mx-auto mb-2" />
          <p className="text-sm font-extrabold text-brand-ink dark:text-[#F5EFE7]">
            No books found in this category yet
          </p>
          <p className="text-xs font-semibold text-brand-muted mt-1">
            Be the first to share a textbook or explore all available categories.
          </p>
          <Link
            to="/donate"
            className="mt-3 inline-flex rounded-full bg-brand-coral text-white font-bold px-5 py-2 text-xs"
          >
            Donate a Book
          </Link>
        </div>
      ) : (
        <div
          ref={scrollerRef}
          className="flex gap-4 overflow-x-auto no-scrollbar pb-2 scroll-smooth"
        >
          {books.map((book) => (
            <BookCard
              key={book.id}
              book={book}
              onRequest={onRequestBook}
              onToggleWishlist={onToggleWishlist}
              onToggleFavorite={onToggleFavorite}
            />
          ))}
        </div>
      )}
    </section>
  );
}
