import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Info } from 'lucide-react';
import ItemForm from '../components/ItemForm';
import { itemsApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getApiErrorMessage, getApiFieldErrors } from '../utils/format';

export default function ReportItemPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState('');
  const [serverFieldErrors, setServerFieldErrors] = useState({});

  const handleSubmit = async (formData) => {
    setSubmitting(true);
    setServerError('');
    setServerFieldErrors({});
    try {
      const data = await itemsApi.create(formData);
      toast.success(data.message || 'Your lost item report is now live on Foundry!');
      navigate('/items', { replace: true });
    } catch (err) {
      setServerError(getApiErrorMessage(err, 'Failed to publish report. Please try again.'));
      setServerFieldErrors(getApiFieldErrors(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-10">
      <Link
        to="/items"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 transition-colors hover:text-brand-600"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Lost Items
      </Link>

      <div className="mt-4">
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
          Report a Lost Item
        </h1>
        <p className="mt-1.5 text-sm text-slate-600">
          Provide accurate details and a clear photograph so fellow students can recognize and
          return your item quickly.
        </p>
      </div>

      <div className="mt-5 flex items-start gap-2.5 rounded-2xl border border-brand-200 bg-brand-50/70 px-4 py-3 text-xs text-brand-800">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
        <p>
          Your name (<strong className="font-semibold">{user?.name}</strong>) and email address (
          <strong className="font-semibold">{user?.email}</strong>) will be shown on this listing so
          whoever finds your item can contact you directly.
        </p>
      </div>

      <div className="card mt-6 p-6 sm:p-8">
        <ItemForm
          mode="create"
          submitting={submitting}
          serverError={serverError}
          serverFieldErrors={serverFieldErrors}
          onSubmit={handleSubmit}
          onCancel={() => navigate('/items')}
        />
      </div>
    </div>
  );
}
