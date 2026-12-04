import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Mail, Lock, Loader2 } from 'lucide-react';
import AuthLayout from '../../components/common/AuthLayout';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { authApi } from '../../api/auth.api';
import { getApiErrorMessage } from '../../api/client';

export default function LoginPage() {
  const { login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from?.pathname || '/';

  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [googleEnabled, setGoogleEnabled] = useState(true);

  useEffect(() => {
    authApi
      .getProviders()
      .then((res) => setGoogleEnabled(Boolean(res.data?.google)))
      .catch(() => {});
  }, []);

  const validateForm = () => {
    const next = {};
    if (!form.email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
      next.email = 'Please enter a valid email address';
    }
    if (!form.password) {
      next.password = 'Password is required';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    setSubmitting(true);
    try {
      await login({ email: form.email.trim(), password: form.password });
      toast.success('Welcome back to BookBridge!');
      navigate(redirectTo, { replace: true });
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Invalid email or password'));
    } finally {
      setSubmitting(false);
    }
  };

  const googleUrl = `${import.meta.env.VITE_API_URL || '/api/v1'}/auth/google`;

  return (
    <AuthLayout title="Welcome back" subtitle="Sign in to continue sharing and requesting books.">
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <div>
          <label htmlFor="login-email" className="block text-sm font-bold text-brand-ink mb-1.5">
            Email address
          </label>
          <div className="relative">
            <Mail className="h-4 w-4 text-brand-muted absolute left-4 top-1/2 -translate-y-1/2" />
            <input
              id="login-email"
              type="email"
              autoComplete="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="you@example.com"
              className="w-full rounded-pill border border-brand-border bg-brand-shell pl-11 pr-4 py-3 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-brand-purple"
            />
          </div>
          {errors.email && <p className="mt-1 text-xs font-bold text-brand-coral">{errors.email}</p>}
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label htmlFor="login-password" className="block text-sm font-bold text-brand-ink">
              Password
            </label>
            <Link
              to="/forgot-password"
              className="text-xs font-bold text-brand-purple-deep hover:underline"
            >
              Forgot password?
            </Link>
          </div>
          <div className="relative">
            <Lock className="h-4 w-4 text-brand-muted absolute left-4 top-1/2 -translate-y-1/2" />
            <input
              id="login-password"
              type="password"
              autoComplete="current-password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              placeholder="••••••••"
              className="w-full rounded-pill border border-brand-border bg-brand-shell pl-11 pr-4 py-3 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-brand-purple"
            />
          </div>
          {errors.password && (
            <p className="mt-1 text-xs font-bold text-brand-coral">{errors.password}</p>
          )}
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-pill bg-brand-coral hover:bg-brand-coral-hover text-white font-bold py-3 px-6 text-sm transition flex items-center justify-center gap-2 disabled:opacity-60"
        >
          {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
          {submitting ? 'Signing in...' : 'Sign In'}
        </button>

        <div className="relative py-2">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-brand-border" />
          </div>
          <div className="relative flex justify-center text-xs uppercase">
            <span className="bg-white px-3 font-bold text-brand-muted">Or</span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            if (!googleEnabled) {
              toast.info(
                'Google OAuth is not configured yet. Add GOOGLE_CLIENT_ID & GOOGLE_CLIENT_SECRET in server/.env or sign in with email.'
              );
              return;
            }
            window.location.href = googleUrl;
          }}
          className="w-full rounded-pill border border-brand-border bg-brand-shell hover:bg-brand-panel text-brand-ink font-bold py-2.5 px-6 text-sm transition flex items-center justify-center gap-2"
        >
          Continue with Google
        </button>

        <p className="text-center text-sm font-semibold text-brand-muted pt-2">
          New to BookBridge?{' '}
          <Link to="/register" className="text-brand-coral font-bold hover:underline">
            Create an account
          </Link>
        </p>
      </form>
    </AuthLayout>
  );
}
