import { useCallback, useEffect, useState } from 'react';
import {
  Shield,
  BarChart3,
  Building2,
  BookOpen,
  Flag,
  Users,
  Tags,
  ScrollText,
  ExternalLink,
} from 'lucide-react';
import AppShell from '../components/layout/AppShell';
import { adminApi } from '../api/admin.api';
import { booksApi } from '../api/books.api';
import { useToast } from '../context/ToastContext';
import { getApiErrorMessage } from '../api/client';

const TABS = [
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'ngos', label: 'NGO Verifications', icon: Building2 },
  { id: 'books', label: 'Moderation', icon: BookOpen },
  { id: 'reports', label: 'Reports', icon: Flag },
  { id: 'users', label: 'Users', icon: Users },
  { id: 'taxonomy', label: 'Categories & Cities', icon: Tags },
  { id: 'audit', label: 'Audit Log', icon: ScrollText },
];

export default function AdminPage() {
  const toast = useToast();
  const [tab, setTab] = useState('analytics');
  const [loading, setLoading] = useState(true);

  const [analytics, setAnalytics] = useState(null);
  const [ngos, setNgos] = useState([]);
  const [books, setBooks] = useState([]);
  const [reports, setReports] = useState([]);
  const [users, setUsers] = useState([]);
  const [categories, setCategories] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);

  const [catForm, setCatForm] = useState({ name: '', slug: '', icon: 'book' });
  const [subForm, setSubForm] = useState({ name: '', slug: '', categoryId: '' });
  const [locForm, setLocForm] = useState({ city: '', state: '', country: 'India' });

  const loadTabData = useCallback(async () => {
    setLoading(true);
    try {
      if (tab === 'analytics') {
        const res = await adminApi.getAnalytics();
        setAnalytics(res.data);
      } else if (tab === 'ngos') {
        const res = await adminApi.getNgoVerifications();
        setNgos(res.data.verifications || []);
      } else if (tab === 'books') {
        const res = await adminApi.getBooks();
        setBooks(res.data.books || []);
      } else if (tab === 'reports') {
        const res = await adminApi.getReports();
        setReports(res.data.reports || []);
      } else if (tab === 'users') {
        const res = await adminApi.getUsers();
        setUsers(res.data.users || []);
      } else if (tab === 'taxonomy') {
        const res = await booksApi.getCategories();
        setCategories(res.data.categories || []);
      } else if (tab === 'audit') {
        const res = await adminApi.getAuditLogs();
        setAuditLogs(res.data.logs || []);
      }
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [tab, toast]);

  useEffect(() => {
    loadTabData();
  }, [loadTabData]);

  const handleNgoDecision = async (id, status) => {
    const rejectionReason =
      status === 'REJECTED' ? window.prompt('Reason for rejection:') || 'Incomplete document' : undefined;
    try {
      await adminApi.decideNgoVerification(id, { status, rejectionReason });
      toast.success(`NGO verification ${status.toLowerCase()}`);
      loadTabData();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const handleBookModeration = async (id, status) => {
    const rejectionReason =
      status === 'REJECTED' ? window.prompt('Reason for rejecting listing:') || 'Policy violation' : undefined;
    try {
      await adminApi.moderateBook(id, { status, rejectionReason });
      toast.success(`Listing updated to ${status}`);
      loadTabData();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const handleResolveReport = async (id, actionTaken) => {
    const status = actionTaken === 'NONE' ? 'DISMISSED' : 'RESOLVED';
    try {
      await adminApi.resolveReport(id, {
        status,
        actionTaken,
        resolutionNote: `Moderator action: ${actionTaken}`,
      });
      toast.success('Report updated');
      loadTabData();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const handleUserStatus = async (id, status) => {
    try {
      await adminApi.updateUserStatus(id, { status });
      toast.success(`User status set to ${status}`);
      loadTabData();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const handleCreateCategory = async (e) => {
    e.preventDefault();
    try {
      await adminApi.createCategory(catForm);
      setCatForm({ name: '', slug: '', icon: 'book' });
      toast.success('Category added');
      loadTabData();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const handleCreateSubject = async (e) => {
    e.preventDefault();
    try {
      await adminApi.createSubject({
        ...subForm,
        categoryId: subForm.categoryId || null,
      });
      setSubForm({ name: '', slug: '', categoryId: '' });
      toast.success('Subject added');
      loadTabData();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const handleCreateLocation = async (e) => {
    e.preventDefault();
    try {
      await adminApi.createLocation(locForm);
      setLocForm({ city: '', state: '', country: 'India' });
      toast.success('City added');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  return (
    <AppShell>
      <div className="pt-2 space-y-5">
        <div className="flex items-center gap-2.5">
          <span className="h-10 w-10 rounded-2xl bg-brand-purple-soft text-brand-purple-deep flex items-center justify-center">
            <Shield className="h-5 w-5" />
          </span>
          <div>
            <h1 className="text-2xl font-extrabold text-brand-ink dark:text-[#F5EFE7]">
              Admin Command Center
            </h1>
            <p className="text-xs font-semibold text-brand-muted">
              Manage NGO verifications, book moderation, safety reports, taxonomy, and platform analytics.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {TABS.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`rounded-full px-4 py-2 text-xs font-extrabold inline-flex items-center gap-1.5 transition ${
                  tab === item.id
                    ? 'bg-brand-coral text-white shadow-card'
                    : 'bg-brand-shell dark:bg-[#2A2636] text-brand-muted border border-brand-border dark:border-[#3A3548]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {item.label}
              </button>
            );
          })}
        </div>

        {loading ? (
          <div className="h-56 rounded-card bg-brand-shell dark:bg-[#2A2636] animate-pulse" />
        ) : (
          <>
            {tab === 'analytics' && analytics && (
              <div className="space-y-6">
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                  {[
                    { label: 'Total Users', value: analytics.overview.totalUsers },
                    { label: 'Active Listings', value: analytics.overview.activeListings },
                    { label: 'Completion Rate', value: `${analytics.overview.completionRate}%` },
                    { label: 'Open Reports', value: analytics.overview.openReports },
                  ].map((stat) => (
                    <div
                      key={stat.label}
                      className="rounded-card bg-brand-shell dark:bg-[#2A2636] border border-brand-border dark:border-[#3A3548] p-5"
                    >
                      <p className="text-xs font-bold uppercase text-brand-muted">{stat.label}</p>
                      <p className="mt-2 text-2xl font-extrabold text-brand-ink dark:text-white">
                        {stat.value}
                      </p>
                    </div>
                  ))}
                </div>

                <div className="grid md:grid-cols-2 gap-5">
                  <div className="rounded-card bg-brand-shell dark:bg-[#2A2636] border border-brand-border dark:border-[#3A3548] p-5">
                    <h2 className="text-sm font-extrabold text-brand-ink dark:text-white mb-3">
                      Top Cities
                    </h2>
                    <div className="space-y-2">
                      {analytics.topCities.map((c) => (
                        <div key={c.city} className="flex justify-between text-xs font-bold">
                          <span>{c.city}</span>
                          <span className="text-brand-coral">{c.count} books</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="rounded-card bg-brand-shell dark:bg-[#2A2636] border border-brand-border dark:border-[#3A3548] p-5">
                    <h2 className="text-sm font-extrabold text-brand-ink dark:text-white mb-3">
                      Top Categories
                    </h2>
                    <div className="space-y-2">
                      {analytics.topCategories.map((c) => (
                        <div key={c.category} className="flex justify-between text-xs font-bold">
                          <span>{c.category}</span>
                          <span className="text-brand-purple-deep">{c.count} books</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {tab === 'ngos' && (
              <div className="space-y-3">
                {ngos.length === 0 ? (
                  <p className="text-sm font-semibold text-brand-muted">No NGO verification requests.</p>
                ) : (
                  ngos.map((v) => (
                    <div
                      key={v.id}
                      className="rounded-card bg-brand-shell dark:bg-[#2A2636] border border-brand-border p-4 flex flex-wrap items-center justify-between gap-4"
                    >
                      <div>
                        <p className="text-sm font-extrabold text-brand-ink dark:text-white">
                          {v.organizationName} ({v.status})
                        </p>
                        <p className="text-xs font-semibold text-brand-muted">
                          Reg: {v.registrationNumber} • Applicant: {v.user?.email}
                        </p>
                        <a
                          href={v.documentUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="mt-1 inline-flex items-center gap-1 text-xs font-bold text-brand-purple-deep hover:underline"
                        >
                          View Certificate <ExternalLink className="h-3 w-3" />
                        </a>
                      </div>

                      {v.status === 'PENDING' && (
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => handleNgoDecision(v.id, 'REJECTED')}
                            className="rounded-full border border-brand-coral/40 text-brand-coral px-4 py-1.5 text-xs font-bold"
                          >
                            Reject
                          </button>
                          <button
                            type="button"
                            onClick={() => handleNgoDecision(v.id, 'APPROVED')}
                            className="rounded-full bg-brand-success text-white px-4 py-1.5 text-xs font-bold"
                          >
                            Approve
                          </button>
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            )}

            {tab === 'books' && (
              <div className="space-y-3">
                {books.map((b) => (
                  <div
                    key={b.id}
                    className="rounded-card bg-brand-shell dark:bg-[#2A2636] border border-brand-border p-4 flex flex-wrap items-center justify-between gap-4"
                  >
                    <div>
                      <p className="text-sm font-extrabold text-brand-ink dark:text-white">
                        {b.title} <span className="text-brand-purple-deep">({b.status})</span>
                      </p>
                      <p className="text-xs font-semibold text-brand-muted">
                        {b.author} • {b.city} • Donor: {b.donor?.email}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => handleBookModeration(b.id, 'REJECTED')}
                        className="rounded-full border border-brand-coral/40 text-brand-coral px-3.5 py-1.5 text-xs font-bold"
                      >
                        Reject
                      </button>
                      <button
                        type="button"
                        onClick={() => handleBookModeration(b.id, 'AVAILABLE')}
                        className="rounded-full bg-brand-success text-white px-4 py-1.5 text-xs font-bold"
                      >
                        Approve
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {tab === 'reports' && (
              <div className="space-y-3">
                {reports.length === 0 ? (
                  <p className="text-sm font-semibold text-brand-muted">No reports filed.</p>
                ) : (
                  reports.map((r) => (
                    <div
                      key={r.id}
                      className="rounded-card bg-brand-shell dark:bg-[#2A2636] border border-brand-border p-4 flex flex-wrap items-center justify-between gap-4"
                    >
                      <div>
                        <p className="text-sm font-extrabold text-brand-ink dark:text-white">
                          {r.targetType} • {r.reason} ({r.status})
                        </p>
                        <p className="text-xs font-semibold text-brand-muted">
                          Reported by {r.reporter?.email}
                          {r.targetBook ? ` • Book: ${r.targetBook.title}` : ''}
                          {r.details ? ` • "${r.details}"` : ''}
                        </p>
                      </div>

                      {r.status === 'OPEN' && (
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => handleResolveReport(r.id, 'NONE')}
                            className="rounded-full border border-brand-border bg-white px-3 py-1 text-xs font-bold"
                          >
                            Dismiss
                          </button>
                          <button
                            type="button"
                            onClick={() => handleResolveReport(r.id, 'WARNED')}
                            className="rounded-full bg-brand-warning text-white px-3 py-1 text-xs font-bold"
                          >
                            Warn
                          </button>
                          {r.targetBookId && (
                            <button
                              type="button"
                              onClick={() => handleResolveReport(r.id, 'LISTING_REMOVED')}
                              className="rounded-full bg-brand-coral text-white px-3 py-1 text-xs font-bold"
                            >
                              Remove Listing
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleResolveReport(r.id, 'BANNED')}
                            className="rounded-full bg-brand-ink text-white px-3 py-1 text-xs font-bold"
                          >
                            Ban User
                          </button>
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            )}

            {tab === 'users' && (
              <div className="space-y-3">
                {users.map((u) => (
                  <div
                    key={u.id}
                    className="rounded-card bg-brand-shell dark:bg-[#2A2636] border border-brand-border p-4 flex flex-wrap items-center justify-between gap-4"
                  >
                    <div>
                      <p className="text-sm font-extrabold text-brand-ink dark:text-white">
                        {u.profile?.fullName || u.email}{' '}
                        <span className="text-xs text-brand-purple-deep">
                          ({u.role} • {u.status})
                        </span>
                      </p>
                      <p className="text-xs font-semibold text-brand-muted">
                        {u.email} • {u.profile?.city || 'No city'}
                      </p>
                    </div>

                    {u.role !== 'ADMIN' && (
                      <div className="flex flex-wrap gap-2">
                        {['ACTIVE', 'WARNED', 'SUSPENDED', 'BANNED'].map((st) => (
                          <button
                            key={st}
                            type="button"
                            onClick={() => handleUserStatus(u.id, st)}
                            className={`rounded-full px-3 py-1 text-[11px] font-bold border ${
                              u.status === st
                                ? 'bg-brand-coral text-white border-brand-coral'
                                : 'bg-white dark:bg-[#211E2B] border-brand-border text-brand-muted'
                            }`}
                          >
                            {st}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}

            {tab === 'taxonomy' && (
              <div className="grid md:grid-cols-3 gap-4">
                <form
                  onSubmit={handleCreateCategory}
                  className="rounded-card bg-brand-shell dark:bg-[#2A2636] border border-brand-border p-4 space-y-3"
                >
                  <h2 className="text-sm font-extrabold">Add Category</h2>
                  <input
                    required
                    placeholder="Name (e.g. Law)"
                    value={catForm.name}
                    onChange={(e) => setCatForm({ ...catForm, name: e.target.value })}
                    className="w-full rounded-full border border-brand-border bg-white px-3.5 py-2 text-xs font-semibold"
                  />
                  <input
                    required
                    placeholder="slug (e.g. law)"
                    value={catForm.slug}
                    onChange={(e) => setCatForm({ ...catForm, slug: e.target.value })}
                    className="w-full rounded-full border border-brand-border bg-white px-3.5 py-2 text-xs font-semibold"
                  />
                  <button
                    type="submit"
                    className="rounded-full bg-brand-coral text-white px-4 py-2 text-xs font-bold"
                  >
                    Create Category
                  </button>
                </form>

                <form
                  onSubmit={handleCreateSubject}
                  className="rounded-card bg-brand-shell dark:bg-[#2A2636] border border-brand-border p-4 space-y-3"
                >
                  <h2 className="text-sm font-extrabold">Add Subject</h2>
                  <input
                    required
                    placeholder="Subject name"
                    value={subForm.name}
                    onChange={(e) => setSubForm({ ...subForm, name: e.target.value })}
                    className="w-full rounded-full border border-brand-border bg-white px-3.5 py-2 text-xs font-semibold"
                  />
                  <input
                    required
                    placeholder="slug"
                    value={subForm.slug}
                    onChange={(e) => setSubForm({ ...subForm, slug: e.target.value })}
                    className="w-full rounded-full border border-brand-border bg-white px-3.5 py-2 text-xs font-semibold"
                  />
                  <select
                    value={subForm.categoryId}
                    onChange={(e) => setSubForm({ ...subForm, categoryId: e.target.value })}
                    className="w-full rounded-full border border-brand-border bg-white px-3.5 py-2 text-xs font-semibold"
                  >
                    <option value="">Optional category</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                  <button
                    type="submit"
                    className="rounded-full bg-brand-purple text-white px-4 py-2 text-xs font-bold"
                  >
                    Create Subject
                  </button>
                </form>

                <form
                  onSubmit={handleCreateLocation}
                  className="rounded-card bg-brand-shell dark:bg-[#2A2636] border border-brand-border p-4 space-y-3"
                >
                  <h2 className="text-sm font-extrabold">Add City</h2>
                  <input
                    required
                    placeholder="City"
                    value={locForm.city}
                    onChange={(e) => setLocForm({ ...locForm, city: e.target.value })}
                    className="w-full rounded-full border border-brand-border bg-white px-3.5 py-2 text-xs font-semibold"
                  />
                  <input
                    required
                    placeholder="State"
                    value={locForm.state}
                    onChange={(e) => setLocForm({ ...locForm, state: e.target.value })}
                    className="w-full rounded-full border border-brand-border bg-white px-3.5 py-2 text-xs font-semibold"
                  />
                  <button
                    type="submit"
                    className="rounded-full bg-brand-success text-white px-4 py-2 text-xs font-bold"
                  >
                    Add City
                  </button>
                </form>
              </div>
            )}

            {tab === 'audit' && (
              <div className="space-y-2.5">
                {auditLogs.map((log) => (
                  <div
                    key={log.id}
                    className="rounded-2xl bg-brand-shell dark:bg-[#2A2636] border border-brand-border px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs"
                  >
                    <div>
                      <span className="font-extrabold text-brand-purple-deep">{log.action}</span>{' '}
                      <span className="font-semibold text-brand-ink dark:text-white">
                        on {log.entityType} ({log.entityId})
                      </span>
                    </div>
                    <span className="font-semibold text-brand-muted">
                      by {log.actor?.email || 'System'} •{' '}
                      {new Date(log.createdAt).toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </AppShell>
  );
}
