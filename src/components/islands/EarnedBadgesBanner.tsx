import type { Badge } from '../../lib/progressStore';
import ConfettiBurst from './ConfettiBurst';

interface Props {
  badges: Badge[];
}

const TIER_BG: Record<string, string> = {
  bronze: 'bg-amber-50 text-amber-900',
  silver: 'bg-slate-100 text-slate-800',
  gold: 'bg-yellow-50 text-yellow-900',
};

export default function EarnedBadgesBanner({ badges }: Props) {
  if (badges.length === 0) return null;

  return (
    <div class="mt-6 rounded-xl bg-brand-mint p-5 text-left" role="status" aria-live="polite">
      <ConfettiBurst />
      <h3 class="text-sm font-extrabold text-brand-forest mb-3">
        {badges.length === 1 ? 'New badge unlocked' : `${badges.length} new badges unlocked`}
      </h3>
      <div class="grid sm:grid-cols-2 gap-3">
        {badges.map((b, idx) => (
          <div
            key={b.id}
            style={{ animationDelay: `${idx * 90}ms` }}
            class={`animate-badge-pop flex items-center gap-3 rounded-lg p-3 ${TIER_BG[b.tier] || 'bg-white text-slate-800'}`}
          >
            <span class="text-2xl shrink-0 transition-transform duration-200 hover:scale-110" aria-hidden="true">
              {b.icon}
            </span>
            <div class="min-w-0">
              <div class="text-sm font-bold leading-tight">{b.label}</div>
              <div class="text-xs opacity-85 leading-snug">{b.desc}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
