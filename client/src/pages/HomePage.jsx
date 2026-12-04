import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import AppShell from '../components/layout/AppShell';
import CategoryChips from '../components/books/CategoryChips';
import PopularCarousel from '../components/books/PopularCarousel';
import FeatureBanner from '../components/books/FeatureBanner';
import { booksApi } from '../api/books.api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getApiErrorMessage } from '../api/client';
import { usePageMeta } from '../hooks/usePageMeta';

const OFFLINE_STARTER_BOOKS = [
  {
    id: 'preview-1',
    slug: 'introduction-to-algorithms-cormen-pune',
    title: 'Introduction to Algorithms',
    author: 'Thomas H. Cormen',
    condition: 'GOOD',
    city: 'Pune',
    category: { slug: 'engineering', name: 'Engineering' },
    images: [{ url: 'https://covers.openlibrary.org/b/isbn/9780262033848-L.jpg' }],
  },
  {
    id: 'preview-2',
    slug: 'concepts-of-physics-vol-1-hc-verma',
    title: 'Concepts of Physics (Vol. 1)',
    author: 'H.C. Verma',
    condition: 'NEW',
    city: 'Pune',
    category: { slug: 'competitive-exams', name: 'Competitive Exams' },
    images: [{ url: 'https://covers.openlibrary.org/b/isbn/9788177091878-L.jpg' }],
  },
  {
    id: 'preview-3',
    slug: 'clean-code-robert-martin-mumbai',
    title: 'Clean Code',
    author: 'Robert C. Martin',
    condition: 'GOOD',
    city: 'Mumbai',
    category: { slug: 'engineering', name: 'Engineering' },
    images: [{ url: 'https://covers.openlibrary.org/b/isbn/9780132350884-L.jpg' }],
  },
  {
    id: 'preview-4',
    slug: 'campbell-biology-medical-reference',
    title: 'Campbell Biology',
    author: 'Lisa A. Urry',
    condition: 'GOOD',
    city: 'Mumbai',
    category: { slug: 'medical', name: 'Medical' },
    images: [{ url: 'https://covers.openlibrary.org/b/isbn/9780134093413-L.jpg' }],
  },
  {
    id: 'preview-5',
    slug: 'wings-of-fire-apj-abdul-kalam',
    title: 'Wings of Fire',
    author: 'A.P.J. Abdul Kalam',
    condition: 'NEW',
    city: 'Bengaluru',
    category: { slug: 'fiction', name: 'Fiction' },
    images: [{ url: 'https://covers.openlibrary.org/b/isbn/9788173711466-L.jpg' }],
  },
];

export default function HomePage() {
  usePageMeta({
    title: 'Donate. Share. Educate.',
    description:
      'Donate unused textbooks, exam guides, and educational materials directly to students and verified NGOs.',
    path: '/',
  });

  const navigate = useNavigate();
  const { user } = useAuth();
  const toast = useToast();

  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState('all');
  const [activeSort, setActiveSort] = useState('recent');
  const [books, setBooks] = useState([]);
  const [wishlistCount, setWishlistCount] = useState(0);
  const [impact, setImpact] = useState({ booksDonated: 0, studentsHelped: 0, cities: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      setWishlistCount(0);
      return;
    }
    booksApi
      .getWishlist()
      .then((res) => setWishlistCount(res.data?.books?.length || 0))
      .catch(() => {});
  }, [user]);

  useEffect(() => {
    let active = true;
    setLoading(true);

    booksApi
      .getHomeFeed({ category: activeCategory, sort: activeSort, limit: 12 })
      .then((res) => {
        if (!active) return;
        setBooks(res.data?.books || []);
        if (res.data?.impact) {
          setImpact(res.data.impact);
        }
      })
      .catch(() => {
        if (!active) return;
        const filtered =
          activeCategory === 'all'
            ? OFFLINE_STARTER_BOOKS
            : OFFLINE_STARTER_BOOKS.filter((b) => b.category.slug === activeCategory);
        setBooks(filtered);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [activeCategory, activeSort]);

  const handleSearchSubmit = (q) => {
    navigate(`/explore?q=${encodeURIComponent(q.trim())}`);
  };

  const handleRequestBook = (book) => {
    navigate(`/books/${book.slug || book.id}`);
  };

  const handleToggleSaved = async (kind, book) => {
    if (!user) {
      toast.info('Please sign in to save books');
      navigate('/login');
      return;
    }
    if (String(book.id).startsWith('preview-')) {
      toast.info('Connect your database & seed books to persist wishlist items.');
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
        setWishlistCount((c) => Math.max(0, c + (current ? -1 : 1)));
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
          : `Saved to ${isFav ? 'Favorites' : 'Wishlist'}`
      );
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  return (
    <AppShell
      searchValue={searchQuery}
      onSearchChange={setSearchQuery}
      onSearchSubmit={handleSearchSubmit}
      wishlistCount={wishlistCount}
      chatBooks={books}
    >
      <div className="space-y-6 pt-1">
        <CategoryChips activeSlug={activeCategory} onSelect={setActiveCategory} />

        <PopularCarousel
          books={books}
          loading={loading}
          activeSort={activeSort}
          onSortChange={setActiveSort}
          onRequestBook={handleRequestBook}
          onToggleWishlist={(b) => handleToggleSaved('wishlist', b)}
          onToggleFavorite={(b) => handleToggleSaved('favorite', b)}
        />

        <FeatureBanner impact={impact} />
      </div>
    </AppShell>
  );
}
