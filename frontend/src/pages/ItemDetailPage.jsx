import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  MapPin,
  Calendar,
  Mail,
  User,
  Tag,
  Clock,
  CheckCircle2,
  Pencil,
  Trash2,
  RotateCcw,
  Loader2,
  ImageOff,
  Copy,
  Check,
  Info,
} from 'lucide-react';
import { itemsApi, resolveImageUrl } from '../services/api';
import { useToast } from '../context/ToastContext';
import {
  buildMailtoLink,
  formatDate,
  formatRelativeTime,
  getApiErrorMessage,
} from '../utils/format';
import StatusBadge from '../components/StatusBadge';
import RewardBadge from '../components/RewardBadge';
import ConfirmModal from '../components/ConfirmModal';

export default function ItemDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();

  const [item, setItem] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [imgError, setImgError] = useState(false);
  const [copied, setCopied] = useState(false);

  const [statusLoading, setStatusLoading] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    itemsApi
      .getById(id)
      .then((data) => {
        if (!active) return;
        setItem(data.item);
      })
      .catch((err) => {
        if (!active) return;
        setError(getApiErrorMessage(err, 'This lost-item report could not be found.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  const handleCopyEmail = async () => {
    if (!item?.owner_email) return;
    try {
      await navigator.clipboard.writeText(item.owner_email);
      setCopied(true);
      toast.info('Owner email copied to clipboard.');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error('Could not copy email address.');
    }
  };

  const handleToggleStatus = async () => {
    if (!item) return;
    const nextStatus = item.status === 'Active' ? 'Recovered' : 'Active';
    setStatusLoading(true);
    try {
      const data = await itemsApi.updateStatus(item.id, nextStatus);
      setItem(data.item);
      toast.success(data.message);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Could not update item status.'));
    } finally {
      setStatusLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!item) return;
    setDeleteLoading(true);
    try {
      const data = await itemsApi.remove(item.id);
      toast.success(data.message || 'Report deleted.');
      navigate('/my-reports', { replace: true });
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Could not delete report.'));
      setDeleteLoading(false);
      setDeleteModalOpen(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3">
        <Loader2 className="h-8 w-8 animate-spin text-brand-600" />
        <p className="text-sm font-medium text-slate-500">Loading item details...</p>
      </div>
    );
  }

  if (error || !item) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center">
        <div className="card p-8">
          <h1 className="text-xl font-bold text-slate-900">Item Report Not Found</h1>
          <p className="mt-2 text-sm text-slate-600">{error}</p>
          <Link to="/items" className="btn-primary mt-6">
            Browse Active Lost Items
          </Link>
        </div>
      </div>
    );
  }

  const imageSrc = resolveImageUrl(item.image_url);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/items"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 transition-colors hover:text-brand-600"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Lost Items
        </Link>

        {item.is_owner && (
          <div className="flex flex-wrap items-center gap-2">
            <Link to={`/items/${item.id}/edit`} className="btn-secondary px-3.5 py-2 text-xs">
              <Pencil className="h-3.5 w-3.5" />
              Edit Report
            </Link>
            <button
              type="button"
              onClick={handleToggleStatus}
              disabled={statusLoading}
              className="btn-secondary px-3.5 py-2 text-xs"
            >
              {statusLoading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : item.status === 'Active' ? (
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
              ) : (
                <RotateCcw className="h-3.5 w-3.5 text-brand-600" />
              )}
              {item.status === 'Active' ? 'Mark Recovered' : 'Reopen as Active'}
            </button>
            <button
              type="button"
              onClick={() => setDeleteModalOpen(true)}
              className="btn-danger px-3.5 py-2 text-xs"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete
            </button>
          </div>
        )}
      </div>

      <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Large Item Image */}
        <div className="lg:col-span-7">
          <div className="card overflow-hidden bg-slate-100">
            {imageSrc && !imgError ? (
              <img
                src={imageSrc}
                alt={item.item_name}
                onError={() => setImgError(true)}
                className="max-h-[540px] w-full object-contain bg-slate-900/[0.03]"
              />
            ) : (
              <div className="flex h-80 flex-col items-center justify-center gap-2 text-slate-400">
                <ImageOff className="h-10 w-10" />
                <span className="text-sm font-medium">Image unavailable</span>
              </div>
            )}
          </div>

          <div className="card mt-6 p-6">
            <h2 className="text-base font-bold text-slate-900">Complete Description</h2>
            <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-slate-700">
              {item.description}
            </p>
          </div>
        </div>

        {/* Details & Contact Owner Panel */}
        <div className="space-y-6 lg:col-span-5">
          <div className="card p-6 sm:p-7">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={item.status} />
              <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">
                <Tag className="h-3 w-3" />
                {item.category}
              </span>
            </div>

            <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              {item.item_name}
            </h1>

            <div className="mt-3">
              <RewardBadge amount={item.reward_amount} showNoReward />
            </div>

            {item.reward_amount > 0 && (
              <p className="mt-2.5 flex items-start gap-1.5 text-xs text-slate-500">
                <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                Reward is an optional offer arranged directly between the owner and finder.
              </p>
            )}

            <dl className="mt-6 space-y-4 border-t border-slate-100 pt-5 text-sm">
              <div className="flex items-start gap-3">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                    Lost Location
                  </dt>
                  <dd className="mt-0.5 font-semibold text-slate-800">{item.lost_location}</dd>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-accent-600" />
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                    Date Lost
                  </dt>
                  <dd className="mt-0.5 font-semibold text-slate-800">
                    {formatDate(item.date_lost)}
                  </dd>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                    Reported
                  </dt>
                  <dd className="mt-0.5 text-slate-700">
                    {formatDate(item.created_at)}{' '}
                    <span className="text-slate-400">({formatRelativeTime(item.created_at)})</span>
                  </dd>
                </div>
              </div>
            </dl>
          </div>

          {/* Owner Contact Card */}
          <div className="card border-brand-200/80 bg-gradient-to-br from-white to-brand-50/40 p-6 sm:p-7">
            <h2 className="text-base font-bold text-slate-900">Owner Contact Information</h2>
            <p className="mt-1 text-xs text-slate-600">
              Think you found this item? Reach out to the owner directly by email.
            </p>

            <div className="mt-4 space-y-3 rounded-xl border border-slate-200/80 bg-white p-4">
              <div className="flex items-center gap-2.5 text-sm">
                <User className="h-4 w-4 shrink-0 text-slate-400" />
                <span className="font-semibold text-slate-900">{item.owner_name}</span>
              </div>
              <div className="flex items-center justify-between gap-2 text-sm">
                <a
                  href={buildMailtoLink(item)}
                  className="flex min-w-0 items-center gap-2.5 font-medium text-brand-600 hover:text-brand-700 hover:underline"
                >
                  <Mail className="h-4 w-4 shrink-0" />
                  <span className="truncate">{item.owner_email}</span>
                </a>
                <button
                  type="button"
                  onClick={handleCopyEmail}
                  className="shrink-0 rounded-lg border border-slate-200 p-1.5 text-slate-500 transition-colors hover:bg-slate-50 hover:text-slate-800"
                  title="Copy email address"
                  aria-label="Copy owner email address"
                >
                  {copied ? (
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                </button>
              </div>
            </div>

            {item.status === 'Active' ? (
              <a
                href={buildMailtoLink(item)}
                className="btn-primary mt-5 w-full py-3 text-sm font-bold tracking-wide"
              >
                <Mail className="h-4 w-4" />
                CONTACT OWNER
              </a>
            ) : (
              <div className="mt-5 flex items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-700">
                <CheckCircle2 className="h-4 w-4" />
                This item has already been recovered!
              </div>
            )}
          </div>
        </div>
      </div>

      <ConfirmModal
        open={deleteModalOpen}
        title="Delete Lost Item Report?"
        description={`Are you sure you want to permanently delete "${item.item_name}"? This action cannot be undone.`}
        confirmLabel="Delete Report"
        loading={deleteLoading}
        onConfirm={handleDelete}
        onCancel={() => setDeleteModalOpen(false)}
      />
    </div>
  );
}
