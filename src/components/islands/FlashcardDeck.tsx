import { useState, useEffect, useMemo } from 'preact/hooks';
import {
  getNewlyEarnedBadges,
  loadProgress,
  setCardStatus,
  type Badge,
  type CardStatus,
} from '../../lib/progressStore';
import Mascot3D from './Mascot3D';
import EarnedBadgesBanner from './EarnedBadgesBanner';
import ConfettiBurst from './ConfettiBurst';
import type { MascotMood } from '../../lib/mascotState';

export interface FlashcardItem {
  id: string;
  front: string;
  back: string;
  hint?: string;
  tag: string;
  diagram?: {
    type: 'svg' | 'webp';
    src?: string;
    svgInline?: string;
    alt: string;
    caption?: string;
  };
}

interface Props {
  topicKey: string;
  topicTitle: string;
  cards: FlashcardItem[];
  nextTopicUrl?: string;
  nextTopicTitle?: string;
}

export default function FlashcardDeck({
  topicKey,
  topicTitle,
  cards,
  nextTopicUrl,
  nextTopicTitle,
}: Props) {
  const [statuses, setStatuses] = useState<Record<string, CardStatus>>({});
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [sessionNewBadges, setSessionNewBadges] = useState<Badge[]>([]);
  const [kobiMood, setKobiMood] = useState<MascotMood>('idle');
  const [kobiNote, setKobiNote] = useState('Flip the card to test your memory!');

  useEffect(() => {
    const state = loadProgress();
    setStatuses(state.cards);
  }, []);

  // Priority sort: learning -> new -> mastered
  const sortedCards = useMemo(() => {
    const weight = (id: string) => {
      const s = statuses[`${topicKey}:${id}`] || 'new';
      if (s === 'learning') return 0;
      if (s === 'new') return 1;
      return 2;
    };
    return [...cards].sort((a, b) => weight(a.id) - weight(b.id));
  }, [cards, statuses, topicKey]);

  const current = sortedCards[index];
  const masteredCount = sortedCards.filter(
    (c) => statuses[`${topicKey}:${c.id}`] === 'mastered'
  ).length;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (completed) return;
      if (e.code === 'Space') {
        e.preventDefault();
        setFlipped((f) => !f);
      } else if (e.code === 'ArrowRight') {
        nextCard();
      } else if (e.code === 'ArrowLeft') {
        prevCard();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [index, completed, sortedCards.length]);

  function nextCard() {
    setFlipped(false);
    if (index + 1 >= sortedCards.length) {
      setCompleted(true);
    } else {
      setIndex((i) => i + 1);
    }
  }

  function prevCard() {
    setFlipped(false);
    setIndex((i) => Math.max(0, i - 1));
  }

  function rateCard(status: 'learning' | 'mastered') {
    if (!current) return;
    const prevState = loadProgress();
    const updated = setCardStatus(topicKey, current.id, status);
    const unlocked = getNewlyEarnedBadges(prevState, updated);
    if (unlocked.length > 0) {
      setSessionNewBadges((prev) => {
        const seen = new Set(prev.map((b) => b.id));
        return [...prev, ...unlocked.filter((b) => !seen.has(b.id))];
      });
    }
    setStatuses({ ...updated.cards });
    if (status === 'mastered') {
      setKobiMood('happy');
      setKobiNote('Awesome! Card mastered!');
    } else {
      setKobiMood('encourage');
      setKobiNote('Added to your Review Queue — we will crack it!');
    }
    nextCard();
  }

  function restart() {
    setIndex(0);
    setFlipped(false);
    setCompleted(false);
    setSessionNewBadges([]);
    setKobiMood('idle');
    setKobiNote('Flip the card to test your memory!');
  }

  if (completed) {
    return (
      <div class="max-w-xl mx-auto bg-white rounded-2xl border border-slate-200 p-8 text-center shadow-sm">
        <ConfettiBurst />
        <div class="flex justify-center mb-2">
          <Mascot3D mood="celebrate" size="md" interactive />
        </div>
        <h2 class="text-2xl font-bold text-slate-900 mb-2">Deck Complete!</h2>
        <p class="text-slate-600 mb-6">
          You have mastered <span class="font-bold text-emerald-600">{masteredCount}</span> of{' '}
          <span class="font-bold">{sortedCards.length}</span> cards in {topicTitle}.
        </p>
        <div class="flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={restart}
            class="inline-flex items-center justify-center min-h-[44px] px-5 py-2.5 rounded-xl bg-brand-emerald text-white font-bold hover:bg-brand-emeraldDark transition cursor-pointer"
          >
            Review Again
          </button>
          <a
            href="./cbt"
            class="inline-flex items-center justify-center min-h-[44px] px-5 py-2.5 rounded-xl bg-brand-forest text-white font-bold hover:bg-brand-forestCard transition"
          >
            Take CBT Quiz →
          </a>
          {nextTopicUrl && (
            <a
              href={nextTopicUrl}
              class="inline-flex items-center justify-center min-h-[44px] px-5 py-2.5 rounded-xl border border-slate-300 text-slate-800 font-bold hover:bg-slate-50 transition"
            >
              Next: {nextTopicTitle || 'Next Topic'} →
            </a>
          )}
        </div>
        <EarnedBadgesBanner badges={sessionNewBadges} />
      </div>
    );
  }

  if (!current) return null;

  const currentStatus = statuses[`${topicKey}:${current.id}`] || 'new';
  const progressPct = Math.round(((index + 1) / sortedCards.length) * 100);

  return (
    <div class="max-w-2xl mx-auto">
      {/* Study Buddy + Progress Bar */}
      <div class="flex items-center justify-between gap-4 mb-3">
        <div class="flex-1">
          <div class="flex items-center justify-between text-sm text-slate-600 mb-2">
            <span>
              Card <strong class="text-slate-900">{index + 1}</strong> of {sortedCards.length}
            </span>
            <span>
              Mastered: <strong class="text-emerald-600">{masteredCount}/{sortedCards.length}</strong>
            </span>
          </div>
          <div class="w-full h-2 bg-slate-200 rounded-sm overflow-hidden">
            <div
              class="h-full bg-brand-emerald transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <p class="mt-2 text-xs font-semibold text-emerald-800">{kobiNote}</p>
        </div>
        <Mascot3D mood={flipped ? 'thinking' : kobiMood} size="sm" interactive />
      </div>

      {/* 3D Flip Card (keyboard-accessible button + CSS grid stacking to prevent clipping) */}
      <button
        type="button"
        aria-pressed={flipped}
        aria-label={flipped ? 'Show flashcard question' : 'Flip flashcard to reveal answer'}
        class="perspective-1000 block w-full text-left cursor-pointer mb-6 rounded-2xl"
        onClick={() => setFlipped((f) => !f)}
      >
        <div
          class={`grid w-full transition-transform duration-500 preserve-3d ${
            flipped ? 'rotate-y-180' : ''
          }`}
        >
          {/* Front */}
          <div class="col-start-1 row-start-1 min-h-[280px] backface-hidden bg-white rounded-xl p-6 sm:p-8 flex flex-col justify-between shadow-sm">
            <div class="flex items-center justify-between gap-2 text-xs font-semibold">
              <span class="text-slate-600">
                {current.tag}
              </span>
              <span
                class={
                  currentStatus === 'mastered'
                    ? 'text-brand-emerald font-bold'
                    : currentStatus === 'learning'
                    ? 'text-amber-800 font-bold'
                    : 'text-slate-600'
                }
              >
                {currentStatus === 'mastered'
                  ? 'Mastered'
                  : currentStatus === 'learning'
                  ? 'Review Focus'
                  : 'New'}
              </span>
            </div>

            <div class="my-auto py-4 text-center">
              <p class="text-xl sm:text-2xl font-bold text-slate-900 leading-snug">
                {current.front}
              </p>
              {current.diagram?.svgInline && (
                <div
                  class="mt-4 flex justify-center"
                  dangerouslySetInnerHTML={{ __html: current.diagram.svgInline }}
                />
              )}
              {current.diagram?.src && (
                <img
                  src={current.diagram.src}
                  alt={current.diagram.alt}
                  loading="lazy"
                  decoding="async"
                  class="mt-4 mx-auto max-h-36 object-contain"
                />
              )}
            </div>

            <div class="text-center text-xs font-medium text-slate-600">
              Click card or press <kbd class="px-1.5 py-0.5 bg-slate-100 text-slate-800 rounded">Space</kbd> to flip
            </div>
          </div>

          {/* Back */}
          <div class="col-start-1 row-start-1 min-h-[280px] backface-hidden rotate-y-180 bg-brand-mint rounded-xl p-6 sm:p-8 flex flex-col justify-between shadow-sm">
            <div class="flex items-center justify-between gap-2">
              <span class="text-xs font-bold text-brand-emerald">
                Answer
              </span>
              {current.hint && (
                <span class="text-xs font-medium text-brand-emerald">Hint: {current.hint}</span>
              )}
            </div>

            <div class="my-auto py-4 text-center">
              <p class="text-lg sm:text-xl font-semibold text-slate-900 leading-relaxed">
                {current.back}
              </p>
            </div>

            <div class="text-center text-xs font-semibold text-brand-emerald">Rate yourself below to continue</div>
          </div>
        </div>
      </button>

      {/* Controls */}
      <div class="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={prevCard}
          disabled={index === 0}
          class="min-h-[44px] px-4 py-2.5 rounded-xl border border-slate-300 text-slate-700 font-semibold disabled:opacity-40 hover:bg-slate-50 cursor-pointer"
        >
          ← Prev
        </button>

        <div class="flex items-center gap-3">
          <button
            type="button"
            onClick={() => rateCard('learning')}
            class="min-h-[44px] px-4 py-2.5 rounded-xl bg-amber-100 text-amber-900 font-bold hover:bg-amber-200 transition cursor-pointer"
          >
            Still Learning
          </button>
          <button
            type="button"
            onClick={() => rateCard('mastered')}
            class="min-h-[44px] px-5 py-2.5 rounded-xl bg-brand-emerald text-white font-bold hover:bg-brand-emeraldDark transition cursor-pointer"
          >
            Got It! ✓
          </button>
        </div>

        <button
          type="button"
          onClick={nextCard}
          class="min-h-[44px] px-4 py-2.5 rounded-xl border border-slate-300 text-slate-700 font-semibold hover:bg-slate-50 cursor-pointer"
        >
          Next →
        </button>
      </div>
    </div>
  );
}
