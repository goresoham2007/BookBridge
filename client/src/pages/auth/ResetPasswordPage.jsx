import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Lock, Loader2 } from 'lucide-react';
import AuthLayout from '../../components/common/AuthLayout';
import { authApi } from '../../api/auth.api';
import { useToast } from '../../context/ToastContext';
import { getApiErrorMessage } from '../../api/client';

export default function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || '';
  const toast = useToast();
  const navigate = useNavigate();

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!token) {
      toast.error('Reset token is missing from the link');
      return;
    }
    if (
      newPassword.length < 8 ||
      !/[A-Za-z]/.test(newPassword) ||
      !/[0-9]/.test(newPassword)
    ) {
      toast.error('Password must be 8+ characters with letters and numbers');
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error('Passwords do not match');
      return;
    }

    setSubmitting(true);
    try {
      await authApi.resetPassword({ token, newPassword });
      toast.success('Password updated! Please sign in.');
      navigate('/login');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout title="Set a new password" subtitle="Choose a strong password for your account.">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="rp-new" className="block text-sm font-bold text-brand-ink mb-1.5">
            New password
          </label>
          <div className="relative">
            <Lock className="h-4 w-4 text-brand-muted absolute left-4 top-1/2 -translate-y-1/2" />
            <input
              id="rp-new"
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="8+ chars with letters & numbers"
              className="w-full rounded-pill border border-brand-border bg-brand-shell pl-11 pr-4 py-3 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-brand-purple"
            />
          </div>
        </div>

        <div>
          <label htmlFor="rp-confirm" className="block text-sm font-bold text-brand-ink mb-1.5">
            Confirm new password
          </label>
          <div className="relative">
            <Lock className="h-4 w-4 text-brand-muted absolute left-4 top-1/2 -translate-y-1/2" />
            <input
              id="rp-confirm"
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter password"
              className="w-full rounded-pill border border-brand-border bg-brand-shell pl-11 pr-4 py-3 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-brand-purple"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-pill bg-brand-coral hover:bg-brand-coral-hover text-white font-bold py-3 px-6 text-sm transition flex items-center justify-center gap-2 disabled:opacity-60"
        >
          {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
          Reset Password
        </button>

        <p className="text-center text-sm font-semibold text-brand-muted">
          <Link to="/login" className="text-brand-purple-deep font-bold hover:underline">
            Back to Sign In
          </Link>
        </p>
      </form>
    </AuthLayout>
  );
}
