import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { HandHeart, Plus, MapPin, MessageCircle, CheckCircle2, X } from 'lucide-react';
import AppShell from '../components/layout/AppShell';
import { wantedApi } from '../api/wanted.api';
import { booksApi } from '../api/books.api';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { useToast } from '../context/ToastContext';
import { getApiErrorMessage } from '../api/client';
import { usePageMeta } from '../hooks/usePageMeta';

export default function WantedBoardPage() {
  usePageMeta({
    title: 'Wanted Board',
    description: 'Browse books requested by students and verified NGOs, or post a book you need.',
    path: '/wanted',
  });

  const { user } = useAuth();
  const { setActiveConversationId } = useSocket();
  const toast = useToast();
  const navigate = useNavigate();

  const [posts, setPosts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [cityFilter, setCityFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [showPostForm, setShowPostForm] = useState(false);

  const [form, setForm] = useState({
    title: '',
    author: '',
    isbn: '',
    categoryId: '',
    classOrSemester: '',
    boardOrUniversity: '',
    city: user?.profile?.city || '',
    description: '',
  });

  const loadPosts = useCallback(async () => {
    setLoading(true);
    try {
      const res = await wantedApi.list({
        city: cityFilter || undefined,
        status: 'OPEN',
      });
      setPosts(res.data?.posts || []);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [cityFilter, toast]);

  useEffect(() => {
    loadPosts();
    booksApi
      .getCategories()
      .then((res) => setCategories(res.data?.categories || []))
      .catch(() => {});
  }, [loadPosts]);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!user) {
      navigate('/login');
      return;
    }
    try {
      await wantedApi.create(form);
      toast.success('Wanted post published!');
      setShowPostForm(false);
      setForm({
        title: '',
        author: '',
        isbn: '',
        categoryId: '',
        classOrSemester: '',
        boardOrUniversity: '',
        city: user?.profile?.city || '',
        description: '',
      });
      loadPosts();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const handleRespond = async (post) => {
    if (!user) {
      toast.info('Please sign in to respond to a student request');
      navigate('/login');
      return;
    }
    const message = window.prompt(
      `Send a message about "${post.title}" to ${post.requester?.profile?.fullName || 'requester'}:`,
      'Hi! I have this book available to donate.'
    );
    if (!message) return;

    try {
      const res = await wantedApi.respond(post.id, { message });
      setActiveConversationId(res.data.conversationId);
      toast.success('Response sent! Opened chat thread.');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const handleMarkFulfilled = async (postId) => {
    try {
      await wantedApi.updateStatus(postId, { status: 'FULFILLED' });
      toast.success('Marked as fulfilled!');
      loadPosts();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  return (
    <AppShell>
      <div className="pt-2 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="h-10 w-10 rounded-2xl bg-brand-purple-soft text-brand-purple-deep flex items-center justify-center">
              <HandHeart className="h-5 w-5" />
            </span>
            <div>
              <h1 className="text-2xl font-extrabold text-brand-ink dark:text-[#F5EFE7]">
                Wanted Books Board
              </h1>
              <p className="text-xs font-semibold text-brand-muted">
                Students & NGOs post books they need; donors can respond directly.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <input
              type="text"
              value={cityFilter}
              onChange={(e) => setCityFilter(e.target.value)}
              placeholder="Filter by city..."
              className="rounded-full border border-brand-border dark:border-[#3A3548] bg-brand-shell dark:bg-[#2A2636] px-4 py-2 text-xs font-semibold"
            />
            <button
              type="button"
              onClick={() => {
                if (!user) {
                  toast.info('Please sign in to post a needed book');
                  navigate('/login');
                  return;
                }
                setShowPostForm((v) => !v);
              }}
              className="rounded-full bg-brand-coral hover:bg-brand-coral-hover text-white font-extrabold px-5 py-2 text-xs inline-flex items-center gap-1.5 shadow-card"
            >
              {showPostForm ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
              {showPostForm ? 'Close' : 'Request a Book'}
            </button>
          </div>
        </div>

        {showPostForm && (
          <form
            onSubmit={handleCreate}
            className="rounded-card bg-brand-shell dark:bg-[#2A2636] border border-brand-border dark:border-[#3A3548] p-5 grid sm:grid-cols-2 gap-3"
          >
            <input
              required
              placeholder="Book Title *"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="rounded-full border border-brand-border bg-white dark:bg-[#211E2B] px-4 py-2.5 text-xs font-semibold"
            />
            <input
              placeholder="Author"
              value={form.author}
              onChange={(e) => setForm({ ...form, author: e.target.value })}
              className="rounded-full border border-brand-border bg-white dark:bg-[#211E2B] px-4 py-2.5 text-xs font-semibold"
            />
            <select
              value={form.categoryId}
              onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
              className="rounded-full border border-brand-border bg-white dark:bg-[#211E2B] px-4 py-2.5 text-xs font-semibold"
            >
              <option value="">Category (optional)</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <input
              required
              placeholder="City *"
              value={form.city}
              onChange={(e) => setForm({ ...form, city: e.target.value })}
              className="rounded-full border border-brand-border bg-white dark:bg-[#211E2B] px-4 py-2.5 text-xs font-semibold"
            />
            <input
              placeholder="Class / Semester"
              value={form.classOrSemester}
              onChange={(e) => setForm({ ...form, classOrSemester: e.target.value })}
              className="rounded-full border border-brand-border bg-white dark:bg-[#211E2B] px-4 py-2.5 text-xs font-semibold"
            />
            <input
              placeholder="Board / University"
              value={form.boardOrUniversity}
              onChange={(e) => setForm({ ...form, boardOrUniversity: e.target.value })}
              className="rounded-full border border-brand-border bg-white dark:bg-[#211E2B] px-4 py-2.5 text-xs font-semibold"
            />
            <textarea
              rows={2}
              placeholder="Any edition or exam details..."
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="sm:col-span-2 rounded-card border border-brand-border bg-white dark:bg-[#211E2B] px-4 py-2.5 text-xs font-semibold"
            />
            <div className="sm:col-span-2 flex justify-end">
              <button
                type="submit"
                className="rounded-full bg-brand-purple text-white font-bold px-6 py-2 text-xs"
              >
                Post to Wanted Board
              </button>
            </div>
          </form>
        )}

        {loading ? (
          <div className="grid sm:grid-cols-2 gap-4">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="h-36 rounded-card bg-brand-shell dark:bg-[#2A2636] animate-pulse" />
            ))}
          </div>
        ) : posts.length === 0 ? (
          <div className="rounded-card bg-brand-shell dark:bg-[#2A2636] border border-brand-border p-10 text-center">
            <HandHeart className="h-9 w-9 text-brand-muted mx-auto mb-2" />
            <p className="text-sm font-extrabold text-brand-ink dark:text-[#F5EFE7]">
              No open wanted posts matching your filter
            </p>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 gap-4">
            {posts.map((post) => {
              const isMine = user?.id === post.requesterId;
              return (
                <article
                  key={post.id}
                  className="rounded-card bg-brand-shell dark:bg-[#2A2636] border border-brand-border dark:border-[#3A3548] p-5 flex flex-col justify-between gap-3"
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="rounded-full bg-brand-purple-soft text-brand-purple-deep px-2.5 py-0.5 text-[10px] font-extrabold">
                        {post.category?.name || 'Book Needed'}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-brand-muted">
                        <MapPin className="h-3 w-3 text-brand-coral" />
                        {post.city}
                      </span>
                    </div>
                    <h2 className="mt-2 text-base font-extrabold text-brand-ink dark:text-[#F5EFE7]">
                      {post.title}
                    </h2>
                    {post.author && (
                      <p className="text-xs font-semibold text-brand-muted">by {post.author}</p>
                    )}
                    {post.description && (
                      <p className="mt-1.5 text-xs font-semibold text-brand-muted line-clamp-2">
                        {post.description}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-brand-border dark:border-[#3A3548]">
                    <span className="text-[11px] font-bold text-brand-muted">
                      Posted by {post.requester?.profile?.fullName || 'Student'}
                    </span>

                    {isMine ? (
                      <button
                        type="button"
                        onClick={() => handleMarkFulfilled(post.id)}
                        className="rounded-full bg-brand-success text-white px-3.5 py-1.5 text-xs font-bold inline-flex items-center gap-1"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Mark Fulfilled
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleRespond(post)}
                        className="rounded-full bg-brand-coral hover:bg-brand-coral-hover text-white px-4 py-1.5 text-xs font-bold inline-flex items-center gap-1"
                      >
                        <MessageCircle className="h-3.5 w-3.5" />
                        I Have This Book
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </AppShell>
  );
}
