import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { User, Mail, Lock, MapPin, Loader2 } from 'lucide-react';
import AuthLayout from '../../components/common/AuthLayout';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { getApiErrorMessage } from '../../api/client';

export default function RegisterPage() {
  const { register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    fullName: '',
    email: '',
    password: '',
    role: 'BOTH',
    accountKind: 'INDIVIDUAL',
    city: '',
  });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const validateForm = () => {
    const next = {};
    if (form.fullName.trim().length < 2) {
      next.fullName = 'Full name must be at least 2 characters';
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      next.email = 'Please enter a valid email address';
    }
    if (
      form.password.length < 8 ||
      !/[A-Za-z]/.test(form.password) ||
      !/[0-9]/.test(form.password)
    ) {
      next.password = 'Password must be 8+ characters with at least one letter and one number';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    setSubmitting(true);
    try {
      await register({
        ...form,
        fullName: form.fullName.trim(),
        email: form.email.trim(),
        city: form.city.trim(),
      });
      toast.success('Account created! Check your email to verify your address.');
      navigate('/profile');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Could not create account'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="Join BookBridge"
      subtitle="Donate books you've outgrown or request textbooks you need."
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <div>
          <label htmlFor="reg-name" className="block text-sm font-bold text-brand-ink mb-1">
            Full name or Organization
          </label>
          <div className="relative">
            <User className="h-4 w-4 text-brand-muted absolute left-4 top-1/2 -translate-y-1/2" />
            <input
              id="reg-name"
              type="text"
              value={form.fullName}
              onChange={(e) => setForm({ ...form, fullName: e.target.value })}
              placeholder="Aarav Kulkarni"
              className="w-full rounded-pill border border-brand-border bg-brand-shell pl-11 pr-4 py-2.5 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-brand-purple"
            />
          </div>
          {errors.fullName && (
            <p className="mt-1 text-xs font-bold text-brand-coral">{errors.fullName}</p>
          )}
        </div>

        <div className="grid sm:grid-cols-2 gap-3">
          <div>
            <label htmlFor="reg-email" className="block text-sm font-bold text-brand-ink mb-1">
              Email
            </label>
            <div className="relative">
              <Mail className="h-4 w-4 text-brand-muted absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                id="reg-email"
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="you@example.com"
                className="w-full rounded-pill border border-brand-border bg-brand-shell pl-11 pr-4 py-2.5 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-brand-purple"
              />
            </div>
            {errors.email && (
              <p className="mt-1 text-xs font-bold text-brand-coral">{errors.email}</p>
            )}
          </div>

          <div>
            <label htmlFor="reg-city" className="block text-sm font-bold text-brand-ink mb-1">
              City
            </label>
            <div className="relative">
              <MapPin className="h-4 w-4 text-brand-muted absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                id="reg-city"
                type="text"
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
                placeholder="Pune, Mumbai..."
                className="w-full rounded-pill border border-brand-border bg-brand-shell pl-11 pr-4 py-2.5 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-brand-purple"
              />
            </div>
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-3">
          <div>
            <label htmlFor="reg-role" className="block text-sm font-bold text-brand-ink mb-1">
              I want to
            </label>
            <select
              id="reg-role"
              value={form.role}
              onChange={(e) => setForm({ ...form, role: e.target.value })}
              className="w-full rounded-pill border border-brand-border bg-brand-shell px-4 py-2.5 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-brand-purple"
            >
              <option value="BOTH">Both Donate & Request</option>
              <option value="DONOR">Donate Books</option>
              <option value="RECEIVER">Request Books</option>
            </select>
          </div>

          <div>
            <label htmlFor="reg-kind" className="block text-sm font-bold text-brand-ink mb-1">
              Account type
            </label>
            <select
              id="reg-kind"
              value={form.accountKind}
              onChange={(e) => setForm({ ...form, accountKind: e.target.value })}
              className="w-full rounded-pill border border-brand-border bg-brand-shell px-4 py-2.5 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-brand-purple"
            >
              <option value="INDIVIDUAL">Individual</option>
              <option value="STUDENT">Student / School / College</option>
              <option value="NGO">NGO / Non-Profit</option>
            </select>
          </div>
        </div>

        <div>
          <label htmlFor="reg-password" className="block text-sm font-bold text-brand-ink mb-1">
            Password
          </label>
          <div className="relative">
            <Lock className="h-4 w-4 text-brand-muted absolute left-4 top-1/2 -translate-y-1/2" />
            <input
              id="reg-password"
              type="password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              placeholder="8+ chars with letters & numbers"
              className="w-full rounded-pill border border-brand-border bg-brand-shell pl-11 pr-4 py-2.5 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-brand-purple"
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
          {submitting ? 'Creating account...' : 'Create Account'}
        </button>

        <p className="text-center text-sm font-semibold text-brand-muted pt-1">
          Already have an account?{' '}
          <Link to="/login" className="text-brand-coral font-bold hover:underline">
            Sign in
          </Link>
        </p>
      </form>
    </AuthLayout>
  );
}
