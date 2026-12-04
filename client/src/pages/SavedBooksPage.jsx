import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Bookmark, Heart, Trash2, BookOpen } from 'lucide-react';
import AppShell from '../components/layout/AppShell';
import { booksApi } from '../api/books.api';
import { useToast } from '../context/ToastContext';
import { getApiErrorMessage } from '../api/client';

export default function SavedBooksPage({ kind = 'wishlist' }) {
  const isFav = kind === 'favorite';
  const title = isFav ? 'Favorite Books' : 'Saved & Wishlist';
  const toast = useToast();
  const navigate = useNavigate();

  const [books, setBooks] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadItems = useCallback(async () => {
    setLoading(true);
    try {
      const res = isFav ? await booksApi.getFavorites() : await booksApi.getWishlist();
      setBooks(res.data?.books || []);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [isFav, toast]);

  useEffect(() => {
    loadItems();
  }, [loadItems]);

  const handleRemove = async (bookId) => {
    try {
      if (isFav) await booksApi.removeFromFavorites(bookId);
      else await booksApi.removeFromWishlist(bookId);
      setBooks((prev) => prev.filter((b) => b.id !== bookId));
      toast.info(`Removed from ${isFav ? 'Favorites' : 'Wishlist'}`);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  return (
    <AppShell wishlistCount={!isFav ? books.length : 0}>
      <div className="pt-2 space-y-5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            {isFav ? (
              <Heart className="h-6 w-6 text-brand-coral" />
            ) : (
              <Bookmark className="h-6 w-6 text-brand-purple" />
            )}
            <h1 className="text-2xl font-extrabold text-brand-ink dark:text-[#F5EFE7]">{title}</h1>
          </div>
          <Link
            to="/explore"
            className="rounded-full bg-brand-shell dark:bg-[#2A2636] border border-brand-border px-4 py-2 text-xs font-bold text-brand-ink dark:text-[#F5EFE7]"
          >
            Browse More
          </Link>
        </div>

        {loading ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-36 rounded-card bg-brand-shell dark:bg-[#2A2636] animate-pulse" />
            ))}
          </div>
        ) : books.length === 0 ? (
          <div className="rounded-card bg-brand-shell dark:bg-[#2A2636] border border-brand-border dark:border-[#3A3548] p-10 text-center">
            <BookOpen className="h-10 w-10 text-brand-muted mx-auto mb-3" />
            <h2 className="text-lg font-extrabold text-brand-ink dark:text-[#F5EFE7]">
              Nothing saved here yet
            </h2>
            <p className="text-xs font-semibold text-brand-muted mt-1">
              Explore donated books and tap the {isFav ? 'heart' : 'bookmark'} icon to keep them
              handy.
            </p>
            <button
              type="button"
              onClick={() => navigate('/explore')}
              className="mt-4 rounded-full bg-brand-coral text-white font-bold px-6 py-2.5 text-xs"
            >
              Explore Books
            </button>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {books.map((book) => (
              <article
                key={book.id}
                className="rounded-card bg-brand-shell dark:bg-[#2A2636] border border-brand-border dark:border-[#3A3548] p-4 flex gap-3.5 items-center"
              >
                <Link to={`/books/${book.slug || book.id}`} className="shrink-0">
                  {book.images?.[0]?.url ? (
                    <img
                      src={book.images[0].url}
                      alt={book.title}
                      className="h-24 w-18 rounded-xl object-cover shadow-book"
                    />
                  ) : (
                    <div className="h-24 w-16 rounded-xl bg-brand-panel flex items-center justify-center">
                      <BookOpen className="h-5 w-5 text-brand-muted" />
                    </div>
                  )}
                </Link>

                <div className="min-w-0 flex-1">
                  <Link
                    to={`/books/${book.slug || book.id}`}
                    className="text-sm font-extrabold text-brand-ink dark:text-[#F5EFE7] line-clamp-1 hover:text-brand-coral"
                  >
                    {book.title}
                  </Link>
                  <p className="text-xs font-semibold text-brand-muted truncate">{book.author}</p>
                  <p className="text-[11px] font-bold text-brand-muted mt-1">
                    {book.city} • {book.condition}
                  </p>
                  <div className="mt-2.5 flex items-center gap-2">
                    <Link
                      to={`/books/${book.slug || book.id}`}
                      className="rounded-full bg-brand-coral text-white px-3 py-1 text-[11px] font-bold"
                    >
                      View
                    </Link>
                    <button
                      type="button"
                      onClick={() => handleRemove(book.id)}
                      aria-label={`Remove ${book.title}`}
                      className="rounded-full border border-brand-border bg-white dark:bg-[#211E2B] p-1.5 text-brand-muted hover:text-brand-coral"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
