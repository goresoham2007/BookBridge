import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  CheckCircle2,
  Clock,
  Phone,
  Mail,
  MapPin,
  XCircle,
  Star,
  BookOpen,
  MessageCircle,
} from 'lucide-react';
import AppShell from '../components/layout/AppShell';
import ReviewModal from '../components/requests/ReviewModal';
import DonorTipNotice from '../components/requests/DonorTipNotice';
import BookMapViewer from '../components/map/BookMapViewer';
import { requestsApi } from '../api/requests.api';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { useToast } from '../context/ToastContext';
import { getApiErrorMessage } from '../api/client';

const STEPS = ['PENDING', 'APPROVED', 'HANDED_OVER', 'COMPLETED'];

function StatusSteps({ status }) {
  if (['DECLINED', 'CANCELLED', 'EXPIRED'].includes(status)) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-brand-coral/15 text-brand-coral px-3 py-1 text-[11px] font-extrabold">
        <XCircle className="h-3.5 w-3.5" />
        {status}
      </span>
    );
  }

  const activeIdx = STEPS.indexOf(status);
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {STEPS.map((step, idx) => {
        const done = idx <= activeIdx;
        return (
          <span
            key={step}
            className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${
              done
                ? 'bg-brand-success/15 text-brand-success'
                : 'bg-brand-shell dark:bg-[#2A2636] text-brand-muted'
            }`}
          >
            {step.replace('_', ' ')}
          </span>
        );
      })}
    </div>
  );
}

export default function RequestsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = searchParams.get('tab') || 'mine';
  const [tab, setTab] = useState(initialTab);
  const { user } = useAuth();
  const { openChatWith } = useSocket();
  const toast = useToast();

  const [sentRequests, setSentRequests] = useState([]);
  const [incomingRequests, setIncomingRequests] = useState([]);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [reviewTarget, setReviewTarget] = useState(null);
  const [trackingRequestId, setTrackingRequestId] = useState(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [sentRes, incRes, histRes] = await Promise.all([
        requestsApi.getMyRequests(),
        requestsApi.getIncomingRequests(),
        requestsApi.getDonationHistory(),
      ]);
      setSentRequests(sentRes.data?.requests || []);
      setIncomingRequests(incRes.data?.requests || []);
      setHistory(histRes.data?.donations || []);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const switchTab = (next) => {
    setTab(next);
    setSearchParams({ tab: next });
  };

  const handleRespond = async (id, action) => {
    try {
      await requestsApi.respondRequest(id, { action });
      toast.success(action === 'APPROVE' ? 'Request approved! Contact details unlocked.' : 'Request declined');
      loadData();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const handleCancel = async (id) => {
    try {
      await requestsApi.cancelRequest(id);
      toast.info('Request cancelled');
      loadData();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const handleConfirmHandover = async (id) => {
    try {
      const res = await requestsApi.confirmHandover(id);
      toast.success(res.message);
      loadData();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const activeList = tab === 'incoming' ? incomingRequests : sentRequests;

  return (
    <AppShell>
      <div className="pt-2 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold text-brand-ink dark:text-[#F5EFE7]">
              Requests & Handover Tracking
            </h1>
            <p className="text-xs font-semibold text-brand-muted">
              Track approvals, coordinate safe pickup, confirm handovers, and leave reviews.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {[
              { id: 'mine', label: `My Requests (${sentRequests.length})` },
              { id: 'incoming', label: `Incoming (${incomingRequests.length})` },
              { id: 'history', label: `History (${history.length})` },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => switchTab(item.id)}
                className={`rounded-full px-4 py-2 text-xs font-extrabold transition ${
                  tab === item.id
                    ? 'bg-brand-coral text-white shadow-card'
                    : 'bg-brand-shell dark:bg-[#2A2636] text-brand-muted border border-brand-border dark:border-[#3A3548]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-32 rounded-card bg-brand-shell dark:bg-[#2A2636] animate-pulse" />
            ))}
          </div>
        ) : tab === 'history' ? (
          history.length === 0 ? (
            <div className="rounded-card bg-brand-shell dark:bg-[#2A2636] border border-brand-border p-10 text-center">
              <BookOpen className="h-9 w-9 text-brand-muted mx-auto mb-2" />
              <p className="text-sm font-extrabold text-brand-ink dark:text-[#F5EFE7]">
                No donation history yet
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {history.map((d) => {
                const isDonor = d.donorId === user?.id;
                const partner = isDonor ? d.receiver : d.donor;
                const alreadyReviewed = d.reviews?.some((r) => r.reviewerId === user?.id);
                return (
                  <article
                    key={d.id}
                    className="rounded-card bg-brand-shell dark:bg-[#2A2636] border border-brand-border dark:border-[#3A3548] p-4 flex flex-wrap items-center justify-between gap-4"
                  >
                    <div>
                      <span className="rounded-full bg-white dark:bg-[#211E2B] px-2.5 py-0.5 text-[10px] font-extrabold text-brand-purple-deep border border-brand-border">
                        {isDonor ? 'Donated' : 'Received'} • {d.status}
                      </span>
                      <h3 className="mt-1.5 text-sm font-extrabold text-brand-ink dark:text-[#F5EFE7]">
                        {d.book?.title}
                      </h3>
                      <p className="text-xs font-semibold text-brand-muted">
                        Partner: {partner?.profile?.fullName || 'Community Member'} • Qty {d.quantity}
                      </p>
                    </div>

                    {d.status === 'COMPLETED' && !alreadyReviewed && (
                      <button
                        type="button"
                        onClick={() =>
                          setReviewTarget({
                            donationId: d.id,
                            recipientName: partner?.profile?.fullName,
                          })
                        }
                        className="rounded-full bg-brand-purple text-white font-bold px-4 py-2 text-xs inline-flex items-center gap-1.5"
                      >
                        <Star className="h-3.5 w-3.5" />
                        Leave Review
                      </button>
                    )}
                  </article>
                );
              })}
            </div>
          )
        ) : activeList.length === 0 ? (
          <div className="rounded-card bg-brand-shell dark:bg-[#2A2636] border border-brand-border dark:border-[#3A3548] p-10 text-center">
            <Clock className="h-9 w-9 text-brand-muted mx-auto mb-2" />
            <p className="text-sm font-extrabold text-brand-ink dark:text-[#F5EFE7]">
              {tab === 'incoming' ? 'No incoming book requests yet' : 'No requests sent yet'}
            </p>
            <Link
              to="/explore"
              className="mt-4 inline-flex rounded-full bg-brand-coral text-white font-bold px-5 py-2 text-xs"
            >
              Browse Available Books
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {tab === 'mine' && <DonorTipNotice />}
            {activeList.map((reqItem) => {
              const isIncoming = tab === 'incoming';
              const counterparty = isIncoming ? reqItem.requester : reqItem.donor;
              const unlocked = ['APPROVED', 'HANDED_OVER', 'COMPLETED'].includes(reqItem.status);
              const alreadyConfirmed = isIncoming
                ? reqItem.donorConfirmedHandover
                : reqItem.receiverConfirmedHandover;
              const alreadyReviewed = reqItem.donation?.reviews?.some(
                (r) => r.reviewerId === user?.id
              );

              return (
                <article
                  key={reqItem.id}
                  className="rounded-card bg-brand-shell dark:bg-[#2A2636] border border-brand-border dark:border-[#3A3548] p-5 space-y-3"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex gap-3.5">
                      {reqItem.book?.images?.[0]?.url ? (
                        <img
                          src={reqItem.book.images[0].url}
                          alt={reqItem.book.title}
                          className="h-20 w-14 rounded-xl object-cover shadow-book shrink-0"
                        />
                      ) : (
                        <div className="h-20 w-14 rounded-xl bg-brand-panel flex items-center justify-center shrink-0">
                          <BookOpen className="h-5 w-5 text-brand-muted" />
                        </div>
                      )}

                      <div>
                        <Link
                          to={`/books/${reqItem.book?.slug || reqItem.bookId}`}
                          className="text-sm font-extrabold text-brand-ink dark:text-[#F5EFE7] hover:text-brand-coral"
                        >
                          {reqItem.book?.title}
                        </Link>
                        <p className="text-xs font-semibold text-brand-muted mt-0.5">
                          {isIncoming ? 'Requested by' : 'Donor'}:{' '}
                          <span className="font-bold text-brand-ink dark:text-white">
                            {counterparty?.profile?.fullName}
                          </span>{' '}
                          • Qty {reqItem.quantityRequested}
                        </p>
                        {reqItem.message && (
                          <p className="mt-1.5 text-xs font-semibold italic text-brand-muted">
                            “{reqItem.message}”
                          </p>
                        )}
                      </div>
                    </div>

                    <StatusSteps status={reqItem.status} />
                  </div>

                  {unlocked && (
                    <div className="rounded-2xl bg-white dark:bg-[#211E2B] border border-brand-border dark:border-[#3A3548] p-3.5 flex flex-wrap gap-4 text-xs">
                      <span className="font-extrabold text-brand-success inline-flex items-center gap-1">
                        <CheckCircle2 className="h-4 w-4" />
                        Contact Unlocked:
                      </span>
                      {counterparty?.email && (
                        <span className="inline-flex items-center gap-1 font-semibold">
                          <Mail className="h-3.5 w-3.5 text-brand-purple" />
                          {counterparty.email}
                        </span>
                      )}
                      {counterparty?.profile?.phone && (
                        <span className="inline-flex items-center gap-1 font-semibold">
                          <Phone className="h-3.5 w-3.5 text-brand-coral" />
                          {counterparty.profile.phone}
                        </span>
                      )}
                      {counterparty?.profile?.addressLine && (
                        <span className="inline-flex items-center gap-1 font-semibold">
                          <MapPin className="h-3.5 w-3.5 text-brand-warning" />
                          {counterparty.profile.addressLine}
                        </span>
                      )}
                      {reqItem.book?.latitude && reqItem.book?.longitude && (
                        <button
                          type="button"
                          onClick={() =>
                            setTrackingRequestId((curr) =>
                              curr === reqItem.id ? null : reqItem.id
                            )
                          }
                          className="ml-auto rounded-full bg-brand-purple-soft text-brand-purple-deep px-3 py-1 text-[11px] font-extrabold hover:bg-brand-purple hover:text-white transition"
                        >
                          {trackingRequestId === reqItem.id
                            ? 'Hide Live Map'
                            : 'Track Exact Pickup on Map'}
                        </button>
                      )}
                    </div>
                  )}

                  {unlocked && trackingRequestId === reqItem.id && reqItem.book && (
                    <BookMapViewer
                      books={[reqItem.book]}
                      heightClass="h-60"
                      enableLiveTracking
                      autoStartTracking
                    />
                  )}

                  <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                    {isIncoming && reqItem.status === 'PENDING' && (
                      <>
                        <button
                          type="button"
                          onClick={() => handleRespond(reqItem.id, 'DECLINE')}
                          className="rounded-full border border-brand-coral/40 text-brand-coral px-4 py-1.5 text-xs font-bold hover:bg-brand-coral hover:text-white transition"
                        >
                          Decline
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRespond(reqItem.id, 'APPROVE')}
                          className="rounded-full bg-brand-success text-white px-5 py-1.5 text-xs font-bold shadow-sm"
                        >
                          Approve Request
                        </button>
                      </>
                    )}

                    {!isIncoming && ['PENDING', 'APPROVED'].includes(reqItem.status) && (
                      <button
                        type="button"
                        onClick={() => handleCancel(reqItem.id)}
                        className="rounded-full border border-brand-border bg-white dark:bg-[#211E2B] px-4 py-1.5 text-xs font-bold text-brand-muted hover:text-brand-coral"
                      >
                        Cancel Request
                      </button>
                    )}

                    {['APPROVED', 'HANDED_OVER'].includes(reqItem.status) && counterparty?.id && (
                      <button
                        type="button"
                        onClick={() =>
                          openChatWith({
                            recipientId: counterparty.id,
                            bookId: reqItem.bookId,
                            requestId: reqItem.id,
                          }).catch((err) => toast.error(getApiErrorMessage(err)))
                        }
                        className="rounded-full border border-brand-purple bg-brand-purple-soft text-brand-purple-deep px-4 py-1.5 text-xs font-bold inline-flex items-center gap-1"
                      >
                        <MessageCircle className="h-3.5 w-3.5" />
                        Chat
                      </button>
                    )}

                    {['APPROVED', 'HANDED_OVER'].includes(reqItem.status) && !alreadyConfirmed && (
                      <button
                        type="button"
                        onClick={() => handleConfirmHandover(reqItem.id)}
                        className="rounded-full bg-brand-coral hover:bg-brand-coral-hover text-white px-5 py-1.5 text-xs font-bold shadow-sm"
                      >
                        Confirm Handover
                      </button>
                    )}

                    {['APPROVED', 'HANDED_OVER'].includes(reqItem.status) && alreadyConfirmed && (
                      <span className="text-xs font-bold text-brand-purple-deep">
                        Waiting for other party to confirm handover...
                      </span>
                    )}

                    {reqItem.status === 'COMPLETED' && reqItem.donation?.id && !alreadyReviewed && (
                      <button
                        type="button"
                        onClick={() =>
                          setReviewTarget({
                            donationId: reqItem.donation.id,
                            recipientName: counterparty?.profile?.fullName,
                          })
                        }
                        className="rounded-full bg-brand-purple text-white px-4 py-1.5 text-xs font-bold inline-flex items-center gap-1"
                      >
                        <Star className="h-3.5 w-3.5" />
                        Leave Review
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      <ReviewModal
        donationId={reviewTarget?.donationId}
        recipientName={reviewTarget?.recipientName}
        onClose={() => setReviewTarget(null)}
        onSuccess={loadData}
      />
    </AppShell>
  );
}
