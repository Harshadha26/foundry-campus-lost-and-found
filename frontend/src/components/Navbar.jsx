import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  PlusCircle,
  Search,
  User,
  LogOut,
  Menu,
  X,
  FolderOpen,
} from 'lucide-react';
import Logo from './Logo';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function Navbar() {
  const { user, isAuthenticated, logout } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    setMobileOpen(false);
    toast.info('You have been logged out.');
    navigate('/');
  };

  const navLinkClass = ({ isActive }) =>
    `inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
      isActive
        ? 'bg-brand-50 text-brand-700'
        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link to="/" className="shrink-0" onClick={() => setMobileOpen(false)}>
          <Logo size="md" showSubtitle />
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden items-center gap-1 md:flex" aria-label="Primary navigation">
          <NavLink to="/items" className={navLinkClass}>
            <Search className="h-4 w-4" />
            Lost Items
          </NavLink>
          <a
            href="/#how-it-works"
            className="rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900"
          >
            How It Works
          </a>
          {isAuthenticated && (
            <NavLink to="/my-reports" className={navLinkClass}>
              <FolderOpen className="h-4 w-4" />
              My Reports
            </NavLink>
          )}
        </nav>

        {/* Desktop Actions */}
        <div className="hidden items-center gap-2.5 md:flex">
          {isAuthenticated ? (
            <>
              <Link to="/report" className="btn-primary px-4 py-2">
                <PlusCircle className="h-4 w-4" />
                Report Lost Item
              </Link>
              <Link
                to="/my-reports"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-700 transition-colors hover:border-slate-300 hover:bg-white"
                title="View profile and reports"
              >
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-gradient-to-br from-brand-600 to-accent-600 text-xs font-bold text-white">
                  {user?.name?.charAt(0)?.toUpperCase() || <User className="h-3.5 w-3.5" />}
                </span>
                <span className="max-w-[120px] truncate">{user?.name}</span>
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center justify-center rounded-xl border border-slate-200 p-2 text-slate-500 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                title="Log out"
                aria-label="Log out"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn-secondary px-4 py-2">
                Log In
              </Link>
              <Link to="/register" className="btn-primary px-4 py-2">
                Create Account
              </Link>
            </>
          )}
        </div>

        {/* Mobile menu toggle */}
        <button
          type="button"
          onClick={() => setMobileOpen((o) => !o)}
          className="inline-flex items-center justify-center rounded-xl border border-slate-200 p-2 text-slate-700 md:hidden"
          aria-label="Toggle navigation menu"
          aria-expanded={mobileOpen}
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile Menu */}
      {mobileOpen && (
        <div className="border-t border-slate-200 bg-white px-4 pb-5 pt-3 shadow-lg md:hidden">
          <div className="flex flex-col gap-1">
            <NavLink
              to="/items"
              onClick={() => setMobileOpen(false)}
              className={navLinkClass}
            >
              <Search className="h-4 w-4" />
              Lost Items Dashboard
            </NavLink>
            <a
              href="/#how-it-works"
              onClick={() => setMobileOpen(false)}
              className="rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100"
            >
              How It Works
            </a>
            {isAuthenticated && (
              <NavLink
                to="/my-reports"
                onClick={() => setMobileOpen(false)}
                className={navLinkClass}
              >
                <FolderOpen className="h-4 w-4" />
                My Reports &amp; Profile
              </NavLink>
            )}
          </div>

          <div className="mt-4 flex flex-col gap-2.5 border-t border-slate-100 pt-4">
            {isAuthenticated ? (
              <>
                <div className="flex items-center gap-2.5 px-2 pb-1">
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-brand-600 to-accent-600 text-xs font-bold text-white">
                    {user?.name?.charAt(0)?.toUpperCase()}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900">{user?.name}</p>
                    <p className="truncate text-xs text-slate-500">{user?.email}</p>
                  </div>
                </div>
                <Link
                  to="/report"
                  onClick={() => setMobileOpen(false)}
                  className="btn-primary w-full"
                >
                  <PlusCircle className="h-4 w-4" />
                  Report Lost Item
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="btn-danger w-full"
                >
                  <LogOut className="h-4 w-4" />
                  Log Out
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  onClick={() => setMobileOpen(false)}
                  className="btn-secondary w-full"
                >
                  Log In
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileOpen(false)}
                  className="btn-primary w-full"
                >
                  Create Account
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
