import { useState, useEffect } from 'preact/hooks';
import { loadProgress } from '../../lib/progressStore';
import FlashcardDeck, { type FlashcardItem } from './FlashcardDeck';
import Mascot3D from './Mascot3D';

interface TaggedCard extends FlashcardItem {
  topicKey: string;
}

export default function ReviewQueueDeck() {
  const [dueCards, setDueCards] = useState<TaggedCard[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const state = loadProgress();
    const learningKeys = new Set(
      Object.entries(state.cards)
        .filter(([, status]) => status === 'learning')
        .map(([key]) => key)
    );

    if (learningKeys.size === 0) {
      setDueCards([]);
      setLoaded(true);
      return;
    }

    fetch('/api/cards-index.json')
      .then((res) => (res.ok ? res.json() : []))
      .then((allCards: TaggedCard[]) => {
        if (cancelled) return;
        const filtered = allCards.filter((c) => learningKeys.has(`${c.topicKey}:${c.id}`));
        setDueCards(filtered);
        setLoaded(true);
      })
      .catch(() => {
        if (!cancelled) {
          setDueCards([]);
          setLoaded(true);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  if (!loaded) {
    return <div class="text-center py-12 text-slate-600">Loading review queue...</div>;
  }

  if (dueCards.length === 0) {
    return (
      <div class="max-w-lg mx-auto bg-white p-8 rounded-2xl border border-slate-200 text-center shadow-sm">
        <div class="flex justify-center mb-2">
          <Mascot3D
            mood="celebrate"
            size="md"
            interactive
            showBubble
            message="All caught up! Your weak-area queue is clear."
          />
        </div>
        <h2 class="text-xl font-bold text-slate-900 mb-2">Review Queue is Empty!</h2>
        <p class="text-sm text-slate-600 mb-6">
          Any flashcard you mark as "Still Learning" will appear here for focused revision.
        </p>
        <a
          href="/"
          class="inline-flex items-center justify-center min-h-[44px] px-5 py-2.5 rounded-xl bg-brand-emerald text-white font-bold hover:bg-brand-emeraldDark transition"
        >
          Explore Subjects
        </a>
      </div>
    );
  }

  return (
    <FlashcardDeck
      topicKey="review-queue"
      topicTitle="Weak-Area Review Queue"
      cards={dueCards}
    />
  );
}
