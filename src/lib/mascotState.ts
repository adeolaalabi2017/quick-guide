export type MascotMood = 'idle' | 'thinking' | 'happy' | 'encourage' | 'celebrate';

export interface MascotEventDetail {
  mood: MascotMood;
  message?: string;
  durationMs?: number;
}

const EVENT_NAME = 'kobi:mood';

export const NCEE_STUDY_TIPS: string[] = [
  'Read every question twice before picking an option — watch out for words like NOT or EXCEPT!',
  'Stuck on a Quantitative puzzle? Check if the numbers add, multiply, or follow a pattern.',
  'Flip flashcards honestly: marking "Still Learning" puts them in your Review Queue!',
  'In Verbal Aptitude, say the word pair in a short sentence to spot the relationship.',
  'Pace yourself in Exam Mode — about 1 minute per question keeps you calm and steady.',
  'Short 15-minute daily sessions beat one long cramming night before the NCEE!',
  'Check units in Mathematics: convert kobo to naira or centimetres to metres first.',
];

export function emitMascotMood(detail: MascotEventDetail): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent<MascotEventDetail>(EVENT_NAME, { detail }));
}

export function onMascotMood(handler: (detail: MascotEventDetail) => void): () => void {
  if (typeof window === 'undefined') return () => {};
  const listener = (e: Event) => {
    const custom = e as CustomEvent<MascotEventDetail>;
    if (custom.detail) handler(custom.detail);
  };
  window.addEventListener(EVENT_NAME, listener);
  return () => window.removeEventListener(EVENT_NAME, listener);
}
