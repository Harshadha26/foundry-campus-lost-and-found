import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  PlusCircle,
  Pencil,
  Trash2,
  CheckCircle2,
  RotateCcw,
  LogOut,
  Eye,
  MapPin,
  Calendar,
  Loader2,
  User,
  Mail,
  IdCard,
  Save,
  X,
} from 'lucide-react';
import { itemsApi, usersApi, resolveImageUrl } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { formatDate, getApiErrorMessage, getApiFieldErrors } from '../utils/format';
import StatusBadge from '../components/StatusBadge';
import RewardBadge from '../components/RewardBadge';
import EmptyState from '../components/EmptyState';
import ConfirmModal from '../components/ConfirmModal';

export default function MyReportsPage() {
  const { user, setUser, logout } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [items, setItems] = useState([]);
  const [stats, setStats] = useState({
    total_reports: 0,
    active_reports: 0,
    recovered_reports: 0,
  });
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('Active');
  const [busyId, setBusyId] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  // Profile edit state
  const [editingProfile, setEditingProfile] = useState(false);
  const [profileForm, setProfileForm] = useState({
    name: user?.name || '',
    email: user?.email || '',
  });
  const [profileErrors, setProfileErrors] = useState({});
  const [profileSaving, setProfileSaving] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [reportsData, profileData] = await Promise.all([
        itemsApi.mine(),
        usersApi.getMe(),
      ]);
      setItems(reportsData.items || []);
      setStats(
        reportsData.stats || {
          total_reports: 0,
          active_reports: 0,
          recovered_reports: 0,
        }
      );
      if (profileData.user) {
        setUser(profileData.user);
        setProfileForm({ name: profileData.user.name, email: profileData.user.email });
      }
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to load your reports.'));
    } finally {
      setLoading(false);
    }
  }, [setUser, toast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleToggleStatus = async (item) => {
    const nextStatus = item.status === 'Active' ? 'Recovered' : 'Active';
    setBusyId(item.id);
    try {
      const data = await itemsApi.updateStatus(item.id, nextStatus);
      toast.success(data.message);
      await loadData();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Could not update item status.'));
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleteLoading(true);
    try {
      const data = await itemsApi.remove(deleteTarget.id);
      toast.success(data.message || 'Report deleted.');
      setDeleteTarget(null);
      await loadData();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Could not delete report.'));
    } finally {
      setDeleteLoading(false);
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setProfileErrors({});
    setProfileSaving(true);
    try {
      const data = await usersApi.updateMe({
        name: profileForm.name.trim(),
        email: profileForm.email.trim().toLowerCase(),
      });
      setUser(data.user);
      setEditingProfile(false);
      toast.success(data.message || 'Profile updated successfully.');
      // Refresh report list so owner_name/owner_email reflect immediately
      const reportsData = await itemsApi.mine();
      setItems(reportsData.items || []);
    } catch (err) {
      setProfileErrors(getApiFieldErrors(err));
      toast.error(getApiErrorMessage(err, 'Could not update profile.'));
    } finally {
      setProfileSaving(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    toast.info('You have been logged out.');
    navigate('/');
  };

  const filteredItems = items.filter((item) => {
    if (tab === 'All') return true;
    return item.status === tab;
  });

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            My Reports &amp; Profile
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Manage your lost-item reports, mark recovered items, or update your account details.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <Link to="/report" className="btn-primary">
            <PlusCircle className="h-4 w-4" />
            Report Lost Item
          </Link>
          <button type="button" onClick={handleLogout} className="btn-danger">
            <LogOut className="h-4 w-4" />
            Log Out
          </button>
        </div>
      </div>

      {/* Account & Stats Row */}
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="card p-6 lg:col-span-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">Student Account</h2>
            {!editingProfile ? (
              <button
                type="button"
                onClick={() => {
                  setProfileForm({ name: user?.name || '', email: user?.email || '' });
                  setProfileErrors({});
                  setEditingProfile(true);
                }}
                className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold text-brand-600 hover:bg-brand-50"
              >
                <Pencil className="h-3.5 w-3.5" />
                Edit
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setEditingProfile(false)}
                className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold text-slate-500 hover:bg-slate-100"
              >
                <X className="h-3.5 w-3.5" />
                Cancel
              </button>
            )}
          </div>

          {!editingProfile ? (
            <div className="mt-4 space-y-3 text-sm">
              <div className="flex items-center gap-3">
                <User className="h-4 w-4 text-slate-400" />
                <span className="font-semibold text-slate-900">{user?.name}</span>
              </div>
              <div className="flex items-center gap-3">
                <Mail className="h-4 w-4 text-slate-400" />
                <span className="truncate text-slate-700">{user?.email}</span>
              </div>
              <div className="flex items-center gap-3">
                <IdCard className="h-4 w-4 text-slate-400" />
                <span className="font-mono text-xs font-semibold text-slate-700 bg-slate-100 px-2 py-0.5 rounded-md">
                  {user?.studentId}
                </span>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSaveProfile} className="mt-4 space-y-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Full Name</label>
                <input
                  type="text"
                  value={profileForm.name}
                  onChange={(e) => setProfileForm((p) => ({ ...p, name: e.target.value }))}
                  className={`input-field py-2 ${profileErrors.name ? 'input-error' : ''}`}
                  required
                />
                {profileErrors.name && (
                  <p className="mt-1 text-xs text-rose-600">{profileErrors.name}</p>
                )}
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Email ID</label>
                <input
                  type="email"
                  value={profileForm.email}
                  onChange={(e) => setProfileForm((p) => ({ ...p, email: e.target.value }))}
                  className={`input-field py-2 ${profileErrors.email ? 'input-error' : ''}`}
                  required
                />
                {profileErrors.email && (
                  <p className="mt-1 text-xs text-rose-600">{profileErrors.email}</p>
                )}
              </div>
              <p className="text-[11px] text-slate-500">
                Note: Your Student ID (<span className="font-mono">{user?.studentId}</span>) cannot
                be changed. Remember to use your updated Name when logging in next time.
              </p>
              <button
                type="submit"
                disabled={profileSaving}
                className="btn-primary w-full py-2 text-xs"
              >
                {profileSaving ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Save className="h-3.5 w-3.5" />
                )}
                Save Account Details
              </button>
            </form>
          )}
        </div>

        <div className="grid grid-cols-3 gap-4 lg:col-span-7">
          <div className="card flex flex-col justify-center p-5 text-center sm:p-6">
            <p className="text-3xl font-extrabold text-slate-900">{stats.total_reports}</p>
            <p className="mt-1 text-xs font-semibold text-slate-500">Total Reports</p>
          </div>
          <div className="card flex flex-col justify-center p-5 text-center sm:p-6">
            <p className="text-3xl font-extrabold text-brand-600">{stats.active_reports}</p>
            <p className="mt-1 text-xs font-semibold text-slate-500">Active Lost</p>
          </div>
          <div className="card flex flex-col justify-center p-5 text-center sm:p-6">
            <p className="text-3xl font-extrabold text-emerald-600">{stats.recovered_reports}</p>
            <p className="mt-1 text-xs font-semibold text-slate-500">Recovered</p>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="mt-8 flex items-center gap-2 border-b border-slate-200 pb-3">
        {[
          { key: 'Active', label: `Active (${stats.active_reports})` },
          { key: 'Recovered', label: `Recovered (${stats.recovered_reports})` },
          { key: 'All', label: `All (${stats.total_reports})` },
        ].map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key)}
            className={`rounded-xl px-4 py-2 text-sm font-semibold transition-colors ${
              tab === t.key
                ? 'bg-brand-600 text-white shadow-sm'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Reports List */}
      <div className="mt-6">
        {loading ? (
          <div className="flex min-h-[240px] flex-col items-center justify-center gap-3">
            <Loader2 className="h-7 w-7 animate-spin text-brand-600" />
            <p className="text-sm text-slate-500">Loading your reports...</p>
          </div>
        ) : filteredItems.length === 0 ? (
          <EmptyState
            title={
              tab === 'Recovered'
                ? 'No recovered items yet'
                : tab === 'Active'
                ? 'No active lost-item reports'
                : 'You have not reported any lost items yet'
            }
            description={
              tab === 'Recovered'
                ? 'Once a fellow student returns your item, mark it as Recovered to remove it from the active homepage.'
                : 'Report a lost item anytime and it will appear immediately on the public campus board.'
            }
            action={
              tab !== 'Recovered' && (
                <Link to="/report" className="btn-primary">
                  <PlusCircle className="h-4 w-4" />
                  Report Lost Item
                </Link>
              )
            }
          />
        ) : (
          <div className="space-y-4">
            {filteredItems.map((item) => (
              <div
                key={item.id}
                className="card flex flex-col gap-5 p-4 transition-shadow hover:shadow-cardHover sm:flex-row sm:items-center sm:p-5"
              >
                <Link
                  to={`/items/${item.id}`}
                  className="h-32 w-full shrink-0 overflow-hidden rounded-xl bg-slate-100 sm:h-24 sm:w-32"
                >
                  <img
                    src={resolveImageUrl(item.image_url)}
                    alt={item.item_name}
                    className="h-full w-full object-cover"
                  />
                </Link>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge status={item.status} />
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                      {item.category}
                    </span>
                    <RewardBadge amount={item.reward_amount} />
                  </div>
                  <Link
                    to={`/items/${item.id}`}
                    className="mt-2 block truncate text-lg font-bold text-slate-900 hover:text-brand-600"
                  >
                    {item.item_name}
                  </Link>
                  <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5 text-brand-500" />
                      {item.lost_location}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5 text-accent-500" />
                      Lost {formatDate(item.date_lost)}
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 sm:shrink-0 sm:flex-col sm:items-stretch lg:flex-row">
                  <Link
                    to={`/items/${item.id}`}
                    className="btn-secondary px-3 py-2 text-xs"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    View
                  </Link>
                  <Link
                    to={`/items/${item.id}/edit`}
                    className="btn-secondary px-3 py-2 text-xs"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Edit
                  </Link>
                  <button
                    type="button"
                    onClick={() => handleToggleStatus(item)}
                    disabled={busyId === item.id}
                    className="btn-secondary px-3 py-2 text-xs"
                  >
                    {busyId === item.id ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : item.status === 'Active' ? (
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                    ) : (
                      <RotateCcw className="h-3.5 w-3.5 text-brand-600" />
                    )}
                    {item.status === 'Active' ? 'Mark Recovered' : 'Mark Active'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(item)}
                    className="btn-danger px-3 py-2 text-xs"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Lost Item Report?"
        description={`Are you sure you want to permanently delete "${deleteTarget?.item_name}"? This action cannot be undone.`}
        confirmLabel="Delete Report"
        loading={deleteLoading}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
