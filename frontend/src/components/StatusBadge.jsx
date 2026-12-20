export default function StatusBadge({ status }) {
  const isRecovered = status === 'Recovered';
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${
        isRecovered
          ? 'bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200'
          : 'bg-brand-50 text-brand-700 ring-1 ring-inset ring-brand-200'
      }`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          isRecovered ? 'bg-emerald-500' : 'bg-brand-500'
        }`}
      />
      {isRecovered ? 'Recovered' : 'Active'}
    </span>
  );
}
