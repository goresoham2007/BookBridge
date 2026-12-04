import { useState } from 'react';
import { Star, X, Loader2 } from 'lucide-react';
import { requestsApi } from '../../api/requests.api';
import { useToast } from '../../context/ToastContext';
import { getApiErrorMessage } from '../../api/client';

export default function ReviewModal({ donationId, recipientName, onClose, onSuccess }) {
  const toast = useToast();
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!donationId) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await requestsApi.submitReview(donationId, { rating, comment: comment.trim() });
      toast.success('Thank you for leaving a review!');
      onSuccess?.(res.data.review);
      onClose?.();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div className="w-full max-w-md rounded-shell bg-white dark:bg-[#211E2B] border border-brand-border dark:border-[#3A3548] p-6 shadow-shell">
        <div className="flex items-start justify-between">
          <div>
            <h2 className="text-lg font-extrabold text-brand-ink dark:text-[#F5EFE7]">
              Rate Handover Experience
            </h2>
            <p className="text-xs font-semibold text-brand-muted mt-0.5">
              Reviewing {recipientName || 'your book exchange partner'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close review modal"
            className="h-8 w-8 rounded-full bg-brand-shell dark:bg-[#2A2636] flex items-center justify-center text-brand-muted"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div className="flex items-center gap-2">
            {[1, 2, 3, 4, 5].map((num) => (
              <button
                key={num}
                type="button"
                onClick={() => setRating(num)}
                aria-label={`Rate ${num} stars`}
                className="p-1 focus:outline-none"
              >
                <Star
                  className={`h-7 w-7 transition ${
                    num <= rating ? 'text-brand-warning fill-current' : 'text-brand-border'
                  }`}
                />
              </button>
            ))}
          </div>

          <textarea
            rows={3}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Share a quick note about communication or book condition..."
            className="w-full rounded-card border border-brand-border dark:border-[#3A3548] bg-brand-shell dark:bg-[#2A2636] px-4 py-3 text-sm font-semibold"
          />

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-full border border-brand-border px-4 py-2 text-xs font-bold text-brand-muted"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-full bg-brand-purple hover:bg-brand-purple-deep text-white font-bold px-6 py-2 text-xs inline-flex items-center gap-1.5"
            >
              {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Submit Review
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
