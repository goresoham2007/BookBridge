import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Loader2 } from 'lucide-react';
import BookForm from '../components/books/BookForm';
import { booksApi } from '../api/books.api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getApiErrorMessage } from '../api/client';

export default function DonateBookPage() {
  const { id } = useParams();
  const isEditing = Boolean(id);
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [initialBook, setInitialBook] = useState(null);
  const [loading, setLoading] = useState(isEditing);

  useEffect(() => {
    if (!isEditing) return;
    booksApi
      .getBookDetail(id)
      .then((res) => setInitialBook(res.data.book))
      .catch((err) => {
        toast.error(getApiErrorMessage(err, 'Could not load book listing'));
        navigate('/my-donations');
      })
      .finally(() => setLoading(false));
  }, [id, isEditing, navigate, toast]);

  return (
    <main className="min-h-screen bg-brand-canvas p-4 sm:p-8">
      <div className="mx-auto max-w-4xl rounded-shell bg-brand-shell shadow-shell border border-brand-border p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
          <div>
            <Link
              to="/my-donations"
              className="inline-flex items-center gap-1.5 text-sm font-bold text-brand-muted hover:text-brand-ink"
            >
              <ArrowLeft className="h-4 w-4" />
              My Donations
            </Link>
            <h1 className="mt-2 text-2xl font-extrabold text-brand-ink">
              {isEditing ? 'Edit Book Donation' : 'Donate a Book'}
            </h1>
            <p className="text-sm font-semibold text-brand-muted">
              Share textbooks, reference guides, or bulk bundles with students and NGOs.
            </p>
          </div>
        </div>

        {loading ? (
          <div className="rounded-card bg-white p-10 flex items-center justify-center gap-2 border border-brand-border">
            <Loader2 className="h-5 w-5 animate-spin text-brand-purple" />
            <span className="text-sm font-bold text-brand-muted">Loading listing...</span>
          </div>
        ) : (
          <BookForm
            initialBook={initialBook}
            defaultCity={user?.profile?.city || ''}
            onSuccess={() => navigate('/my-donations')}
          />
        )}
      </div>
    </main>
  );
}
