import { Link } from 'react-router-dom';
import { BookOpen } from 'lucide-react';

export default function AuthLayout({ title, subtitle, children }) {
  return (
    <main className="min-h-screen bg-brand-canvas px-4 py-8 flex items-center justify-center">
      <div className="w-full max-w-4xl rounded-shell bg-brand-shell shadow-shell border border-brand-border overflow-hidden grid md:grid-cols-5">
        <div className="md:col-span-2 bg-brand-panel p-8 flex flex-col justify-between border-b md:border-b-0 md:border-r border-brand-border">
          <div>
            <Link to="/" className="inline-flex items-center gap-2.5">
              <span className="h-11 w-11 rounded-2xl bg-brand-coral text-white flex items-center justify-center shadow-card">
                <BookOpen className="h-6 w-6" />
              </span>
              <span className="text-xl font-extrabold text-brand-ink">BookBridge</span>
            </Link>
            <p className="mt-4 text-sm font-semibold text-brand-muted leading-relaxed">
              Donate. Share. Educate. Connect unused textbooks and study materials directly with
              students and verified NGOs.
            </p>
          </div>

          <div className="mt-8 space-y-3">
            <div className="rounded-card bg-white p-4 border border-brand-border shadow-card">
              <p className="text-xs font-extrabold uppercase tracking-wider text-brand-purple-deep">
                Safe & Community-Led
              </p>
              <p className="mt-1 text-xs font-semibold text-brand-muted">
                Verified NGOs, privacy-first contact sharing, and real-time donor-student chat.
              </p>
            </div>
          </div>
        </div>

        <div className="md:col-span-3 bg-white p-6 sm:p-10">
          <h1 className="text-2xl font-extrabold text-brand-ink">{title}</h1>
          {subtitle && <p className="mt-1 text-sm font-semibold text-brand-muted">{subtitle}</p>}
          <div className="mt-6">{children}</div>
        </div>
      </div>
    </main>
  );
}
