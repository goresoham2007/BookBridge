import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Plus,
  Pause,
  Play,
  Pencil,
  Trash2,
  BookOpen,
  Users,
  Clock,
  CheckCircle2,
  ArrowLeft,
} from 'lucide-react';
import { booksApi } from '../api/books.api';
import { useToast } from '../context/ToastContext';
import { getApiErrorMessage } from '../api/client';

export default function MyDonationsPage() {
  const toast = useToast();
  const [statusFilter, setStatusFilter] = useState('');
  const [stats, setStats] = useState({
    activeListingsCount: 0,
    pendingRequestsCount: 0,
    completedDonationsCount: 0,
    studentsHelpedCount: 0,
  });
  const [books, setBooks] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    try {
      const res = await booksApi.getMyDonations(statusFilter || undefined);
      setStats(res.data.stats);
      setBooks(res.data.books || []);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [statusFilter, toast]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const handleTogglePause = async (book) => {
    const nextStatus = book.status === 'PAUSED' ? 'AVAILABLE' : 'PAUSED';
    try {
      await booksApi.updateBookStatus(book.id, nextStatus);
      toast.success(nextStatus === 'PAUSED' ? 'Listing paused' : 'Listing is live again');
      loadDashboard();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const handleDelete = async (bookId) => {
    if (!window.confirm('Delete this book donation listing?')) return;
    try {
      await booksApi.deleteBook(bookId);
      toast.info('Listing deleted');
      loadDashboard();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  return (
    <main className="min-h-screen bg-brand-canvas p-4 sm:p-8">
      <div className="mx-auto max-w-6xl rounded-shell bg-brand-shell shadow-shell border border-brand-border p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div>
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-sm font-bold text-brand-muted hover:text-brand-ink"
            >
              <ArrowLeft className="h-4 w-4" />
              Home
            </Link>
            <h1 className="mt-2 text-2xl font-extrabold text-brand-ink">Donor Dashboard</h1>
            <p className="text-sm font-semibold text-brand-muted">
              Manage your book listings, requests, and donation impact.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <Link
              to="/requests?tab=incoming"
              className="rounded-pill border border-brand-border bg-white px-5 py-2.5 text-sm font-bold text-brand-ink hover:border-brand-purple"
            >
              Incoming Requests ({stats.pendingRequestsCount})
            </Link>
            <Link
              to="/donate"
              className="rounded-pill bg-brand-coral hover:bg-brand-coral-hover text-white font-bold px-5 py-2.5 text-sm inline-flex items-center gap-2 shadow-card"
            >
              <Plus className="h-4 w-4" />
              Donate a Book
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          {[
            { label: 'Active Listings', value: stats.activeListingsCount, icon: BookOpen, color: 'text-brand-purple-deep' },
            { label: 'Pending Requests', value: stats.pendingRequestsCount, icon: Clock, color: 'text-brand-warning' },
            { label: 'Completed Donations', value: stats.completedDonationsCount, icon: CheckCircle2, color: 'text-brand-success' },
            { label: 'Students Helped', value: stats.studentsHelpedCount, icon: Users, color: 'text-brand-coral' },
          ].map((card) => {
            const Icon = card.icon;
            return (
              <div
                key={card.label}
                className="rounded-card bg-white border border-brand-border p-5 shadow-card"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase text-brand-muted">{card.label}</span>
                  <Icon className={`h-5 w-5 ${card.color}`} />
                </div>
                <p className="mt-2 text-2xl font-extrabold text-brand-ink">{card.value}</p>
              </div>
            );
          })}
        </div>

        <div className="flex flex-wrap gap-2 mb-5">
          {[
            { value: '', label: 'All' },
            { value: 'AVAILABLE', label: 'Available' },
            { value: 'PAUSED', label: 'Paused' },
            { value: 'REQUESTED', label: 'Requested' },
            { value: 'COMPLETED', label: 'Completed' },
          ].map((tab) => (
            <button
              key={tab.label}
              type="button"
              onClick={() => setStatusFilter(tab.value)}
              className={`rounded-pill px-4 py-1.5 text-xs font-bold transition ${
                statusFilter === tab.value
                  ? 'bg-brand-purple text-white'
                  : 'bg-white text-brand-muted border border-brand-border hover:text-brand-ink'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-48 rounded-card bg-white border border-brand-border animate-pulse" />
            ))}
          </div>
        ) : books.length === 0 ? (
          <div className="rounded-card bg-white border border-brand-border p-10 text-center shadow-card">
            <BookOpen className="h-10 w-10 text-brand-muted mx-auto mb-3" />
            <h2 className="text-lg font-extrabold text-brand-ink">No donated books yet</h2>
            <p className="text-sm font-semibold text-brand-muted mt-1">
              Share your first textbook or exam prep guide with a student nearby.
            </p>
            <Link
              to="/donate"
              className="mt-4 inline-flex rounded-pill bg-brand-coral text-white font-bold px-6 py-2.5 text-sm"
            >
              Donate a Book
            </Link>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {books.map((book) => {
              const cover = book.images?.[0]?.url;
              return (
                <article
                  key={book.id}
                  className="rounded-card bg-white border border-brand-border p-4 shadow-card flex flex-col justify-between gap-4"
                >
                  <div className="flex gap-3.5">
                    {cover ? (
                      <img
                        src={cover}
                        alt={book.title}
                        className="h-28 w-20 rounded-xl object-cover shadow-book shrink-0 bg-brand-panel"
                      />
                    ) : (
                      <div className="h-28 w-20 rounded-xl bg-brand-panel flex items-center justify-center shrink-0">
                        <BookOpen className="h-6 w-6 text-brand-muted" />
                      </div>
                    )}

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="rounded-pill bg-brand-purple-soft text-brand-purple-deep px-2.5 py-0.5 text-[11px] font-extrabold">
                          {book.status}
                        </span>
                        <span className="rounded-pill bg-brand-shell border border-brand-border px-2 py-0.5 text-[11px] font-bold text-brand-muted">
                          {book.condition}
                        </span>
                      </div>
                      <h3 className="mt-1.5 text-sm font-extrabold text-brand-ink line-clamp-2">
                        {book.title}
                      </h3>
                      <p className="text-xs font-semibold text-brand-muted truncate">{book.author}</p>
                      <p className="mt-1 text-xs font-bold text-brand-muted">
                        {book.city} • Qty {book.availableQuantity}/{book.quantity}
                      </p>
                      {book._count?.requests > 0 && (
                        <p className="mt-1 text-xs font-extrabold text-brand-coral">
                          {book._count.requests} pending request(s)
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-end gap-2 border-t border-brand-border pt-3">
                    {(book.status === 'AVAILABLE' || book.status === 'PAUSED') && (
                      <button
                        type="button"
                        onClick={() => handleTogglePause(book)}
                        className="rounded-pill border border-brand-border bg-brand-shell px-3 py-1.5 text-xs font-bold text-brand-ink inline-flex items-center gap-1 hover:bg-brand-panel"
                      >
                        {book.status === 'PAUSED' ? (
                          <>
                            <Play className="h-3.5 w-3.5" /> Resume
                          </>
                        ) : (
                          <>
                            <Pause className="h-3.5 w-3.5" /> Pause
                          </>
                        )}
                      </button>
                    )}

                    <Link
                      to={`/donations/${book.id}/edit`}
                      className="rounded-pill border border-brand-border bg-brand-shell px-3 py-1.5 text-xs font-bold text-brand-ink inline-flex items-center gap-1 hover:bg-brand-panel"
                    >
                      <Pencil className="h-3.5 w-3.5" /> Edit
                    </Link>

                    <button
                      type="button"
                      onClick={() => handleDelete(book.id)}
                      className="rounded-pill border border-brand-coral/30 bg-brand-coral/10 px-3 py-1.5 text-xs font-bold text-brand-coral inline-flex items-center gap-1 hover:bg-brand-coral hover:text-white transition"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Delete
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
}
