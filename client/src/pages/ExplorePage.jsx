import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { SlidersHorizontal, Navigation, BookOpen, X, Map as MapIcon, LayoutGrid } from 'lucide-react';
import AppShell from '../components/layout/AppShell';
import CategoryChips from '../components/books/CategoryChips';
import BookCard from '../components/books/BookCard';
import BookMapViewer from '../components/map/BookMapViewer';
import { booksApi } from '../api/books.api';
import { userApi } from '../api/auth.api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getApiErrorMessage } from '../api/client';

export default function ExplorePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const toast = useToast();

  const [searchInput, setSearchInput] = useState(searchParams.get('q') || '');
  const [showFilters, setShowFilters] = useState(false);
  const [viewMode, setViewMode] = useState('grid'); // 'grid' | 'map'
  const [categories, setCategories] = useState([]);
  const [locations, setLocations] = useState([]);
  const [books, setBooks] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [coords, setCoords] = useState({ lat: undefined, lng: undefined });

  const activeCategory = searchParams.get('category') || 'all';
  const activeSort = searchParams.get('sort') || 'newest';
  const activeCity = searchParams.get('city') || '';
  const activeCondition = searchParams.get('condition') || '';
  const activeLanguage = searchParams.get('language') || '';
  const activeClass = searchParams.get('classOrSemester') || '';
  const activeBoard = searchParams.get('board') || '';
  const activeSubject = searchParams.get('subject') || '';
  const activeRadius = searchParams.get('radiusKm') || '';
  const activePage = Number(searchParams.get('page')) || 1;

  useEffect(() => {
    booksApi
      .getCategories()
      .then((res) => setCategories(res.data?.categories || []))
      .catch(() => {});
    userApi
      .getLocations()
      .then((res) => setLocations(res.data?.locations || []))
      .catch(() => {});
  }, []);

  const updateParams = (updates, resetPage = true) => {
    const next = new URLSearchParams(searchParams);
    Object.entries(updates).forEach(([k, v]) => {
      if (v === undefined || v === null || v === '' || (k === 'category' && v === 'all')) {
        next.delete(k);
      } else {
        next.set(k, String(v));
      }
    });
    if (resetPage) next.set('page', '1');
    setSearchParams(next);
  };

  const fetchBooks = useCallback(async () => {
    setLoading(true);
    try {
      const params = {
        q: searchParams.get('q') || undefined,
        category: activeCategory !== 'all' ? activeCategory : undefined,
        subject: activeSubject || undefined,
        classOrSemester: activeClass || undefined,
        board: activeBoard || undefined,
        condition: activeCondition || undefined,
        language: activeLanguage || undefined,
        city: activeCity || undefined,
        sort: activeSort,
        page: activePage,
        limit: 12,
        ...(coords.lat !== undefined ? { lat: coords.lat, lng: coords.lng } : {}),
        ...(activeRadius ? { radiusKm: Number(activeRadius) } : {}),
      };
      const res = await booksApi.searchBooks(params);
      setBooks(res.data?.books || []);
      setPagination(res.data?.pagination || { page: 1, totalPages: 1, total: 0 });
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to load books'));
    } finally {
      setLoading(false);
    }
  }, [
    searchParams,
    activeCategory,
    activeSubject,
    activeClass,
    activeBoard,
    activeCondition,
    activeLanguage,
    activeCity,
    activeSort,
    activePage,
    activeRadius,
    coords,
    toast,
  ]);

  useEffect(() => {
    fetchBooks();
  }, [fetchBooks]);

  const handleLocateMe = () => {
    if (!navigator.geolocation) {
      toast.error('Geolocation is not supported by your browser');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        updateParams({ sort: 'nearest' });
        toast.success('Sorted by nearest books to your location');
      },
      () => {
        toast.error('Location permission denied. Select a city filter instead.');
      }
    );
  };

  const handleToggleSaved = async (kind, book) => {
    if (!user) {
      toast.info('Please sign in to save books');
      navigate('/login');
      return;
    }
    const isFav = kind === 'favorite';
    const current = isFav ? book.isFavorited : book.isWishlisted;
    try {
      if (isFav) {
        if (current) await booksApi.removeFromFavorites(book.id);
        else await booksApi.addToFavorites(book.id);
      } else {
        if (current) await booksApi.removeFromWishlist(book.id);
        else await booksApi.addToWishlist(book.id);
      }
      setBooks((prev) =>
        prev.map((item) =>
          item.id === book.id
            ? {
                ...item,
                ...(isFav ? { isFavorited: !current } : { isWishlisted: !current }),
              }
            : item
        )
      );
      toast.success(
        current
          ? `Removed from ${isFav ? 'Favorites' : 'Wishlist'}`
          : `Added to ${isFav ? 'Favorites' : 'Wishlist'}`
      );
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const selectedCatObj = categories.find((c) => c.slug === activeCategory);
  const subjects = selectedCatObj?.subjects || [];

  return (
    <AppShell
      searchValue={searchInput}
      onSearchChange={setSearchInput}
      onSearchSubmit={(val) => updateParams({ q: val.trim() })}
      chatBooks={books}
    >
      <div className="space-y-5 pt-1">
        <CategoryChips
          activeSlug={activeCategory}
          onSelect={(slug) => updateParams({ category: slug, subject: '' })}
        />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-extrabold text-brand-ink dark:text-[#F5EFE7]">
              Explore Donated Books
            </h1>
            <p className="text-xs font-semibold text-brand-muted">
              {pagination.total} listing{pagination.total === 1 ? '' : 's'} available
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleLocateMe}
              className="rounded-full border border-brand-border dark:border-[#3A3548] bg-brand-shell dark:bg-[#2A2636] px-3.5 py-2 text-xs font-bold text-brand-ink dark:text-[#F5EFE7] inline-flex items-center gap-1.5 hover:border-brand-purple transition"
            >
              <Navigation className="h-3.5 w-3.5 text-brand-purple" />
              Nearby First
            </button>

            <select
              aria-label="Sort books"
              value={activeSort}
              onChange={(e) => updateParams({ sort: e.target.value })}
              className="rounded-full border border-brand-border dark:border-[#3A3548] bg-brand-shell dark:bg-[#2A2636] px-3.5 py-2 text-xs font-bold text-brand-ink dark:text-[#F5EFE7]"
            >
              <option value="newest">Sort: Newest</option>
              <option value="nearest">Sort: Nearest</option>
              <option value="relevance">Sort: Relevance</option>
              <option value="popular">Sort: Most Requested</option>
            </select>

            <button
              type="button"
              onClick={() => setViewMode((m) => (m === 'grid' ? 'map' : 'grid'))}
              className={`rounded-full px-4 py-2 text-xs font-extrabold inline-flex items-center gap-1.5 border transition ${
                viewMode === 'map'
                  ? 'bg-brand-coral text-white border-brand-coral shadow-card'
                  : 'bg-brand-shell dark:bg-[#2A2636] text-brand-ink dark:text-[#F5EFE7] border-brand-border dark:border-[#3A3548]'
              }`}
            >
              {viewMode === 'map' ? (
                <>
                  <LayoutGrid className="h-3.5 w-3.5" />
                  Grid View
                </>
              ) : (
                <>
                  <MapIcon className="h-3.5 w-3.5 text-brand-coral" />
                  Live Map
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => setShowFilters((v) => !v)}
              className="rounded-full bg-brand-purple-soft dark:bg-[#2A2636] text-brand-purple-deep dark:text-white px-4 py-2 text-xs font-extrabold inline-flex items-center gap-1.5"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              Filters
            </button>
          </div>
        </div>

        {showFilters && (
          <div className="rounded-card bg-brand-shell dark:bg-[#2A2636] border border-brand-border dark:border-[#3A3548] p-4 grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label className="block text-[11px] font-bold uppercase text-brand-muted mb-1">
                City
              </label>
              <input
                list="explore-cities"
                value={activeCity}
                onChange={(e) => updateParams({ city: e.target.value })}
                placeholder="Any city"
                className="w-full rounded-full border border-brand-border dark:border-[#3A3548] bg-white dark:bg-[#211E2B] px-3.5 py-2 text-xs font-semibold"
              />
              <datalist id="explore-cities">
                {locations.map((loc) => (
                  <option key={loc.id} value={loc.city} />
                ))}
              </datalist>
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase text-brand-muted mb-1">
                Condition
              </label>
              <select
                value={activeCondition}
                onChange={(e) => updateParams({ condition: e.target.value })}
                className="w-full rounded-full border border-brand-border dark:border-[#3A3548] bg-white dark:bg-[#211E2B] px-3.5 py-2 text-xs font-semibold"
              >
                <option value="">Any condition</option>
                <option value="NEW">New</option>
                <option value="GOOD">Good</option>
                <option value="FAIR">Fair</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase text-brand-muted mb-1">
                Subject
              </label>
              <select
                value={activeSubject}
                onChange={(e) => updateParams({ subject: e.target.value })}
                className="w-full rounded-full border border-brand-border dark:border-[#3A3548] bg-white dark:bg-[#211E2B] px-3.5 py-2 text-xs font-semibold"
              >
                <option value="">All subjects</option>
                {subjects.map((sub) => (
                  <option key={sub.id} value={sub.slug}>
                    {sub.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase text-brand-muted mb-1">
                Language
              </label>
              <input
                type="text"
                value={activeLanguage}
                onChange={(e) => updateParams({ language: e.target.value })}
                placeholder="English, Hindi, Marathi"
                className="w-full rounded-full border border-brand-border dark:border-[#3A3548] bg-white dark:bg-[#211E2B] px-3.5 py-2 text-xs font-semibold"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase text-brand-muted mb-1">
                Class / Semester
              </label>
              <input
                type="text"
                value={activeClass}
                onChange={(e) => updateParams({ classOrSemester: e.target.value })}
                placeholder="Class 10, Sem 3..."
                className="w-full rounded-full border border-brand-border dark:border-[#3A3548] bg-white dark:bg-[#211E2B] px-3.5 py-2 text-xs font-semibold"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase text-brand-muted mb-1">
                Board / University
              </label>
              <input
                type="text"
                value={activeBoard}
                onChange={(e) => updateParams({ board: e.target.value })}
                placeholder="CBSE, NCERT, SPPU..."
                className="w-full rounded-full border border-brand-border dark:border-[#3A3548] bg-white dark:bg-[#211E2B] px-3.5 py-2 text-xs font-semibold"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase text-brand-muted mb-1">
                Max Distance
              </label>
              <select
                value={activeRadius}
                onChange={(e) => updateParams({ radiusKm: e.target.value })}
                className="w-full rounded-full border border-brand-border dark:border-[#3A3548] bg-white dark:bg-[#211E2B] px-3.5 py-2 text-xs font-semibold"
              >
                <option value="">Any distance</option>
                <option value="15">Within 15 km</option>
                <option value="50">Within 50 km</option>
                <option value="200">Within 200 km</option>
              </select>
            </div>

            <div className="flex items-end">
              <button
                type="button"
                onClick={() => {
                  setSearchInput('');
                  setCoords({ lat: undefined, lng: undefined });
                  setSearchParams({});
                }}
                className="w-full rounded-full border border-brand-coral/40 text-brand-coral font-bold py-2 text-xs inline-flex items-center justify-center gap-1 hover:bg-brand-coral hover:text-white transition"
              >
                <X className="h-3.5 w-3.5" />
                Clear Filters
              </button>
            </div>
          </div>
        )}

        {loading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-5">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
              <div key={n} className="space-y-2 animate-pulse">
                <div className="aspect-[3/4] rounded-2xl bg-brand-panel dark:bg-[#2A2636]" />
                <div className="h-3.5 w-3/4 rounded-full bg-brand-panel dark:bg-[#2A2636]" />
                <div className="h-3 w-1/2 rounded-full bg-brand-panel dark:bg-[#2A2636]" />
              </div>
            ))}
          </div>
        ) : books.length === 0 ? (
          <div className="rounded-card bg-brand-shell dark:bg-[#2A2636] border border-brand-border dark:border-[#3A3548] p-10 text-center">
            <BookOpen className="h-10 w-10 text-brand-muted mx-auto mb-3" />
            <h2 className="text-lg font-extrabold text-brand-ink dark:text-[#F5EFE7]">
              No matching books found
            </h2>
            <p className="text-xs font-semibold text-brand-muted mt-1">
              Try widening your city or clearing filters, or post on the Wanted board.
            </p>
          </div>
        ) : viewMode === 'map' ? (
          <BookMapViewer books={books} heightClass="h-[460px]" enableLiveTracking />
        ) : (
          <div className="flex flex-wrap gap-5">
            {books.map((book) => (
              <BookCard
                key={book.id}
                book={book}
                onRequest={(b) => navigate(`/books/${b.slug || b.id}`)}
                onToggleWishlist={(b) => handleToggleSaved('wishlist', b)}
                onToggleFavorite={(b) => handleToggleSaved('favorite', b)}
              />
            ))}
          </div>
        )}

        {pagination.totalPages > 1 && (
          <div className="flex items-center justify-center gap-3 pt-4">
            <button
              type="button"
              disabled={activePage <= 1}
              onClick={() => updateParams({ page: activePage - 1 }, false)}
              className="rounded-full border border-brand-border bg-white dark:bg-[#2A2636] px-4 py-2 text-xs font-bold disabled:opacity-40"
            >
              Previous
            </button>
            <span className="text-xs font-extrabold text-brand-muted">
              Page {pagination.page} of {pagination.totalPages}
            </span>
            <button
              type="button"
              disabled={activePage >= pagination.totalPages}
              onClick={() => updateParams({ page: activePage + 1 }, false)}
              className="rounded-full border border-brand-border bg-white dark:bg-[#2A2636] px-4 py-2 text-xs font-bold disabled:opacity-40"
            >
              Next
            </button>
          </div>
        )}
      </div>
    </AppShell>
  );
}
