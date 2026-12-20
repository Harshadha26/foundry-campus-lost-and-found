import { Link } from 'react-router-dom';
import { Mail, ShieldCheck } from 'lucide-react';
import Logo from './Logo';

export default function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="mt-auto border-t border-slate-200 bg-white">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-4">
          <div className="md:col-span-2">
            <Logo size="md" showSubtitle />
            <p className="mt-3 max-w-md text-sm leading-relaxed text-slate-600">
              Foundry is built specifically for college campuses so students can report lost
              belongings in seconds and let finders reach them directly over email — no cluttered
              feeds, no guesswork.
            </p>
            <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700">
              <ShieldCheck className="h-3.5 w-3.5" />
              Direct student-to-student email recovery
            </div>
          </div>

          <div id="about">
            <h3 className="text-sm font-semibold text-slate-900">Platform</h3>
            <ul className="mt-3 space-y-2.5 text-sm text-slate-600">
              <li>
                <Link to="/items" className="transition-colors hover:text-brand-600">
                  Browse Lost Items
                </Link>
              </li>
              <li>
                <Link to="/report" className="transition-colors hover:text-brand-600">
                  Report a Lost Item
                </Link>
              </li>
              <li>
                <a href="/#how-it-works" className="transition-colors hover:text-brand-600">
                  How It Works
                </a>
              </li>
              <li>
                <Link to="/register" className="transition-colors hover:text-brand-600">
                  Create Student Account
                </Link>
              </li>
            </ul>
          </div>

          <div id="contact">
            <h3 className="text-sm font-semibold text-slate-900">Contact &amp; Help</h3>
            <ul className="mt-3 space-y-2.5 text-sm text-slate-600">
              <li>
                <a
                  href="mailto:support@foundrycampus.org?subject=Foundry%20Support%20Inquiry"
                  className="inline-flex items-center gap-1.5 transition-colors hover:text-brand-600"
                >
                  <Mail className="h-4 w-4 text-slate-400" />
                  support@foundrycampus.org
                </a>
              </li>
              <li className="text-xs leading-relaxed text-slate-500">
                Found an item? Simply open its listing on Foundry and click{' '}
                <strong className="font-semibold text-slate-700">Contact Owner</strong> to email
                them directly.
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-slate-100 pt-6 text-xs text-slate-500 sm:flex-row">
          <p>&copy; {year} Foundry — Campus Lost &amp; Found Platform. All rights reserved.</p>
          <p>Lost Something? Let&apos;s Help You Find It.</p>
        </div>
      </div>
    </footer>
  );
}
