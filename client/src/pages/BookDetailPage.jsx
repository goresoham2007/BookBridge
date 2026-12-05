import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Bookmark,
  Heart,
  MapPin,
  Share2,
  ShieldCheck,
  Star,
  BookOpen,
  MessageCircle,
  Flag,
  Ban,
} from 'lucide-react';
import AppShell from '../components/layout/AppShell';
import RequestBookModal from '../components/requests/RequestBookModal';
import DonorTipNotice from '../components/requests/DonorTipNotice';
import ReportModal from '../components/safety/ReportModal';
import BookMapViewer from '../components/map/BookMapViewer';
import { booksApi } from '../api/books.api';
import { safetyApi } from '../api/admin.api';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { useToast } from '../context/ToastContext';
import { getApiErrorMessage } from '../api/client';
import { usePageMeta } from '../hooks/usePageMeta';

export default function BookDetailPage() {
  const { idOrSlug } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { openChatWith } = useSocket();
  const toast = useToast();

  const [book, setBook] = useState(null);
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [loading, setLoading] = useState(true);
  const [showRequestModal, setShowRequestModal] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);

  usePageMeta({
    title: book ? `${book.title} by ${book.author}` : 'Book Details',
    description: book
      ? `Free donated copy of ${book.title} (${book.condition}) available in ${book.city}.`
      : 'Browse donated books on BookBridge.',
    path: `/books/${idOrSlug}`,
  });

  useEffect(() => {
    let active = true;
    setLoading(true);
    booksApi
      .getBookDetail(idOrSlug)
      .then((res) => {
        if (!active) return;
        setBook(res.data.book);
        setActiveImageIdx(0);
      })
      .catch((err) => {
        if (!active) return;
        toast.error(getApiErrorMessage(err, 'Book listing not found'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [idOrSlug, toast]);

  const handleToggleSaved = async (kind) => {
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
      setBook((prev) => ({
        ...prev,
        ...(isFav ? { isFavorited: !current } : { isWishlisted: !current }),
      }));
      toast.success(
        current
          ? `Removed from ${isFav ? 'Favorites' : 'Wishlist'}`
          : `Added to ${isFav ? 'Favorites' : 'Wishlist'}`
      );
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      toast.success('Book link copied to clipboard!');
    } catch {
      toast.info('Copy the browser URL to share this book');
    }
  };

  return (
    <AppShell>
      <div className="pt-2 space-y-5">
        <Link
          to="/explore"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-brand-muted hover:text-brand-ink dark:hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Explore
        </Link>

        {loading ? (
          <div className="rounded-card bg-brand-shell dark:bg-[#2A2636] p-8 h-80 animate-pulse" />
        ) : !book ? (
          <div className="rounded-card bg-brand-shell dark:bg-[#2A2636] p-10 text-center">
            <BookOpen className="h-10 w-10 text-brand-muted mx-auto mb-2" />
            <h1 className="text-lg font-extrabold text-brand-ink dark:text-[#F5EFE7]">
              Book listing unavailable
            </h1>
          </div>
        ) : (
          <div className="grid lg:grid-cols-12 gap-6">
            <div className="lg:col-span-5 space-y-3">
              <div className="aspect-[3/4] rounded-[24px] overflow-hidden bg-brand-panel dark:bg-[#2A2636] border border-brand-border dark:border-[#3A3548] shadow-book">
                {book.images?.[activeImageIdx]?.url ? (
                  <img
                    src={book.images[activeImageIdx].url}
                    alt={book.title}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="h-full w-full flex items-center justify-center">
                    <BookOpen className="h-12 w-12 text-brand-muted" />
                  </div>
                )}
              </div>

              {book.images?.length > 1 && (
                <div className="flex gap-2 overflow-x-auto">
                  {book.images.map((img, idx) => (
                    <button
                      key={img.id || idx}
                      type="button"
                      onClick={() => setActiveImageIdx(idx)}
                      className={`h-16 w-12 rounded-xl overflow-hidden border-2 shrink-0 ${
                        idx === activeImageIdx ? 'border-brand-coral' : 'border-transparent opacity-70'
                      }`}
                    >
                      <img src={img.url} alt="" className="h-full w-full object-cover" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="lg:col-span-7 space-y-5">
              <div>
                <div className="flex flex-wrap items-center gap-2 mb-2">
                  <span className="rounded-full bg-brand-purple-soft text-brand-purple-deep px-3 py-1 text-xs font-extrabold">
                    {book.category?.name}
                  </span>
                  <span className="rounded-full bg-brand-shell dark:bg-[#2A2636] border border-brand-border dark:border-[#3A3548] px-3 py-1 text-xs font-bold text-brand-ink dark:text-[#F5EFE7]">
                    Condition: {book.condition}
                  </span>
                  <span className="rounded-full bg-brand-success/15 text-brand-success px-3 py-1 text-xs font-extrabold">
                    {book.availableQuantity} available
                  </span>
                </div>

                <h1 className="text-2xl sm:text-3xl font-extrabold text-brand-ink dark:text-[#F5EFE7]">
                  {book.title}
                </h1>
                <p className="text-sm font-bold text-brand-muted mt-1">by {book.author}</p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 rounded-card bg-brand-shell dark:bg-[#2A2636] border border-brand-border dark:border-[#3A3548] p-4 text-xs">
                <div>
                  <p className="text-brand-muted font-bold">City / Area</p>
                  <p className="font-extrabold text-brand-ink dark:text-[#F5EFE7] mt-0.5 flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5 text-brand-coral" />
                    {book.area ? `${book.area}, ` : ''}
                    {book.city}
                  </p>
                </div>
                <div>
                  <p className="text-brand-muted font-bold">Handover Mode</p>
                  <p className="font-extrabold text-brand-ink dark:text-[#F5EFE7] mt-0.5">
                    {book.handoverMode}
                  </p>
                </div>
                <div>
                  <p className="text-brand-muted font-bold">Language</p>
                  <p className="font-extrabold text-brand-ink dark:text-[#F5EFE7] mt-0.5">
                    {book.language}
                  </p>
                </div>
                {book.classOrSemester && (
                  <div>
                    <p className="text-brand-muted font-bold">Class / Semester</p>
                    <p className="font-extrabold text-brand-ink dark:text-[#F5EFE7] mt-0.5">
                      {book.classOrSemester}
                    </p>
                  </div>
                )}
                {book.boardOrUniversity && (
                  <div>
                    <p className="text-brand-muted font-bold">Board / University</p>
                    <p className="font-extrabold text-brand-ink dark:text-[#F5EFE7] mt-0.5">
                      {book.boardOrUniversity}
                    </p>
                  </div>
                )}
                {book.isbn && (
                  <div>
                    <p className="text-brand-muted font-bold">ISBN</p>
                    <p className="font-extrabold text-brand-ink dark:text-[#F5EFE7] mt-0.5">
                      {book.isbn}
                    </p>
                  </div>
                )}
              </div>

              {book.description && (
                <div>
                  <h2 className="text-xs font-extrabold uppercase text-brand-muted mb-1">
                    About this donation
                  </h2>
                  <p className="text-sm font-semibold text-brand-ink dark:text-[#F5EFE7] leading-relaxed">
                    {book.description}
                  </p>
                </div>
              )}

              {book.bulkDetails && (
                <div className="rounded-2xl bg-brand-purple-soft/50 border border-brand-purple/25 p-4">
                  <h2 className="text-xs font-extrabold uppercase text-brand-purple-deep mb-1">
                    Included in Bulk Bundle
                  </h2>
                  <p className="text-sm font-semibold text-brand-ink">{book.bulkDetails}</p>
                </div>
              )}

              <div className="rounded-card bg-white dark:bg-[#2A2636] border border-brand-border dark:border-[#3A3548] p-4 flex items-center justify-between gap-4 shadow-card">
                <div className="flex items-center gap-3">
                  <img
                    src={
                      book.donor?.profile?.avatarUrl ||
                      `https://api.dicebear.com/9.x/initials/svg?seed=${encodeURIComponent(
                        book.donor?.profile?.fullName || 'Donor'
                      )}`
                    }
                    alt={book.donor?.profile?.fullName || 'Donor'}
                    className="h-11 w-11 rounded-full object-cover border border-brand-border"
                  />
                  <div>
                    <div className="flex items-center gap-1.5">
                      <p className="text-sm font-extrabold text-brand-ink dark:text-[#F5EFE7]">
                        {book.donor?.profile?.fullName || 'Community Donor'}
                      </p>
                      {book.donor?.profile?.isNgoVerified && (
                        <ShieldCheck className="h-4 w-4 text-brand-success" title="Verified NGO" />
                      )}
                    </div>
                    <p className="text-xs font-semibold text-brand-muted flex items-center gap-2">
                      <span>{book.donor?.profile?.booksDonatedCount || 0} donated</span>
                      {book.donor?.profile?.ratingAvg > 0 && (
                        <span className="inline-flex items-center gap-0.5 text-brand-warning font-bold">
                          <Star className="h-3 w-3 fill-current" />
                          {book.donor.profile.ratingAvg.toFixed(1)}
                        </span>
                      )}
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    if (!user) {
                      toast.info('Please sign in to request this book');
                      navigate('/login');
                      return;
                    }
                    setShowRequestModal(true);
                  }}
                  className="rounded-full bg-brand-coral hover:bg-brand-coral-hover text-white font-extrabold px-7 py-3 text-sm shadow-card transition"
                >
                  Request This Book
                </button>

                <button
                  type="button"
                  onClick={() => handleToggleSaved('wishlist')}
                  className={`rounded-full border px-4 py-2.5 text-xs font-extrabold inline-flex items-center gap-1.5 transition ${
                    book.isWishlisted
                      ? 'bg-brand-purple text-white border-brand-purple'
                      : 'border-brand-border bg-brand-shell dark:bg-[#2A2636] text-brand-ink dark:text-[#F5EFE7]'
                  }`}
                >
                  <Bookmark className="h-4 w-4" />
                  {book.isWishlisted ? 'Saved' : 'Save'}
                </button>

                <button
                  type="button"
                  onClick={() => handleToggleSaved('favorite')}
                  className={`rounded-full border px-4 py-2.5 text-xs font-extrabold inline-flex items-center gap-1.5 transition ${
                    book.isFavorited
                      ? 'bg-brand-coral text-white border-brand-coral'
                      : 'border-brand-border bg-brand-shell dark:bg-[#2A2636] text-brand-ink dark:text-[#F5EFE7]'
                  }`}
                >
                  <Heart className="h-4 w-4" />
                  {book.isFavorited ? 'Favorited' : 'Favorite'}
                </button>

                <button
                  type="button"
                  onClick={async () => {
                    if (!user) {
                      toast.info('Please sign in to message the donor');
                      navigate('/login');
                      return;
                    }
                    try {
                      await openChatWith({ recipientId: book.donorId, bookId: book.id });
                    } catch (err) {
                      toast.error(getApiErrorMessage(err));
                    }
                  }}
                  className="rounded-full border border-brand-purple bg-brand-purple-soft text-brand-purple-deep px-4 py-2.5 text-xs font-extrabold inline-flex items-center gap-1.5"
                >
                  <MessageCircle className="h-4 w-4" />
                  Message Donor
                </button>

                <button
                  type="button"
                  onClick={handleShare}
                  className="rounded-full border border-brand-border bg-brand-shell dark:bg-[#2A2636] px-4 py-2.5 text-xs font-extrabold text-brand-ink dark:text-[#F5EFE7] inline-flex items-center gap-1.5"
                >
                  <Share2 className="h-4 w-4" />
                  Share
                </button>

                {user && user.id !== book.donorId && (
                  <>
                    <button
                      type="button"
                      onClick={() => setShowReportModal(true)}
                      className="rounded-full border border-brand-border bg-brand-shell dark:bg-[#2A2636] px-3.5 py-2.5 text-xs font-bold text-brand-muted hover:text-brand-coral inline-flex items-center gap-1"
                    >
                      <Flag className="h-3.5 w-3.5" />
                      Report
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        if (!window.confirm('Block this user? You will no longer exchange requests or messages.')) return;
                        try {
                          await safetyApi.blockUser(book.donorId, 'Blocked from listing');
                          toast.info('User blocked');
                        } catch (err) {
                          toast.error(getApiErrorMessage(err));
                        }
                      }}
                      className="rounded-full border border-brand-border bg-brand-shell dark:bg-[#2A2636] px-3.5 py-2.5 text-xs font-bold text-brand-muted hover:text-brand-coral inline-flex items-center gap-1"
                    >
                      <Ban className="h-3.5 w-3.5" />
                      Block
                    </button>
                  </>
                )}
              </div>

              <DonorTipNotice isOwnListing={user?.id === book.donorId} />
            </div>
          </div>
        )}

        {book && (
          <BookMapViewer books={[book]} heightClass="h-64" enableLiveTracking />
        )}
      </div>

      {showRequestModal && (
        <RequestBookModal
          book={book}
          onClose={() => setShowRequestModal(false)}
          onSuccess={() => navigate('/requests')}
        />
      )}

      {showReportModal && book && (
        <ReportModal
          targetType="BOOK"
          targetBookId={book.id}
          targetLabel={book.title}
          onClose={() => setShowReportModal(false)}
        />
      )}
    </AppShell>
  );
}
