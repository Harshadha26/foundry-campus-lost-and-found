import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Search,
  PlusCircle,
  SlidersHorizontal,
  MapPin,
  ArrowUpDown,
  X,
  RotateCcw,
} from 'lucide-react';
import { itemsApi } from '../services/api';
import { CATEGORIES, SORT_OPTIONS } from '../utils/constants';
import { useAuth } from '../context/AuthContext';
import ItemCard from '../components/ItemCard';
import ItemCardSkeleton from '../components/ItemCardSkeleton';
import EmptyState from '../components/EmptyState';

export default function DashboardPage() {
  const { isAuthenticated } = useAuth();
  const [items, setItems] = useState([]);
  const [locations, setLocations] = useState([]);
  const [stats, setStats] = useState({
    active_lost_items: 0,
    recovered_items: 0,
    items_with_reward: 0,
  });

  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [location, setLocation] = useState('All');
  const [sort, setSort] = useState('recent');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Debounce search input
  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput.trim());
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  // Load distinct campus locations for location filter
  useEffect(() => {
    itemsApi
      .locations()
      .then((data) => setLocations(data.locations || []))
      .catch(() => {});
  }, []);

  const fetchItems = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = { status: 'Active', sort };
      if (search) params.search = search;
      if (category !== 'All') params.category = category;
      if (location !== 'All') params.location = location;

      const data = await itemsApi.list(params);
      setItems(data.items || []);
      if (data.stats) setStats(data.stats);
    } catch {
      setError('Could not load lost-item reports. Please verify the backend API is running.');
    } finally {
      setLoading(false);
    }
  }, [search, category, location, sort]);

  useEffect(() => {
    fetchItems();
  }, [fetchItems]);

  const hasActiveFilters = search !== '' || category !== 'All' || location !== 'All' || sort !== 'recent';

  const resetFilters = () => {
    setSearchInput('');
    setSearch('');
    setCategory('All');
    setLocation('All');
    setSort('recent');
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      {/* Header Row */}
      <div className="flex flex-col justify-between gap-5 rounded-3xl border border-slate-200/80 bg-white p-6 shadow-card sm:flex-row sm:items-center sm:p-8">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700">
            Active Lost Items Dashboard
          </span>
          <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            Lost Something? Let&apos;s Help You Find It.
          </h1>
          <p className="mt-1.5 max-w-xl text-sm text-slate-600">
            Browse all active lost-item reports from students. Found an item? Contact the owner
            directly using the email shown on the card.
          </p>
        </div>
        <div className="flex shrink-0 flex-col gap-2 sm:items-end">
          <Link to={isAuthenticated ? '/report' : '/login'} className="btn-primary px-6 py-3 text-sm font-bold tracking-wide">
            <PlusCircle className="h-5 w-5" />
            REPORT LOST ITEM
          </Link>
          <p className="text-xs text-slate-500">
            {stats.active_lost_items} active &middot; {stats.recovered_items} recovered
          </p>
        </div>
      </div>

      {/* Search & Filters */}
      <div className="mt-6 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-soft sm:p-5">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          {/* Search Input */}
          <div className="relative md:col-span-5">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search item name, description, location, or owner..."
              className="input-field pl-10 pr-9"
              aria-label="Search lost items"
            />
            {searchInput && (
              <button
                type="button"
                onClick={() => {
                  setSearchInput('');
                  setSearch('');
                }}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                aria-label="Clear search"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          {/* Category Filter */}
          <div className="relative md:col-span-3">
            <SlidersHorizontal className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="input-field pl-10"
              aria-label="Filter by category"
            >
              <option value="All">All Categories</option>
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          {/* Location Filter */}
          <div className="relative md:col-span-2">
            <MapPin className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <select
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className="input-field pl-10"
              aria-label="Filter by location"
            >
              <option value="All">All Locations</option>
              {locations.map((loc) => (
                <option key={loc} value={loc}>
                  {loc}
                </option>
              ))}
            </select>
          </div>

          {/* Sort */}
          <div className="relative md:col-span-2">
            <ArrowUpDown className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className="input-field pl-10"
              aria-label="Sort lost items"
            >
              {SORT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Category Quick Pills */}
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setCategory('All')}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              category === 'All'
                ? 'bg-brand-600 text-white shadow-sm'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            All
          </button>
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                category === cat
                  ? 'bg-brand-600 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {cat}
            </button>
          ))}

          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="ml-auto inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Filters
            </button>
          )}
        </div>
      </div>

      {/* Results meta */}
      <div className="mt-6 flex items-center justify-between text-sm text-slate-600">
        <p>
          {loading ? (
            'Loading lost items...'
          ) : (
            <>
              Showing <strong className="font-semibold text-slate-900">{items.length}</strong>{' '}
              active lost {items.length === 1 ? 'item' : 'items'}
            </>
          )}
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="mt-4 rounded-2xl border border-rose-200 bg-rose-50 px-5 py-4 text-sm font-medium text-rose-700"
        >
          {error}
        </div>
      )}

      {/* Grid */}
      <div className="mt-5">
        {loading ? (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <ItemCardSkeleton key={n} />
            ))}
          </div>
        ) : items.length > 0 ? (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((item) => (
              <ItemCard key={item.id} item={item} />
            ))}
          </div>
        ) : (
          <EmptyState
            title={hasActiveFilters ? 'No matching lost items found' : 'No active lost items yet'}
            description={
              hasActiveFilters
                ? 'Try clearing your search term or selecting a different category or location.'
                : 'There are currently no active lost-item reports on Foundry. Be the first to report a lost item if you need help finding it.'
            }
            action={
              hasActiveFilters ? (
                <button type="button" onClick={resetFilters} className="btn-secondary">
                  <RotateCcw className="h-4 w-4" />
                  Clear All Filters
                </button>
              ) : (
                <Link to={isAuthenticated ? '/report' : '/login'} className="btn-primary">
                  <PlusCircle className="h-4 w-4" />
                  Report Lost Item
                </Link>
              )
            }
          />
        )}
      </div>
    </div>
  );
}
