import { useState, useEffect, useMemo } from 'preact/hooks';
import { loadProgress, setCardStatus, type CardStatus } from '../../lib/progressStore';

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
}

export default function FlashcardDeck({ topicKey, topicTitle, cards }: Props) {
  const [statuses, setStatuses] = useState<Record<string, CardStatus>>({});
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [completed, setCompleted] = useState(false);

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
    const updated = setCardStatus(topicKey, current.id, status);
    setStatuses({ ...updated.cards });
    nextCard();
  }

  function restart() {
    setIndex(0);
    setFlipped(false);
    setCompleted(false);
  }

  if (completed) {
    return (
      <div class="max-w-xl mx-auto bg-white rounded-2xl border border-slate-200 p-8 text-center shadow-sm">
        <div class="text-4xl mb-3">🎉</div>
        <h2 class="text-2xl font-bold text-slate-900 mb-2">Deck Complete!</h2>
        <p class="text-slate-600 mb-6">
          You have mastered <span class="font-bold text-emerald-600">{masteredCount}</span> of{' '}
          <span class="font-bold">{sortedCards.length}</span> cards in {topicTitle}.
        </p>
        <div class="flex flex-wrap justify-center gap-3">
          <button
            onClick={restart}
            class="px-5 py-2.5 rounded-xl bg-[#009933] text-white font-semibold hover:bg-[#007A29] transition cursor-pointer"
          >
            Review Again
          </button>
          <a
            href="./cbt"
            class="px-5 py-2.5 rounded-xl bg-emerald-600 text-white font-semibold hover:bg-emerald-700 transition"
          >
            Take CBT Quiz →
          </a>
        </div>
      </div>
    );
  }

  if (!current) return null;

  const currentStatus = statuses[`${topicKey}:${current.id}`] || 'new';
  const progressPct = Math.round(((index + 1) / sortedCards.length) * 100);

  return (
    <div class="max-w-2xl mx-auto">
      {/* Progress & Mastery Bar */}
      <div class="flex items-center justify-between text-sm text-slate-600 mb-2">
        <span>
          Card <strong class="text-slate-900">{index + 1}</strong> of {sortedCards.length}
        </span>
        <span>
          Mastered: <strong class="text-emerald-600">{masteredCount}/{sortedCards.length}</strong>
        </span>
      </div>
      <div class="w-full h-2.5 bg-slate-200 rounded-full overflow-hidden mb-6">
        <div
          class="h-full bg-[#009933] transition-all duration-300"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      {/* 3D Flip Card */}
      <div
        class="perspective-1000 w-full min-h-[280px] cursor-pointer mb-6"
        onClick={() => setFlipped((f) => !f)}
      >
        <div
          class={`relative w-full min-h-[280px] transition-transform duration-500 preserve-3d ${
            flipped ? 'rotate-y-180' : ''
          }`}
        >
          {/* Front */}
          <div class="absolute inset-0 backface-hidden bg-white rounded-2xl border-2 border-slate-200 p-6 sm:p-8 flex flex-col justify-between shadow-sm">
            <div class="flex items-center justify-between gap-2">
              <span class="text-xs font-semibold uppercase tracking-wide px-2.5 py-1 rounded-full bg-slate-100 text-slate-700">
                {current.tag}
              </span>
              <span
                class={`text-xs font-semibold px-2.5 py-1 rounded-full ${
                  currentStatus === 'mastered'
                    ? 'bg-emerald-100 text-emerald-700'
                    : currentStatus === 'learning'
                    ? 'bg-amber-100 text-amber-700'
                    : 'bg-emerald-100 text-[#007A29]'
                }`}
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
                  class="mt-4 mx-auto max-h-36 object-contain"
                />
              )}
            </div>

            <div class="text-center text-xs text-slate-400">
              Click card or press <kbd class="px-1.5 py-0.5 bg-slate-100 rounded">Space</kbd> to flip
            </div>
          </div>

          {/* Back */}
          <div class="absolute inset-0 backface-hidden rotate-y-180 bg-emerald-50 rounded-2xl border-2 border-emerald-200 p-6 sm:p-8 flex flex-col justify-between shadow-sm">
            <div class="flex items-center justify-between">
              <span class="text-xs font-semibold uppercase tracking-wide text-[#007A29]">
                Answer
              </span>
              {current.hint && (
                <span class="text-xs text-[#009933] italic">Hint: {current.hint}</span>
              )}
            </div>

            <div class="my-auto py-4 text-center">
              <p class="text-lg sm:text-xl font-semibold text-slate-900 leading-relaxed">
                {current.back}
              </p>
            </div>

            <div class="text-center text-xs text-[#009933]">Rate yourself below to continue</div>
          </div>
        </div>
      </div>

      {/* Controls */}
      <div class="flex flex-wrap items-center justify-between gap-3">
        <button
          onClick={prevCard}
          disabled={index === 0}
          class="px-4 py-2.5 rounded-xl border border-slate-300 text-slate-700 font-medium disabled:opacity-40 hover:bg-slate-50 cursor-pointer"
        >
          ← Prev
        </button>

        <div class="flex items-center gap-3">
          <button
            onClick={() => rateCard('learning')}
            class="px-4 py-2.5 rounded-xl bg-amber-100 text-amber-800 font-semibold hover:bg-amber-200 transition cursor-pointer"
          >
            Still Learning
          </button>
          <button
            onClick={() => rateCard('mastered')}
            class="px-5 py-2.5 rounded-xl bg-emerald-600 text-white font-semibold hover:bg-emerald-700 transition cursor-pointer"
          >
            Got It! ✓
          </button>
        </div>

        <button
          onClick={nextCard}
          class="px-4 py-2.5 rounded-xl border border-slate-300 text-slate-700 font-medium hover:bg-slate-50 cursor-pointer"
        >
          Next →
        </button>
      </div>
    </div>
  );
}
