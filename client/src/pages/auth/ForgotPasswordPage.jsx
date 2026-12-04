import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, Loader2, CheckCircle2 } from 'lucide-react';
import AuthLayout from '../../components/common/AuthLayout';
import { authApi } from '../../api/auth.api';
import { useToast } from '../../context/ToastContext';
import { getApiErrorMessage } from '../../api/client';

export default function ForgotPasswordPage() {
  const toast = useToast();
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      toast.error('Please enter a valid email address');
      return;
    }

    setSubmitting(true);
    try {
      await authApi.forgotPassword(email.trim());
      setSent(true);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout title="Forgot password?" subtitle="Enter your email to receive a reset link.">
      {sent ? (
        <div className="space-y-4">
          <div className="flex items-start gap-3 rounded-card bg-brand-success/10 p-5 border border-brand-success/30">
            <CheckCircle2 className="h-6 w-6 text-brand-success shrink-0" />
            <p className="text-sm font-semibold text-brand-ink">
              If an account exists for <span className="font-bold">{email}</span>, we have sent a
              password reset link valid for 1 hour.
            </p>
          </div>
          <Link to="/login" className="inline-flex text-sm font-bold text-brand-coral hover:underline">
            Return to Sign In
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="fp-email" className="block text-sm font-bold text-brand-ink mb-1.5">
              Email address
            </label>
            <div className="relative">
              <Mail className="h-4 w-4 text-brand-muted absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                id="fp-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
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
            Send Reset Link
          </button>

          <p className="text-center text-sm font-semibold text-brand-muted">
            Remembered it?{' '}
            <Link to="/login" className="text-brand-coral font-bold hover:underline">
              Sign in
            </Link>
          </p>
        </form>
      )}
    </AuthLayout>
  );
}
