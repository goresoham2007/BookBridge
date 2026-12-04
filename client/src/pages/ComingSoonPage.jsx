import { Link } from 'react-router-dom';
import AppShell from '../components/layout/AppShell';

export default function ComingSoonPage({ title, description }) {
  return (
    <AppShell>
      <div className="mt-4 rounded-card bg-brand-shell dark:bg-[#2A2636] border border-brand-border dark:border-[#3A3548] p-8 text-center">
        <h1 className="text-2xl font-extrabold text-brand-ink dark:text-[#F5EFE7]">{title}</h1>
        <p className="mt-2 text-sm font-semibold text-brand-muted max-w-lg mx-auto">
          {description}
        </p>
        <Link
          to="/"
          className="mt-5 inline-flex rounded-full bg-brand-coral text-white font-bold px-6 py-2.5 text-sm"
        >
          Back to Home
        </Link>
      </div>
    </AppShell>
  );
}
