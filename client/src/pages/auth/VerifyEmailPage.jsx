import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';
import AuthLayout from '../../components/common/AuthLayout';
import { authApi } from '../../api/auth.api';
import { useAuth } from '../../context/AuthContext';
import { getApiErrorMessage } from '../../api/client';

export default function VerifyEmailPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');
  const { refreshUser } = useAuth();

  const [status, setStatus] = useState(token ? 'verifying' : 'missing');
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!token) return;
    let active = true;

    authApi
      .verifyEmail(token)
      .then(async () => {
        if (!active) return;
        await refreshUser();
        setStatus('success');
        setMessage('Your email has been verified. You can now donate and request books.');
      })
      .catch((err) => {
        if (!active) return;
        setStatus('error');
        setMessage(getApiErrorMessage(err, 'Verification link is invalid or expired.'));
      });

    return () => {
      active = false;
    };
  }, [token, refreshUser]);

  return (
    <AuthLayout title="Email Verification" subtitle="Confirming your BookBridge email address.">
      {status === 'verifying' && (
        <div className="flex items-center gap-3 rounded-card bg-brand-shell p-5 border border-brand-border">
          <Loader2 className="h-5 w-5 animate-spin text-brand-purple" />
          <p className="text-sm font-bold text-brand-ink">Verifying your email...</p>
        </div>
      )}

      {status === 'success' && (
        <div className="space-y-4">
          <div className="flex items-start gap-3 rounded-card bg-brand-success/10 p-5 border border-brand-success/30">
            <CheckCircle2 className="h-6 w-6 text-brand-success shrink-0" />
            <p className="text-sm font-bold text-brand-ink">{message}</p>
          </div>
          <Link
            to="/profile"
            className="inline-flex rounded-pill bg-brand-coral text-white font-bold px-6 py-2.5 text-sm"
          >
            Go to Profile
          </Link>
        </div>
      )}

      {(status === 'error' || status === 'missing') && (
        <div className="space-y-4">
          <div className="flex items-start gap-3 rounded-card bg-brand-coral/10 p-5 border border-brand-coral/30">
            <AlertCircle className="h-6 w-6 text-brand-coral shrink-0" />
            <p className="text-sm font-bold text-brand-ink">
              {message || 'No verification token found in the URL.'}
            </p>
          </div>
          <Link
            to="/profile"
            className="inline-flex rounded-pill bg-brand-purple text-white font-bold px-6 py-2.5 text-sm"
          >
            Back to Profile
          </Link>
        </div>
      )}
    </AuthLayout>
  );
}
