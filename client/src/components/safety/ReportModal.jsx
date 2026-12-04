import { useState } from 'react';
import { Flag, X, Loader2 } from 'lucide-react';
import { safetyApi } from '../../api/admin.api';
import { useToast } from '../../context/ToastContext';
import { getApiErrorMessage } from '../../api/client';

export default function ReportModal({
  targetType = 'BOOK',
  targetBookId,
  targetUserId,
  targetLabel,
  onClose,
}) {
  const toast = useToast();
  const [reason, setReason] = useState('FAKE_LISTING');
  const [details, setDetails] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!targetBookId && !targetUserId) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await safetyApi.createReport({
        targetType,
        targetBookId,
        targetUserId,
        reason,
        details: details.trim(),
      });
      toast.success('Report submitted. Our safety team will review it.');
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
          <div className="flex items-center gap-2 text-brand-coral">
            <Flag className="h-5 w-5" />
            <h2 className="text-lg font-extrabold text-brand-ink dark:text-[#F5EFE7]">
              Report {targetType === 'USER' ? 'User' : 'Listing'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close report modal"
            className="h-8 w-8 rounded-full bg-brand-shell dark:bg-[#2A2636] flex items-center justify-center text-brand-muted"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {targetLabel && (
          <p className="mt-1 text-xs font-semibold text-brand-muted truncate">{targetLabel}</p>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label className="block text-xs font-bold uppercase text-brand-muted mb-1">
              Reason
            </label>
            <select
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full rounded-full border border-brand-border dark:border-[#3A3548] bg-brand-shell dark:bg-[#2A2636] px-4 py-2.5 text-sm font-semibold"
            >
              <option value="FAKE_LISTING">Fake or misleading listing</option>
              <option value="SCAM">Asking for money / scam</option>
              <option value="SPAM">Spam</option>
              <option value="ABUSE">Harassment or abuse</option>
              <option value="INAPPROPRIATE_CONTENT">Inappropriate content</option>
              <option value="OTHER">Other</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase text-brand-muted mb-1">
              Details (optional)
            </label>
            <textarea
              rows={3}
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              placeholder="Explain what happened..."
              className="w-full rounded-card border border-brand-border dark:border-[#3A3548] bg-brand-shell dark:bg-[#2A2636] px-4 py-3 text-sm font-semibold"
            />
          </div>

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
              className="rounded-full bg-brand-coral hover:bg-brand-coral-hover text-white font-bold px-5 py-2 text-xs inline-flex items-center gap-1.5"
            >
              {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Submit Report
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
