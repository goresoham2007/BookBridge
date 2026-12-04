import { Link } from 'react-router-dom';
import { BookOpen, MapPin, Heart, Bookmark } from 'lucide-react';

const CONDITION_STYLES = {
  NEW: 'bg-brand-success/15 text-brand-success',
  GOOD: 'bg-brand-purple-soft text-brand-purple-deep',
  FAIR: 'bg-brand-warning/15 text-brand-warning',
};

const CONDITION_LABELS = {
  NEW: 'New',
  GOOD: 'Good',
  FAIR: 'Fair',
};

export default function BookCard({ book, onRequest, onToggleWishlist, onToggleFavorite }) {
  const coverUrl = book.images?.[0]?.url;

  return (
    <article className="w-[172px] sm:w-[186px] shrink-0 flex flex-col group">
      <div className="relative rounded-2xl overflow-hidden aspect-[3/4] bg-brand-panel dark:bg-[#2A2636] shadow-book border border-brand-border/60 dark:border-[#3A3548]">
        <Link to={`/books/${book.slug || book.id}`} className="block h-full w-full">
          {coverUrl ? (
            <img
              src={coverUrl}
              alt={`${book.title} cover`}
              loading="lazy"
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
            />
          ) : (
            <div className="h-full w-full flex flex-col items-center justify-center p-4 text-center">
              <BookOpen className="h-8 w-8 text-brand-muted mb-2" />
              <span className="text-xs font-bold text-brand-muted line-clamp-2">{book.title}</span>
            </div>
          )}
        </Link>

        <span className="absolute inset-y-0 left-0 w-2 bg-gradient-to-r from-black/20 to-transparent pointer-events-none" />

        <span
          className={`absolute top-2.5 left-2.5 rounded-full px-2.5 py-0.5 text-[10px] font-extrabold backdrop-blur bg-white/90 ${
            CONDITION_STYLES[book.condition] || CONDITION_STYLES.GOOD
          }`}
        >
          {CONDITION_LABELS[book.condition] || book.condition}
        </span>

        <div className="absolute top-2.5 right-2.5 flex flex-col gap-1.5">
          {onToggleFavorite && (
            <button
              type="button"
              onClick={() => onToggleFavorite(book)}
              aria-label={`Favorite ${book.title}`}
              className={`h-7 w-7 rounded-full flex items-center justify-center shadow-sm transition ${
                book.isFavorited
                  ? 'bg-brand-coral text-white'
                  : 'bg-white/90 text-brand-ink hover:text-brand-coral'
              }`}
            >
              <Heart className={`h-3.5 w-3.5 ${book.isFavorited ? 'fill-current' : ''}`} />
            </button>
          )}
          {onToggleWishlist && (
            <button
              type="button"
              onClick={() => onToggleWishlist(book)}
              aria-label={`Save ${book.title} to wishlist`}
              className={`h-7 w-7 rounded-full flex items-center justify-center shadow-sm transition ${
                book.isWishlisted
                  ? 'bg-brand-purple text-white'
                  : 'bg-white/90 text-brand-ink hover:text-brand-purple'
              }`}
            >
              <Bookmark className={`h-3.5 w-3.5 ${book.isWishlisted ? 'fill-current' : ''}`} />
            </button>
          )}
        </div>
      </div>

      <div className="mt-2.5 flex-1 flex flex-col justify-between">
        <div>
          <Link to={`/books/${book.slug || book.id}`}>
            <h3 className="text-sm font-extrabold text-brand-ink dark:text-[#F5EFE7] line-clamp-1 hover:text-brand-coral transition">
              {book.title}
            </h3>
          </Link>
          <p className="text-xs font-semibold text-brand-muted line-clamp-1">{book.author}</p>
        </div>

        <div className="mt-2 flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-brand-muted truncate">
            <MapPin className="h-3 w-3 text-brand-coral shrink-0" />
            {book.city}
            {typeof book.distanceKm === 'number' ? ` (${book.distanceKm} km)` : ''}
          </span>
          <button
            type="button"
            onClick={() => onRequest?.(book)}
            className="rounded-full bg-brand-coral hover:bg-brand-coral-hover text-white text-[11px] font-extrabold px-3 py-1 transition shrink-0 shadow-sm"
          >
            Request
          </button>
        </div>
      </div>
    </article>
  );
}
