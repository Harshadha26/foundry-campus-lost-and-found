import { Compass } from 'lucide-react';

export default function Logo({ size = 'md', showSubtitle = false }) {
  const sizes = {
    sm: { box: 'h-8 w-8 rounded-lg', icon: 'h-4 w-4', text: 'text-lg' },
    md: { box: 'h-9 w-9 rounded-xl', icon: 'h-5 w-5', text: 'text-xl' },
    lg: { box: 'h-11 w-11 rounded-2xl', icon: 'h-6 w-6', text: 'text-2xl' },
  };
  const s = sizes[size] || sizes.md;

  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <span
        className={`flex ${s.box} items-center justify-center bg-gradient-to-br from-brand-600 to-accent-600 text-white shadow-sm`}
      >
        <Compass className={s.icon} strokeWidth={2.25} />
      </span>
      <span className="flex flex-col leading-none">
        <span className={`${s.text} font-extrabold tracking-tight text-slate-900`}>
          Foundry
        </span>
        {showSubtitle && (
          <span className="mt-0.5 text-[10px] font-semibold uppercase tracking-wider text-brand-600">
            Campus Lost &amp; Found
          </span>
        )}
      </span>
    </span>
  );
}
