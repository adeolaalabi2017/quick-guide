import LZString from 'lz-string';
import type { GradeId } from './subjects';

export const STORAGE_KEY = 'ncee_prep_v1';

export type CardStatus = 'new' | 'learning' | 'mastered';

export interface CBTAttempt {
  topicKey: string;
  score: number;
  total: number;
  mode: 'practice' | 'exam';
  timestamp: number;
}

export interface ProgressState {
  activeGrade: GradeId;
  cards: Record<string, CardStatus>; // key: `${topicKey}:${cardId}`
  cbtAttempts: CBTAttempt[];
  streakDays: number;
  lastActiveDate: string; // YYYY-MM-DD
}

const DEFAULT_STATE: ProgressState = {
  activeGrade: 'year-6',
  cards: {},
  cbtAttempts: [],
  streakDays: 0,
  lastActiveDate: '',
};

export function loadProgress(): ProgressState {
  if (typeof window === 'undefined') return { ...DEFAULT_STATE };
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_STATE };
    return { ...DEFAULT_STATE, ...JSON.parse(raw) };
  } catch {
    return { ...DEFAULT_STATE };
  }
}

export function saveProgress(state: ProgressState): void {
  if (typeof window === 'undefined') return;
  const today = new Date().toISOString().slice(0, 10);
  if (state.lastActiveDate !== today) {
    const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
    state.streakDays = state.lastActiveDate === yesterday ? state.streakDays + 1 : 1;
    state.lastActiveDate = today;
  }
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

export function setCardStatus(topicKey: string, cardId: string, status: CardStatus): ProgressState {
  const state = loadProgress();
  state.cards[`${topicKey}:${cardId}`] = status;
  saveProgress(state);
  return state;
}

export function recordCBTAttempt(attempt: Omit<CBTAttempt, 'timestamp'>): ProgressState {
  const state = loadProgress();
  state.cbtAttempts.push({ ...attempt, timestamp: Date.now() });
  saveProgress(state);
  return state;
}

export function getEarnedBadges(state: ProgressState): Badge[] {
  const masteredCount = Object.values(state.cards).filter((s) => s === 'mastered').length;
  const learningCount = Object.values(state.cards).filter((s) => s === 'learning').length;
  const highScores = state.cbtAttempts.filter((a) => a.total > 0 && a.score / a.total >= 0.8).length;

  const earned: string[] = [];
  if (masteredCount >= 1 || state.cbtAttempts.length >= 1) earned.push('first-steps');
  if (state.cbtAttempts.length >= 1) earned.push('quiz-starter');
  if (state.streakDays >= 3) earned.push('streak-spark');
  if (masteredCount >= 10) earned.push('card-collector');
  if (learningCount > 0 && masteredCount >= 5) earned.push('comeback-kid');
  if (highScores >= 3) earned.push('subject-champion');
  if (state.streakDays >= 7) earned.push('streak-flame');
  if (state.cbtAttempts.some((a) => a.topicKey.startsWith('mock-'))) earned.push('mock-marshal');
  if (state.cbtAttempts.some((a) => a.total > 0 && a.score === a.total)) earned.push('perfectionist');
  if (masteredCount >= 15 && highScores >= 5) earned.push('ncee-ready');
  return BADGES.filter((b) => earned.includes(b.id));
}

export function getNewlyEarnedBadges(prev: ProgressState, next: ProgressState): Badge[] {
  const prevIds = new Set(getEarnedBadges(prev).map((b) => b.id));
  return getEarnedBadges(next).filter((b) => !prevIds.has(b.id));
}

export type BadgeTier = 'bronze' | 'silver' | 'gold';

export interface Badge {
  id: string;
  label: string;
  desc: string;
  icon: string;
  tier: BadgeTier;
}

export const BADGES: Badge[] = [
  { id: 'first-steps', label: 'First Steps', desc: 'Started your NCEE prep journey', icon: '🌱', tier: 'bronze' },
  { id: 'quiz-starter', label: 'Quiz Starter', desc: 'Completed your first CBT quiz', icon: '✏️', tier: 'bronze' },
  { id: 'streak-spark', label: 'On Fire', desc: '3-day study streak', icon: '🔥', tier: 'bronze' },
  { id: 'card-collector', label: 'Card Collector', desc: 'Mastered 10 flashcards', icon: '📚', tier: 'silver' },
  { id: 'comeback-kid', label: 'Comeback Kid', desc: 'Mastered 5+ cards after reviewing', icon: '🔁', tier: 'silver' },
  { id: 'subject-champion', label: 'Subject Champion', desc: 'Scored 80%+ on 3 CBT quizzes', icon: '🎯', tier: 'silver' },
  { id: 'streak-flame', label: 'Unstoppable', desc: '7-day study streak', icon: '⚡', tier: 'gold' },
  { id: 'mock-marshal', label: 'Mock Marshal', desc: 'Completed a full NCEE mock exam', icon: '📝', tier: 'gold' },
  { id: 'perfectionist', label: 'Perfectionist', desc: 'Scored 100% on a CBT quiz', icon: '💯', tier: 'gold' },
  { id: 'ncee-ready', label: 'NCEE Ready', desc: 'Mastered 15+ cards & 5+ high CBT scores', icon: '🎓', tier: 'gold' },
];

export const LEVELS = [
  { name: 'Beginner', icon: '🌱', minXP: 0 },
  { name: 'Explorer', icon: '🔎', minXP: 80 },
  { name: 'Achiever', icon: '🏅', minXP: 200 },
  { name: 'Champion', icon: '🏆', minXP: 400 },
  { name: 'NCEE Star', icon: '⭐', minXP: 700 },
];

export function getTotalXP(state: ProgressState): number {
  const masteredCount = Object.values(state.cards).filter((s) => s === 'mastered').length;
  const learningCount = Object.values(state.cards).filter((s) => s === 'learning').length;
  const quizXP = state.cbtAttempts.reduce((sum, a) => sum + a.score * 5, 0);
  return masteredCount * 10 + learningCount * 2 + quizXP + state.streakDays * 5;
}

export function getLevel(xp: number) {
  let index = 0;
  for (let i = 0; i < LEVELS.length; i++) {
    if (xp >= LEVELS[i].minXP) index = i;
  }
  const current = LEVELS[index];
  const next = LEVELS[index + 1];
  const progressPct = next
    ? Math.min(100, Math.round(((xp - current.minXP) / (next.minXP - current.minXP)) * 100))
    : 100;
  return { levelIndex: index, name: current.name, icon: current.icon, xp, next, progressPct };
}

export function encodeReportLink(pupilName: string, state: ProgressState): string {
  const payload = {
    n: pupilName || 'Pupil',
    g: state.activeGrade,
    s: state.streakDays,
    m: Object.values(state.cards).filter((v) => v === 'mastered').length,
    l: Object.values(state.cards).filter((v) => v === 'learning').length,
    a: state.cbtAttempts.slice(-10).map((x) => ({
      t: x.topicKey,
      sc: x.score,
      to: x.total,
    })),
  };
  const compressed = LZString.compressToEncodedURIComponent(JSON.stringify(payload));
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  return `${origin}/progress?report=${compressed}`;
}

export function decodeReport(encoded: string) {
  try {
    const json = LZString.decompressFromEncodedURIComponent(encoded);
    if (!json) return null;
    return JSON.parse(json) as {
      n: string;
      g: string;
      s: number;
      m: number;
      l: number;
      a: { t: string; sc: number; to: number }[];
    };
  } catch {
    return null;
  }
}
