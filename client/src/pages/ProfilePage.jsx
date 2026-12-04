import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Camera,
  ShieldCheck,
  MailWarning,
  Building2,
  Lock,
  Trash2,
  Loader2,
  ArrowLeft,
  Upload,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { authApi, userApi } from '../api/auth.api';
import { getApiErrorMessage } from '../api/client';
import LocationPickerMap from '../components/map/LocationPickerMap';

export default function ProfilePage() {
  const { user, setUser, refreshUser, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [tab, setTab] = useState('profile');
  const [locations, setLocations] = useState([]);
  const [verifications, setVerifications] = useState([]);
  const [savingProfile, setSavingProfile] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [resendingEmail, setResendingEmail] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [submittingNgo, setSubmittingNgo] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState(false);

  const [profileForm, setProfileForm] = useState({
    fullName: '',
    role: 'BOTH',
    accountKind: 'INDIVIDUAL',
    bio: '',
    phone: '',
    city: '',
    area: '',
    pincode: '',
    addressLine: '',
    latitude: null,
    longitude: null,
    institutionName: '',
    classOrSemester: '',
    boardOrUniversity: '',
    ngoName: '',
    ngoRegistrationNo: '',
    ngoWebsite: '',
    preferredLanguage: 'en',
  });

  const [pwForm, setPwForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });

  const [ngoForm, setNgoForm] = useState({
    organizationName: '',
    registrationNumber: '',
    documentType: 'NGO Registration / 80G Certificate',
    notes: '',
    file: null,
  });

  const [deleteForm, setDeleteForm] = useState({
    password: '',
    confirmation: '',
  });

  useEffect(() => {
    if (!user) return;
    const p = user.profile || {};
    setProfileForm({
      fullName: p.fullName || '',
      role: user.role === 'ADMIN' ? 'ADMIN' : user.role || 'BOTH',
      accountKind: p.accountKind === 'INSTITUTION' ? 'STUDENT' : p.accountKind || 'INDIVIDUAL',
      bio: p.bio || '',
      phone: p.phone || '',
      city: p.city || '',
      area: p.area || '',
      pincode: p.pincode || '',
      addressLine: p.addressLine || '',
      latitude: p.latitude ?? null,
      longitude: p.longitude ?? null,
      institutionName: p.institutionName || '',
      classOrSemester: p.classOrSemester || '',
      boardOrUniversity: p.boardOrUniversity || '',
      ngoName: p.ngoName || '',
      ngoRegistrationNo: p.ngoRegistrationNo || '',
      ngoWebsite: p.ngoWebsite || '',
      preferredLanguage: p.preferredLanguage || 'en',
    });
    setNgoForm((prev) => ({
      ...prev,
      organizationName: p.ngoName || p.institutionName || '',
      registrationNumber: p.ngoRegistrationNo || '',
    }));
  }, [user]);

  useEffect(() => {
    userApi
      .getLocations()
      .then((res) => setLocations(res.data?.locations || []))
      .catch(() => {});
    userApi
      .listMyNgoVerifications()
      .then((res) => setVerifications(res.data?.verifications || []))
      .catch(() => {});
  }, []);

  const handleAvatarChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingAvatar(true);
    try {
      await userApi.uploadAvatar(file);
      await refreshUser();
      toast.success('Profile photo updated');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleProfileSave = async (e) => {
    e.preventDefault();
    if (profileForm.fullName.trim().length < 2) {
      toast.error('Full name must be at least 2 characters');
      return;
    }
    setSavingProfile(true);
    try {
      const payload = { ...profileForm };
      if (payload.role === 'ADMIN') delete payload.role;
      const res = await userApi.updateProfile(payload);
      setUser(res.data.user);
      toast.success('Profile saved');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setSavingProfile(false);
    }
  };

  const handleResendVerify = async () => {
    setResendingEmail(true);
    try {
      await authApi.resendVerification();
      toast.success('Verification email sent! Check your inbox.');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setResendingEmail(false);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    if (pwForm.newPassword !== pwForm.confirmPassword) {
      toast.error('New passwords do not match');
      return;
    }
    setSavingPassword(true);
    try {
      await authApi.changePassword({
        currentPassword: pwForm.currentPassword || undefined,
        newPassword: pwForm.newPassword,
      });
      setPwForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      toast.success('Password updated successfully');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setSavingPassword(false);
    }
  };

  const handleNgoSubmit = async (e) => {
    e.preventDefault();
    if (!ngoForm.file) {
      toast.error('Please select a verification document (PDF or image)');
      return;
    }
    const fd = new FormData();
    fd.append('organizationName', ngoForm.organizationName);
    fd.append('registrationNumber', ngoForm.registrationNumber);
    fd.append('documentType', ngoForm.documentType);
    if (ngoForm.notes) fd.append('notes', ngoForm.notes);
    fd.append('document', ngoForm.file);

    setSubmittingNgo(true);
    try {
      const res = await userApi.submitNgoVerification(fd);
      setVerifications((prev) => [res.data.verification, ...prev]);
      setNgoForm((prev) => ({ ...prev, notes: '', file: null }));
      toast.success('Verification request submitted');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setSubmittingNgo(false);
    }
  };

  const handleDeleteAccount = async (e) => {
    e.preventDefault();
    if (deleteForm.confirmation !== 'DELETE') {
      toast.error('Type DELETE in uppercase to confirm');
      return;
    }
    setDeletingAccount(true);
    try {
      await userApi.deleteAccount(deleteForm);
      await logout().catch(() => {});
      setUser(null);
      toast.info('Your account has been deleted');
      navigate('/');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setDeletingAccount(false);
    }
  };

  if (!user) return null;
  const profile = user.profile || {};

  return (
    <main className="min-h-screen bg-brand-canvas p-4 sm:p-8">
      <div className="mx-auto max-w-5xl rounded-shell bg-brand-shell shadow-shell border border-brand-border p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-sm font-bold text-brand-muted hover:text-brand-ink"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Home
          </Link>
          <button
            type="button"
            onClick={async () => {
              await logout();
              navigate('/login');
            }}
            className="rounded-pill border border-brand-border bg-white px-4 py-2 text-xs font-bold text-brand-ink hover:bg-brand-panel"
          >
            Sign Out
          </button>
        </div>

        {!user.isEmailVerified && (
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-card border border-brand-warning/40 bg-brand-warning/10 px-5 py-3.5">
            <div className="flex items-center gap-3">
              <MailWarning className="h-5 w-5 text-brand-warning shrink-0" />
              <p className="text-sm font-bold text-brand-ink">
                Your email ({user.email}) is not verified yet.
              </p>
            </div>
            <button
              type="button"
              onClick={handleResendVerify}
              disabled={resendingEmail}
              className="rounded-pill bg-brand-warning text-white px-4 py-1.5 text-xs font-bold disabled:opacity-60"
            >
              {resendingEmail ? 'Sending...' : 'Resend Verification'}
            </button>
          </div>
        )}

        <div className="rounded-card bg-white border border-brand-border p-6 shadow-card flex flex-wrap items-center justify-between gap-6">
          <div className="flex items-center gap-5">
            <div className="relative">
              <img
                src={
                  profile.avatarUrl ||
                  `https://api.dicebear.com/9.x/initials/svg?seed=${encodeURIComponent(
                    profile.fullName || user.email
                  )}`
                }
                alt={profile.fullName || 'User avatar'}
                className="h-20 w-20 rounded-full object-cover border-2 border-brand-border bg-brand-panel"
              />
              <label
                htmlFor="avatar-upload"
                title="Change profile photo"
                className="absolute -bottom-1 -right-1 h-8 w-8 rounded-full bg-brand-coral text-white flex items-center justify-center cursor-pointer shadow-card hover:bg-brand-coral-hover"
              >
                {uploadingAvatar ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Camera className="h-4 w-4" />
                )}
              </label>
              <input
                id="avatar-upload"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleAvatarChange}
                className="sr-only"
              />
            </div>

            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl font-extrabold text-brand-ink">
                  {profile.fullName || 'BookBridge Member'}
                </h1>
                {profile.isNgoVerified && (
                  <span className="inline-flex items-center gap-1 rounded-pill bg-brand-success/15 text-brand-success px-2.5 py-0.5 text-xs font-extrabold">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    Verified NGO
                  </span>
                )}
                <span className="rounded-pill bg-brand-purple-soft text-brand-purple-deep px-2.5 py-0.5 text-xs font-bold">
                  {user.role}
                </span>
              </div>
              <p className="text-sm font-semibold text-brand-muted mt-0.5">{user.email}</p>
              {profile.city && (
                <p className="text-xs font-bold text-brand-muted mt-1">
                  {profile.area ? `${profile.area}, ` : ''}
                  {profile.city}
                </p>
              )}
            </div>
          </div>

          <div className="flex gap-4">
            <div className="rounded-2xl bg-brand-shell px-4 py-2.5 text-center border border-brand-border">
              <p className="text-lg font-extrabold text-brand-ink">{profile.booksDonatedCount || 0}</p>
              <p className="text-[11px] font-bold text-brand-muted uppercase">Donated</p>
            </div>
            <div className="rounded-2xl bg-brand-shell px-4 py-2.5 text-center border border-brand-border">
              <p className="text-lg font-extrabold text-brand-ink">{profile.studentsHelpedCount || 0}</p>
              <p className="text-[11px] font-bold text-brand-muted uppercase">Helped</p>
            </div>
            <div className="rounded-2xl bg-brand-shell px-4 py-2.5 text-center border border-brand-border">
              <p className="text-lg font-extrabold text-brand-ink">
                {profile.ratingAvg ? profile.ratingAvg.toFixed(1) : '—'}
              </p>
              <p className="text-[11px] font-bold text-brand-muted uppercase">Rating</p>
            </div>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap gap-2">
          {[
            { id: 'profile', label: 'Edit Profile' },
            { id: 'ngo', label: 'NGO / Institution Verification', icon: Building2 },
            { id: 'security', label: 'Security & Account', icon: Lock },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`rounded-pill px-5 py-2 text-sm font-bold transition ${
                tab === item.id
                  ? 'bg-brand-coral text-white shadow-card'
                  : 'bg-white text-brand-muted border border-brand-border hover:text-brand-ink'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {tab === 'profile' && (
          <form
            onSubmit={handleProfileSave}
            className="mt-5 rounded-card bg-white border border-brand-border p-6 shadow-card space-y-5"
          >
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold uppercase text-brand-muted mb-1">
                  Full Name
                </label>
                <input
                  type="text"
                  value={profileForm.fullName}
                  onChange={(e) => setProfileForm({ ...profileForm, fullName: e.target.value })}
                  className="w-full rounded-pill border border-brand-border bg-brand-shell px-4 py-2.5 text-sm font-semibold"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-brand-muted mb-1">
                  Phone (shared only after request approval)
                </label>
                <input
                  type="text"
                  value={profileForm.phone}
                  onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                  placeholder="+91 9876543210"
                  className="w-full rounded-pill border border-brand-border bg-brand-shell px-4 py-2.5 text-sm font-semibold"
                />
              </div>

              {user.role !== 'ADMIN' && (
                <div>
                  <label className="block text-xs font-bold uppercase text-brand-muted mb-1">
                    Member Mode
                  </label>
                  <select
                    value={profileForm.role}
                    onChange={(e) => setProfileForm({ ...profileForm, role: e.target.value })}
                    className="w-full rounded-pill border border-brand-border bg-brand-shell px-4 py-2.5 text-sm font-semibold"
                  >
                    <option value="BOTH">Both Donate & Request</option>
                    <option value="DONOR">Donor Only</option>
                    <option value="RECEIVER">Receiver Only</option>
                  </select>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold uppercase text-brand-muted mb-1">
                  Account Type
                </label>
                <select
                  value={profileForm.accountKind}
                  onChange={(e) => setProfileForm({ ...profileForm, accountKind: e.target.value })}
                  className="w-full rounded-pill border border-brand-border bg-brand-shell px-4 py-2.5 text-sm font-semibold"
                >
                  <option value="INDIVIDUAL">Individual</option>
                  <option value="STUDENT">Student / School / College</option>
                  <option value="NGO">NGO / Non-Profit</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-brand-muted mb-1">
                  City
                </label>
                <input
                  list="bb-cities"
                  value={profileForm.city}
                  onChange={(e) => setProfileForm({ ...profileForm, city: e.target.value })}
                  placeholder="Pune"
                  className="w-full rounded-pill border border-brand-border bg-brand-shell px-4 py-2.5 text-sm font-semibold"
                />
                <datalist id="bb-cities">
                  {locations.map((loc) => (
                    <option key={loc.id} value={loc.city} />
                  ))}
                </datalist>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase text-brand-muted mb-1">
                    Area
                  </label>
                  <input
                    type="text"
                    value={profileForm.area}
                    onChange={(e) => setProfileForm({ ...profileForm, area: e.target.value })}
                    placeholder="Kothrud"
                    className="w-full rounded-pill border border-brand-border bg-brand-shell px-4 py-2.5 text-sm font-semibold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-brand-muted mb-1">
                    Pincode
                  </label>
                  <input
                    type="text"
                    value={profileForm.pincode}
                    onChange={(e) => setProfileForm({ ...profileForm, pincode: e.target.value })}
                    placeholder="411038"
                    className="w-full rounded-pill border border-brand-border bg-brand-shell px-4 py-2.5 text-sm font-semibold"
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-brand-muted mb-1">
                Pickup / Delivery Address (kept private until request accepted)
              </label>
              <input
                type="text"
                value={profileForm.addressLine}
                onChange={(e) => setProfileForm({ ...profileForm, addressLine: e.target.value })}
                placeholder="Landmark, street, or campus gate"
                className="w-full rounded-pill border border-brand-border bg-brand-shell px-4 py-2.5 text-sm font-semibold"
              />
            </div>

            <LocationPickerMap
              latitude={profileForm.latitude}
              longitude={profileForm.longitude}
              heightClass="h-52"
              onSelectLocation={(loc) =>
                setProfileForm((prev) => ({
                  ...prev,
                  latitude: loc.latitude ?? prev.latitude,
                  longitude: loc.longitude ?? prev.longitude,
                  city: loc.city || prev.city,
                  area: loc.area || prev.area,
                  pincode: loc.pincode || prev.pincode,
                }))
              }
            />

            <div className="grid sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold uppercase text-brand-muted mb-1">
                  School / College / NGO
                </label>
                <input
                  type="text"
                  value={profileForm.institutionName}
                  onChange={(e) =>
                    setProfileForm({ ...profileForm, institutionName: e.target.value })
                  }
                  className="w-full rounded-pill border border-brand-border bg-brand-shell px-4 py-2.5 text-sm font-semibold"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-brand-muted mb-1">
                  Class / Semester
                </label>
                <input
                  type="text"
                  value={profileForm.classOrSemester}
                  onChange={(e) =>
                    setProfileForm({ ...profileForm, classOrSemester: e.target.value })
                  }
                  className="w-full rounded-pill border border-brand-border bg-brand-shell px-4 py-2.5 text-sm font-semibold"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-brand-muted mb-1">
                  Preferred Language
                </label>
                <select
                  value={profileForm.preferredLanguage}
                  onChange={(e) =>
                    setProfileForm({ ...profileForm, preferredLanguage: e.target.value })
                  }
                  className="w-full rounded-pill border border-brand-border bg-brand-shell px-4 py-2.5 text-sm font-semibold"
                >
                  <option value="en">English</option>
                  <option value="hi">Hindi (हिन्दी)</option>
                  <option value="mr">Marathi (मराठी)</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-brand-muted mb-1">Bio</label>
              <textarea
                rows={3}
                value={profileForm.bio}
                onChange={(e) => setProfileForm({ ...profileForm, bio: e.target.value })}
                placeholder="Tell donors or students a bit about what you study or teach..."
                className="w-full rounded-card border border-brand-border bg-brand-shell px-4 py-3 text-sm font-semibold"
              />
            </div>

            <button
              type="submit"
              disabled={savingProfile}
              className="rounded-pill bg-brand-coral hover:bg-brand-coral-hover text-white font-bold px-6 py-2.5 text-sm inline-flex items-center gap-2 disabled:opacity-60"
            >
              {savingProfile && <Loader2 className="h-4 w-4 animate-spin" />}
              Save Profile
            </button>
          </form>
        )}

        {tab === 'ngo' && (
          <div className="mt-5 grid lg:grid-cols-2 gap-6">
            <form
              onSubmit={handleNgoSubmit}
              className="rounded-card bg-white border border-brand-border p-6 shadow-card space-y-4"
            >
              <h2 className="text-lg font-extrabold text-brand-ink">Submit NGO / Institution Proof</h2>
              <p className="text-xs font-semibold text-brand-muted">
                Verified NGOs and schools receive a trust badge and priority visibility for bulk
                donations.
              </p>

              <div>
                <label className="block text-xs font-bold uppercase text-brand-muted mb-1">
                  Organization Name
                </label>
                <input
                  type="text"
                  required
                  value={ngoForm.organizationName}
                  onChange={(e) => setNgoForm({ ...ngoForm, organizationName: e.target.value })}
                  className="w-full rounded-pill border border-brand-border bg-brand-shell px-4 py-2.5 text-sm font-semibold"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-brand-muted mb-1">
                  Registration / Trust Number
                </label>
                <input
                  type="text"
                  required
                  value={ngoForm.registrationNumber}
                  onChange={(e) => setNgoForm({ ...ngoForm, registrationNumber: e.target.value })}
                  className="w-full rounded-pill border border-brand-border bg-brand-shell px-4 py-2.5 text-sm font-semibold"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-brand-muted mb-1">
                  Document Type
                </label>
                <input
                  type="text"
                  required
                  value={ngoForm.documentType}
                  onChange={(e) => setNgoForm({ ...ngoForm, documentType: e.target.value })}
                  className="w-full rounded-pill border border-brand-border bg-brand-shell px-4 py-2.5 text-sm font-semibold"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-brand-muted mb-1">
                  Upload Certificate (PDF / JPEG / PNG, max 8MB)
                </label>
                <label className="flex items-center gap-2 rounded-card border border-dashed border-brand-purple bg-brand-purple-soft/50 px-4 py-3 text-sm font-bold text-brand-purple-deep cursor-pointer">
                  <Upload className="h-4 w-4" />
                  <span>{ngoForm.file ? ngoForm.file.name : 'Choose document file...'}</span>
                  <input
                    type="file"
                    accept="application/pdf,image/jpeg,image/png,image/webp"
                    onChange={(e) => setNgoForm({ ...ngoForm, file: e.target.files?.[0] || null })}
                    className="sr-only"
                  />
                </label>
              </div>

              <button
                type="submit"
                disabled={submittingNgo}
                className="rounded-pill bg-brand-purple hover:bg-brand-purple-deep text-white font-bold px-6 py-2.5 text-sm inline-flex items-center gap-2 disabled:opacity-60"
              >
                {submittingNgo && <Loader2 className="h-4 w-4 animate-spin" />}
                Submit for Review
              </button>
            </form>

            <div className="rounded-card bg-white border border-brand-border p-6 shadow-card">
              <h2 className="text-lg font-extrabold text-brand-ink mb-3">Submission History</h2>
              {verifications.length === 0 ? (
                <p className="text-sm font-semibold text-brand-muted">
                  No verification documents submitted yet.
                </p>
              ) : (
                <div className="space-y-3">
                  {verifications.map((v) => (
                    <div
                      key={v.id}
                      className="rounded-2xl border border-brand-border bg-brand-shell p-4"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-extrabold text-brand-ink">{v.organizationName}</p>
                        <span className="rounded-pill bg-white px-2.5 py-0.5 text-xs font-extrabold border border-brand-border">
                          {v.status}
                        </span>
                      </div>
                      <p className="text-xs font-semibold text-brand-muted mt-1">
                        Reg: {v.registrationNumber} • {v.documentType}
                      </p>
                      {v.rejectionReason && (
                        <p className="text-xs font-bold text-brand-coral mt-1">
                          Reason: {v.rejectionReason}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {tab === 'security' && (
          <div className="mt-5 grid lg:grid-cols-2 gap-6">
            <form
              onSubmit={handlePasswordChange}
              className="rounded-card bg-white border border-brand-border p-6 shadow-card space-y-4"
            >
              <h2 className="text-lg font-extrabold text-brand-ink">Change Password</h2>
              {user.hasPassword && (
                <div>
                  <label className="block text-xs font-bold uppercase text-brand-muted mb-1">
                    Current Password
                  </label>
                  <input
                    type="password"
                    value={pwForm.currentPassword}
                    onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })}
                    className="w-full rounded-pill border border-brand-border bg-brand-shell px-4 py-2.5 text-sm font-semibold"
                  />
                </div>
              )}
              <div>
                <label className="block text-xs font-bold uppercase text-brand-muted mb-1">
                  New Password
                </label>
                <input
                  type="password"
                  value={pwForm.newPassword}
                  onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })}
                  className="w-full rounded-pill border border-brand-border bg-brand-shell px-4 py-2.5 text-sm font-semibold"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-brand-muted mb-1">
                  Confirm New Password
                </label>
                <input
                  type="password"
                  value={pwForm.confirmPassword}
                  onChange={(e) => setPwForm({ ...pwForm, confirmPassword: e.target.value })}
                  className="w-full rounded-pill border border-brand-border bg-brand-shell px-4 py-2.5 text-sm font-semibold"
                />
              </div>
              <button
                type="submit"
                disabled={savingPassword}
                className="rounded-pill bg-brand-purple hover:bg-brand-purple-deep text-white font-bold px-6 py-2.5 text-sm"
              >
                {savingPassword ? 'Updating...' : 'Update Password'}
              </button>
            </form>

            <form
              onSubmit={handleDeleteAccount}
              className="rounded-card bg-white border border-brand-coral/40 p-6 shadow-card space-y-4"
            >
              <div className="flex items-center gap-2 text-brand-coral">
                <Trash2 className="h-5 w-5" />
                <h2 className="text-lg font-extrabold">Delete Account</h2>
              </div>
              <p className="text-xs font-semibold text-brand-muted">
                This permanently removes your personal details and revokes active sessions.
              </p>
              {user.hasPassword && (
                <div>
                  <label className="block text-xs font-bold uppercase text-brand-muted mb-1">
                    Confirm Password
                  </label>
                  <input
                    type="password"
                    value={deleteForm.password}
                    onChange={(e) => setDeleteForm({ ...deleteForm, password: e.target.value })}
                    className="w-full rounded-pill border border-brand-border bg-brand-shell px-4 py-2.5 text-sm font-semibold"
                  />
                </div>
              )}
              <div>
                <label className="block text-xs font-bold uppercase text-brand-muted mb-1">
                  Type DELETE to confirm
                </label>
                <input
                  type="text"
                  value={deleteForm.confirmation}
                  onChange={(e) => setDeleteForm({ ...deleteForm, confirmation: e.target.value })}
                  placeholder="DELETE"
                  className="w-full rounded-pill border border-brand-border bg-brand-shell px-4 py-2.5 text-sm font-semibold"
                />
              </div>
              <button
                type="submit"
                disabled={deletingAccount}
                className="rounded-pill bg-brand-coral hover:bg-brand-coral-hover text-white font-bold px-6 py-2.5 text-sm disabled:opacity-60"
              >
                {deletingAccount ? 'Deleting...' : 'Delete My Account'}
              </button>
            </form>
          </div>
        )}
      </div>
    </main>
  );
}
