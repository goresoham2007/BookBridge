import { useState } from 'react';
import { X, Loader2, Send } from 'lucide-react';
import DonorTipNotice from './DonorTipNotice';
import { requestsApi } from '../../api/requests.api';
import { useToast } from '../../context/ToastContext';
import { getApiErrorMessage } from '../../api/client';

export default function RequestBookModal({ book, onClose, onSuccess }) {
  const toast = useToast();
  const [quantityRequested, setQuantityRequested] = useState(1);
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!book) return null;
  const maxQty = Math.max(1, book.availableQuantity || 1);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await requestsApi.createRequest({
        bookId: book.id,
        quantityRequested,
        message: message.trim(),
      });
      toast.success('Request sent to the donor!');
      onSuccess?.(res.data.request);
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
      aria-labelledby="request-modal-title"
      className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div className="w-full max-w-md rounded-shell bg-white dark:bg-[#211E2B] border border-brand-border dark:border-[#3A3548] p-6 shadow-shell">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2
              id="request-modal-title"
              className="text-lg font-extrabold text-brand-ink dark:text-[#F5EFE7]"
            >
              Request Book
            </h2>
            <p className="text-xs font-semibold text-brand-muted mt-0.5 line-clamp-1">
              {book.title}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="h-8 w-8 rounded-full bg-brand-shell dark:bg-[#2A2636] flex items-center justify-center text-brand-muted hover:text-brand-ink"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {maxQty > 1 && (
            <div>
              <label className="block text-xs font-bold uppercase text-brand-muted mb-1">
                Quantity Needed (max {maxQty})
              </label>
              <input
                type="number"
                min={1}
                max={maxQty}
                value={quantityRequested}
                onChange={(e) => setQuantityRequested(Number(e.target.value))}
                className="w-full rounded-full border border-brand-border dark:border-[#3A3548] bg-brand-shell dark:bg-[#2A2636] px-4 py-2.5 text-sm font-semibold"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-bold uppercase text-brand-muted mb-1">
              Message to Donor (optional)
            </label>
            <textarea
              rows={3}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Introduce yourself or share preferred pickup timing..."
              className="w-full rounded-card border border-brand-border dark:border-[#3A3548] bg-brand-shell dark:bg-[#2A2636] px-4 py-3 text-sm font-semibold"
            />
          </div>

          <DonorTipNotice compact />

          <p className="text-[11px] font-semibold text-brand-muted">
            Donor contact details remain private until your request is approved.
          </p>

          <div className="flex justify-end gap-2 pt-2">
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
              className="rounded-full bg-brand-coral hover:bg-brand-coral-hover text-white font-bold px-6 py-2 text-xs inline-flex items-center gap-1.5 disabled:opacity-60"
            >
              {submitting ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Send className="h-3.5 w-3.5" />
              )}
              Send Request
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
