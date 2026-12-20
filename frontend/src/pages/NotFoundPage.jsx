import { Link } from 'react-router-dom';
import { Compass, ArrowLeft } from 'lucide-react';

export default function NotFoundPage() {
  return (
    <div className="mx-auto flex min-h-[65vh] max-w-md flex-col items-center justify-center px-4 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-100 to-accent-100 text-brand-700">
        <Compass className="h-8 w-8" />
      </div>
      <h1 className="mt-5 text-4xl font-extrabold text-slate-900">404</h1>
      <p className="mt-2 text-base font-semibold text-slate-800">Page not found</p>
      <p className="mt-1.5 text-sm text-slate-600">
        Looks like this page is lost too. Head back to Foundry to browse active lost-item reports.
      </p>
      <div className="mt-6 flex items-center gap-3">
        <Link to="/" className="btn-secondary">
          <ArrowLeft className="h-4 w-4" />
          Landing Page
        </Link>
        <Link to="/items" className="btn-primary">
          Browse Lost Items
        </Link>
      </div>
    </div>
  );
}
