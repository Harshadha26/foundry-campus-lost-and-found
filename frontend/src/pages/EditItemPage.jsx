import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Loader2, ShieldAlert } from 'lucide-react';
import ItemForm from '../components/ItemForm';
import { itemsApi } from '../services/api';
import { useToast } from '../context/ToastContext';
import { getApiErrorMessage, getApiFieldErrors } from '../utils/format';

export default function EditItemPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();

  const [item, setItem] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState('');
  const [serverFieldErrors, setServerFieldErrors] = useState({});

  useEffect(() => {
    let active = true;
    setLoading(true);
    itemsApi
      .getById(id)
      .then((data) => {
        if (!active) return;
        if (!data.item?.is_owner) {
          setLoadError('You are only allowed to edit your own lost-item reports.');
          return;
        }
        setItem(data.item);
      })
      .catch((err) => {
        if (!active) return;
        setLoadError(getApiErrorMessage(err, 'Could not load this report.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  const handleSubmit = async (formData) => {
    setSubmitting(true);
    setServerError('');
    setServerFieldErrors({});
    try {
      const data = await itemsApi.update(id, formData);
      toast.success(data.message || 'Report updated successfully.');
      navigate(`/items/${id}`, { replace: true });
    } catch (err) {
      setServerError(getApiErrorMessage(err, 'Failed to update report. Please try again.'));
      setServerFieldErrors(getApiFieldErrors(err));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3">
        <Loader2 className="h-8 w-8 animate-spin text-brand-600" />
        <p className="text-sm font-medium text-slate-500">Loading report details...</p>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center">
        <div className="card p-8">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <h1 className="mt-4 text-xl font-bold text-slate-900">Cannot Edit Report</h1>
          <p className="mt-2 text-sm text-slate-600">{loadError}</p>
          <div className="mt-6 flex justify-center gap-3">
            <Link to="/my-reports" className="btn-secondary">
              My Reports
            </Link>
            <Link to="/items" className="btn-primary">
              Browse Lost Items
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-10">
      <Link
        to={`/items/${id}`}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 transition-colors hover:text-brand-600"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Item Details
      </Link>

      <div className="mt-4">
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
          Edit Lost Item Report
        </h1>
        <p className="mt-1.5 text-sm text-slate-600">
          Update the details, reward offer, or photograph for{' '}
          <strong className="font-semibold text-slate-800">{item?.item_name}</strong>.
        </p>
      </div>

      <div className="card mt-6 p-6 sm:p-8">
        <ItemForm
          mode="edit"
          initialValues={item}
          submitting={submitting}
          serverError={serverError}
          serverFieldErrors={serverFieldErrors}
          onSubmit={handleSubmit}
          onCancel={() => navigate(`/items/${id}`)}
        />
      </div>
    </div>
  );
}
