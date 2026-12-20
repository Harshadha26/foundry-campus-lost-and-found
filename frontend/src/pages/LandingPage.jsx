import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  PlusCircle,
  Search,
  Mail,
  UploadCloud,
  CheckCircle2,
  Gift,
  Sparkles,
} from 'lucide-react';
import { itemsApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import ItemCard from '../components/ItemCard';
import ItemCardSkeleton from '../components/ItemCardSkeleton';
import EmptyState from '../components/EmptyState';

export default function LandingPage() {
  const { isAuthenticated } = useAuth();
  const [recentItems, setRecentItems] = useState([]);
  const [stats, setStats] = useState({
    active_lost_items: 0,
    recovered_items: 0,
    items_with_reward: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    itemsApi
      .list({ status: 'Active', sort: 'recent', limit: 6 })
      .then((data) => {
        if (!active) return;
        setRecentItems(data.items || []);
        if (data.stats) setStats(data.stats);
        setError('');
      })
      .catch(() => {
        if (!active) return;
        setError('Unable to load recent lost items right now. Please make sure the server is running.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const steps = [
    {
      step: '01',
      icon: UploadCloud,
      title: 'Report Your Lost Item',
      description:
        'Create a student account, upload a clear photo, add where and when you lost it, and optionally offer a thank-you reward.',
      color: 'from-brand-500 to-brand-600',
    },
    {
      step: '02',
      icon: Search,
      title: 'Everyone Browses Active Reports',
      description:
        'Your lost-item card immediately appears on the public Foundry dashboard where anyone on campus can search and filter by category or location.',
      color: 'from-indigo-500 to-accent-600',
    },
    {
      step: '03',
      icon: Mail,
      title: 'Finder Contacts You Directly',
      description:
        'No duplicate found-item feeds or forms. A student who spots your item simply clicks Contact Owner to email you directly and arrange pickup.',
      color: 'from-accent-600 to-violet-600',
    },
  ];

  return (
    <div>
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-slate-200/80 bg-white">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-32 right-0 h-96 w-96 rounded-full bg-accent-100/70 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 left-0 h-80 w-80 rounded-full bg-brand-100/70 blur-3xl"
        />

        <div className="relative mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
          <div className="mx-auto max-w-3xl text-center">
            <div className="inline-flex items-center gap-2 rounded-full border border-brand-200 bg-brand-50/80 px-3.5 py-1.5 text-xs font-semibold text-brand-700">
              <Sparkles className="h-3.5 w-3.5 text-accent-600" />
              Built exclusively for college campuses
            </div>

            <h1 className="mt-6 text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl lg:text-6xl">
              Lost Something?{' '}
              <span className="bg-gradient-to-r from-brand-600 to-accent-600 bg-clip-text text-transparent">
                Let&apos;s Help You Find It.
              </span>
            </h1>

            <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
              Foundry is a focused campus lost-and-found platform. Students report lost belongings
              with photos, locations, and optional rewards — so finders can reach the owner
              instantly by email.
            </p>

            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              {isAuthenticated ? (
                <>
                  <Link to="/report" className="btn-primary w-full px-6 py-3 text-base sm:w-auto">
                    <PlusCircle className="h-5 w-5" />
                    Report Lost Item
                  </Link>
                  <Link to="/items" className="btn-secondary w-full px-6 py-3 text-base sm:w-auto">
                    Browse Lost Items
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </>
              ) : (
                <>
                  <Link to="/register" className="btn-primary w-full px-6 py-3 text-base sm:w-auto">
                    Create Account
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link to="/login" className="btn-secondary w-full px-6 py-3 text-base sm:w-auto">
                    Login
                  </Link>
                </>
              )}
            </div>

            {/* Live Stats */}
            <div className="mx-auto mt-12 grid max-w-2xl grid-cols-3 gap-4 rounded-2xl border border-slate-200/80 bg-white/80 p-5 shadow-soft backdrop-blur-sm">
              <div>
                <p className="text-2xl font-extrabold text-brand-600 sm:text-3xl">
                  {loading ? '—' : stats.active_lost_items}
                </p>
                <p className="mt-0.5 text-xs font-medium text-slate-600">Active Lost Reports</p>
              </div>
              <div className="border-x border-slate-200/80 px-2">
                <p className="text-2xl font-extrabold text-emerald-600 sm:text-3xl">
                  {loading ? '—' : stats.recovered_items}
                </p>
                <p className="mt-0.5 text-xs font-medium text-slate-600">Items Recovered</p>
              </div>
              <div>
                <p className="text-2xl font-extrabold text-accent-600 sm:text-3xl">
                  {loading ? '—' : stats.items_with_reward}
                </p>
                <p className="mt-0.5 text-xs font-medium text-slate-600">With Reward Offers</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How Foundry Works */}
      <section id="how-it-works" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-bold uppercase tracking-widest text-brand-600">Simple Process</p>
          <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900">
            How Foundry Works
          </h2>
          <p className="mt-2.5 text-sm leading-relaxed text-slate-600 sm:text-base">
            One clean board dedicated strictly to lost items. Finders never have to create an
            account or upload anything.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
          {steps.map(({ step, icon: Icon, title, description, color }) => (
            <div
              key={step}
              className="card relative overflow-hidden p-6 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-cardHover"
            >
              <span className="absolute right-5 top-4 text-4xl font-extrabold text-slate-100">
                {step}
              </span>
              <div
                className={`inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br ${color} text-white shadow-sm`}
              >
                <Icon className="h-6 w-6" />
              </div>
              <h3 className="mt-4 text-lg font-bold text-slate-900">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{description}</p>
            </div>
          ))}
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs font-medium text-slate-600">
          <span className="inline-flex items-center gap-1.5">
            <CheckCircle2 className="h-4 w-4 text-emerald-500" />
            Owner email shown directly on every report
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Gift className="h-4 w-4 text-accent-600" />
            Optional reward offers communicated directly
          </span>
          <span className="inline-flex items-center gap-1.5">
            <CheckCircle2 className="h-4 w-4 text-brand-600" />
            Open to all valid email domains (.edu, .com, .org)
          </span>
        </div>
      </section>

      {/* Recently Reported Lost Items */}
      <section className="border-t border-slate-200/80 bg-slate-50/70">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-accent-600">
                Live Campus Board
              </p>
              <h2 className="mt-1.5 text-3xl font-extrabold tracking-tight text-slate-900">
                Recently Reported Lost Items
              </h2>
              <p className="mt-1.5 text-sm text-slate-600">
                Spot something that belongs to a fellow student? Click any item to email the owner
                directly.
              </p>
            </div>
            <Link to="/items" className="btn-secondary shrink-0">
              View All Lost Items
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {error && (
            <div className="mt-8 rounded-2xl border border-amber-200 bg-amber-50 px-5 py-4 text-sm font-medium text-amber-800">
              {error}
            </div>
          )}

          <div className="mt-8">
            {loading ? (
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {[1, 2, 3].map((n) => (
                  <ItemCardSkeleton key={n} />
                ))}
              </div>
            ) : recentItems.length > 0 ? (
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {recentItems.map((item) => (
                  <ItemCard key={item.id} item={item} />
                ))}
              </div>
            ) : (
              <EmptyState
                title="No lost items reported yet"
                description="Everything on campus is safe right now! If you have misplaced something, create a report so fellow students can help you find it."
                action={
                  <Link to={isAuthenticated ? '/report' : '/register'} className="btn-primary">
                    <PlusCircle className="h-4 w-4" />
                    {isAuthenticated ? 'Report a Lost Item' : 'Create Account to Report'}
                  </Link>
                }
              />
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
