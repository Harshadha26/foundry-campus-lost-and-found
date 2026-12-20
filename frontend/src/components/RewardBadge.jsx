import { Gift } from 'lucide-react';
import { formatCurrency } from '../utils/format';

export default function RewardBadge({ amount, showNoReward = false }) {
  const formatted = formatCurrency(amount);
  if (!formatted) {
    if (!showNoReward) return null;
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">
        No Reward
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-accent-50 px-2.5 py-1 text-xs font-semibold text-accent-700 ring-1 ring-inset ring-accent-200">
      <Gift className="h-3.5 w-3.5" />
      Reward: {formatted}
    </span>
  );
}
