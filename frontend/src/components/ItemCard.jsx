import { Link } from 'react-router-dom';
import { MapPin, Calendar, Mail, User, ArrowUpRight, ImageOff } from 'lucide-react';
import { useState } from 'react';
import StatusBadge from './StatusBadge';
import RewardBadge from './RewardBadge';
import { resolveImageUrl } from '../services/api';
import { formatDate, buildMailtoLink } from '../utils/format';

export default function ItemCard({ item }) {
  const [imgError, setImgError] = useState(false);
  const imageSrc = resolveImageUrl(item.image_url);

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-card transition-all duration-200 hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-cardHover">
      <Link to={`/items/${item.id}`} className="relative block aspect-[4/3] overflow-hidden bg-slate-100">
        {imageSrc && !imgError ? (
          <img
            src={imageSrc}
            alt={item.item_name}
            loading="lazy"
            onError={() => setImgError(true)}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-slate-400">
            <ImageOff className="h-8 w-8" />
            <span className="text-xs font-medium">No image available</span>
          </div>
        )}

        <div className="absolute left-3 top-3 flex flex-wrap items-center gap-1.5">
          <StatusBadge status={item.status} />
        </div>
        <div className="absolute bottom-3 left-3 right-3 flex items-end justify-between gap-2">
          <span className="rounded-lg bg-slate-900/75 px-2.5 py-1 text-xs font-medium text-white backdrop-blur-sm">
            {item.category}
          </span>
          <RewardBadge amount={item.reward_amount} />
        </div>
      </Link>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-start justify-between gap-2">
          <Link
            to={`/items/${item.id}`}
            className="line-clamp-1 text-base font-bold text-slate-900 transition-colors group-hover:text-brand-600"
          >
            {item.item_name}
          </Link>
          <Link
            to={`/items/${item.id}`}
            className="shrink-0 rounded-lg p-1 text-slate-400 transition-colors hover:bg-brand-50 hover:text-brand-600"
            aria-label={`View details for ${item.item_name}`}
          >
            <ArrowUpRight className="h-4 w-4" />
          </Link>
        </div>

        <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-slate-600">
          {item.description}
        </p>

        <div className="mt-4 space-y-1.5 text-xs text-slate-600">
          <div className="flex items-center gap-2">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-brand-500" />
            <span className="truncate font-medium">{item.lost_location}</span>
          </div>
          <div className="flex items-center gap-2">
            <Calendar className="h-3.5 w-3.5 shrink-0 text-accent-500" />
            <span>Lost on {formatDate(item.date_lost)}</span>
          </div>
        </div>

        <div className="mt-4 flex-1" />

        <div className="mt-4 border-t border-slate-100 pt-3.5">
          <div className="flex items-center gap-2 text-xs text-slate-700">
            <User className="h-3.5 w-3.5 shrink-0 text-slate-400" />
            <span className="truncate font-semibold">{item.owner_name}</span>
          </div>
          <a
            href={buildMailtoLink(item)}
            className="mt-1.5 flex items-center gap-2 truncate text-xs font-medium text-brand-600 transition-colors hover:text-brand-700 hover:underline"
            title={`Email ${item.owner_email}`}
          >
            <Mail className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">{item.owner_email}</span>
          </a>
        </div>
      </div>
    </article>
  );
}
