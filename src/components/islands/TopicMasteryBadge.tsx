import { useEffect, useState } from 'preact/hooks';
import { loadProgress } from '../../lib/progressStore';

interface Props {
  topicKey: string;
  totalCards: number;
}

export default function TopicMasteryBadge({ topicKey, totalCards }: Props) {
  const [summary, setSummary] = useState<{ mastered: number; bestPct: number | null } | null>(null);

  useEffect(() => {
    const state = loadProgress();
    const prefix = `${topicKey}:`;
    const mastered = Object.entries(state.cards).filter(
      ([k, v]) => k.startsWith(prefix) && v === 'mastered'
    ).length;

    const attempts = state.cbtAttempts.filter((a) => a.topicKey === topicKey && a.total > 0);
    const bestPct =
      attempts.length > 0
        ? Math.max(...attempts.map((a) => Math.round((a.score / a.total) * 100)))
        : null;

    if (mastered > 0 || bestPct !== null) {
      setSummary({ mastered, bestPct });
    }
  }, [topicKey]);

  if (!summary) return null;

  return (
    <div class="flex flex-wrap gap-3 text-xs font-bold text-brand-emerald mb-3">
      {summary.mastered > 0 && (
        <span>
          {summary.mastered}/{totalCards} cards mastered
        </span>
      )}
      {summary.bestPct !== null && <span>Best CBT: {summary.bestPct}%</span>}
    </div>
  );
}
