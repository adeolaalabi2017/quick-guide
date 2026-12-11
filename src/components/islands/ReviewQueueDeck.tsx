import { useState, useEffect } from 'preact/hooks';
import { loadProgress } from '../../lib/progressStore';
import FlashcardDeck, { type FlashcardItem } from './FlashcardDeck';

interface TaggedCard extends FlashcardItem {
  topicKey: string;
}

interface Props {
  allCards: TaggedCard[];
}

export default function ReviewQueueDeck({ allCards }: Props) {
  const [dueCards, setDueCards] = useState<TaggedCard[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const state = loadProgress();
    const filtered = allCards.filter(
      (c) => state.cards[`${c.topicKey}:${c.id}`] === 'learning'
    );
    setDueCards(filtered);
    setLoaded(true);
  }, [allCards]);

  if (!loaded) return <div class="text-center py-12 text-slate-500">Loading review queue...</div>;

  if (dueCards.length === 0) {
    return (
      <div class="max-w-lg mx-auto bg-white p-8 rounded-2xl border border-slate-200 text-center shadow-sm">
        <div class="text-4xl mb-3">🌟</div>
        <h2 class="text-xl font-bold text-slate-900 mb-2">Review Queue is Empty!</h2>
        <p class="text-sm text-slate-600 mb-6">
          Any flashcard you mark as "Still Learning" will appear here for focused revision.
        </p>
        <a
          href="/"
          class="inline-block px-5 py-2.5 rounded-xl bg-[#009933] text-white font-semibold hover:bg-[#007A29]"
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
