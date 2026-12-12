import { useState, useEffect } from 'preact/hooks';
import { GRADES, SUBJECTS, type GradeId } from '../../lib/subjects';
import {
  loadProgress,
  saveProgress,
  getEarnedBadges,
  encodeReportLink,
  BADGES,
  getLevel,
  getTotalXP,
  type ProgressState,
} from '../../lib/progressStore';

interface TopicSummary {
  grade: GradeId;
  subject: string;
  slug: string;
  title: string;
  cardCount: number;
  questionCount: number;
}

interface Props {
  topics: TopicSummary[];
}

const TIER_CLASSES: Record<string, string> = {
  bronze: 'bg-amber-50 border-amber-200 text-amber-800',
  silver: 'bg-slate-100 border-slate-300 text-slate-700',
  gold: 'bg-yellow-50 border-yellow-300 text-yellow-800',
};

export default function HomeDashboard({ topics }: Props) {
  const [state, setState] = useState<ProgressState | null>(null);
  const [pupilName, setPupilName] = useState('');
  const [copied, setCopied] = useState(false);
  const [showAllBadges, setShowAllBadges] = useState(false);

  useEffect(() => {
    setState(loadProgress());
  }, []);

  const activeGrade: GradeId = state?.activeGrade || 'year-6';

  function switchGrade(g: GradeId) {
    const current = state || loadProgress();
    const updated = { ...current, activeGrade: g };
    saveProgress(updated);
    setState(updated);
  }

  function shareWhatsApp() {
    if (!state) return;
    const url = encodeReportLink(pupilName || 'Quick Guide Pupil', state);
    const text = `Hi! Here is ${pupilName || 'my'} Quick Guide progress report: ${url}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank');
  }

  function copyLink() {
    if (!state) return;
    const url = encodeReportLink(pupilName || 'NCEE Pupil', state);
    navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  const earnedIds = new Set(state ? getEarnedBadges(state).map((b) => b.id) : []);
  const level = state ? getLevel(getTotalXP(state)) : null;
  const masteredTotal = state
    ? Object.values(state.cards).filter((v) => v === 'mastered').length
    : 0;
  const learningTotal = state
    ? Object.values(state.cards).filter((v) => v === 'learning').length
    : 0;

  // Find last studied topic from latest CBT attempt or card progress
  const lastTopic = (() => {
    if (!state) return null;
    if (state.cbtAttempts.length > 0) {
      const latest = state.cbtAttempts[state.cbtAttempts.length - 1];
      const found = topics.find((t) => `${t.grade}/${t.subject}/${t.slug}` === latest.topicKey);
      if (found) return found;
    }
    const cardKeys = Object.keys(state.cards);
    if (cardKeys.length > 0) {
      const lastKey = cardKeys[cardKeys.length - 1];
      const topicPath = lastKey.split(':')[0];
      const found = topics.find((t) => `${t.grade}/${t.subject}/${t.slug}` === topicPath);
      if (found) return found;
    }
    return null;
  })();

  return (
    <div class="w-full">
      {/* ===== 1. SUBJECTS + GRADE SWITCHER (primary action) ===== */}
      <section id="subjects" class="w-full">
        <div class="max-w-6xl mx-auto px-4 sm:px-6 py-12">
          <div class="flex flex-wrap items-end justify-between gap-4 mb-6">
            <div>
              <h2 class="text-2xl sm:text-3xl font-extrabold text-slate-900">Choose your class and subject</h2>
            </div>
            <div class="flex items-center gap-5 text-sm font-bold text-slate-700">
              <span>
                <span aria-hidden="true">🔥 </span>{state?.streakDays || 0}d Streak
              </span>
              <span class="text-brand-emerald">
                <span aria-hidden="true">✓ </span>{masteredTotal} Mastered
              </span>
            </div>
          </div>

          {lastTopic && (
            <div class="mb-6 p-4 sm:p-5 rounded-xl bg-brand-mint flex flex-wrap items-center justify-between gap-4">
              <div>
                <div class="text-xs font-bold text-brand-emerald mb-0.5">
                  Continue where you left off
                </div>
                <div class="text-base sm:text-lg font-extrabold text-slate-900">
                  {lastTopic.title}
                </div>
              </div>
              <div class="flex flex-wrap gap-2">
                <a
                  href={`/${lastTopic.grade}/${lastTopic.subject}/${lastTopic.slug}/cards`}
                  class="inline-flex items-center min-h-[44px] px-4 py-2 rounded-lg bg-white text-brand-emerald text-xs font-bold hover:bg-emerald-50 transition"
                >
                  Flashcards
                </a>
                <a
                  href={`/${lastTopic.grade}/${lastTopic.subject}/${lastTopic.slug}/cbt`}
                  class="inline-flex items-center min-h-[44px] px-4 py-2 rounded-lg bg-brand-emerald text-white text-xs font-bold hover:bg-brand-emeraldDark transition"
                >
                  Resume CBT →
                </a>
              </div>
            </div>
          )}

          <div class="flex flex-wrap gap-2 mb-8">
            {GRADES.map((g) => (
              <button
                type="button"
                key={g.id}
                onClick={() => switchGrade(g.id)}
                class={`min-h-[44px] px-5 py-2.5 rounded-lg font-bold text-sm transition cursor-pointer ${
                  activeGrade === g.id
                    ? 'bg-brand-emerald text-white'
                    : 'bg-white text-slate-700 hover:text-brand-emerald'
                }`}
              >
                {g.label}
              </button>
            ))}
          </div>

          <div class="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {SUBJECTS.map((subj) => {
              const subjTopics = topics.filter(
                (t) => t.grade === activeGrade && t.subject === subj.id
              );
              const questionCount = subjTopics.reduce((n, t) => n + t.questionCount, 0);
              return (
                <a
                  key={subj.id}
                  href={`/${activeGrade}/${subj.id}`}
                  class={`block p-6 rounded-xl ${subj.bgLight} hover:shadow-sm transition`}
                >
                  <div class="flex items-center justify-between mb-2">
                    <span class={`text-xs font-bold ${subj.color}`}>
                      {subj.paperLabel}
                    </span>
                    <span class="text-xs font-medium text-slate-600">
                      {subjTopics.length} topics
                    </span>
                  </div>
                  <h3 class="text-lg font-bold text-slate-900 mb-1">{subj.name}</h3>
                  <p class="text-xs text-slate-600">{subj.description}</p>
                  <div class="mt-4 text-xs font-bold text-brand-emerald">
                    {questionCount} practice questions →
                  </div>
                </a>
              );
            })}
          </div>
        </div>
      </section>

      {/* ===== 2. KEY FEATURES (mock exam + review queue) ===== */}
      <section class="w-full">
        <div class="max-w-6xl mx-auto px-4 sm:px-6 pb-12">
          <h2 class="text-2xl sm:text-3xl font-extrabold text-slate-900 mb-6">Test yourself at exam scale</h2>
          <div class="grid sm:grid-cols-2 gap-4">
            <a
              href="/mock-exam/ncee"
              class="group p-6 sm:p-8 rounded-xl bg-brand-forest text-white hover:bg-brand-forestCard transition flex items-center justify-between gap-4"
            >
              <div>
                <div class="text-xl font-extrabold mb-1">NCEE Mock Exam</div>
                <div class="text-sm text-emerald-100">
                  Paper I &amp; II, questions pooled from the whole bank, on the clock.
                </div>
              </div>
              <span class="text-3xl group-hover:scale-110 transition-transform" aria-hidden="true">📝</span>
            </a>

            <a
              href="/review-queue"
              class="group p-6 sm:p-8 rounded-xl bg-brand-emerald text-white hover:bg-brand-emeraldDark transition flex items-center justify-between gap-4"
            >
              <div>
                <div class="text-xl font-extrabold mb-1">Review Queue</div>
                <div class="text-sm text-emerald-50">
                  {learningTotal === 0
                    ? 'Cards you mark "Still Learning" wait here for focused revision.'
                    : `${learningTotal} ${learningTotal === 1 ? 'card is' : 'cards are'} waiting for focused revision.`}
                </div>
              </div>
              <span class="text-3xl group-hover:scale-110 transition-transform" aria-hidden="true">🔁</span>
            </a>
          </div>
        </div>
      </section>

      {/* ===== 3. GAMIFICATION (levels + badges) ===== */}
      <section class="w-full bg-brand-mint">
        <div class="max-w-6xl mx-auto px-4 sm:px-6 py-12">
          <h2 class="text-2xl sm:text-3xl font-extrabold text-slate-900 mb-6">Earn badges and level up</h2>

          <div class="grid md:grid-cols-3 gap-4 mb-8">
            {/* Level card */}
            <div class="p-6 rounded-xl bg-white flex flex-col justify-between">
              <div class="flex items-center gap-4">
                <div class="w-12 h-12 rounded-lg bg-brand-mint flex items-center justify-center text-2xl transition-transform duration-200 hover:scale-110 hover:-rotate-3" aria-hidden="true">
                  {level?.icon || '🌱'}
                </div>
                <div>
                  <div class="text-xs font-semibold text-slate-600">
                    Level {(level?.levelIndex ?? 0) + 1}
                  </div>
                  <div class="text-lg font-extrabold text-slate-900">{level?.name || 'Beginner'}</div>
                </div>
              </div>
              <div class="mt-5">
                <div class="flex justify-between text-xs font-semibold text-slate-600 mb-1.5">
                  <span>{level?.xp ?? 0} XP</span>
                  <span>{level?.next ? `Next: ${level.next.name} at ${level.next.minXP} XP` : 'Max level!'}</span>
                </div>
                <div class="w-full h-2 bg-slate-100 rounded-sm overflow-hidden">
                  <div
                    class="h-full bg-brand-emerald transition-all duration-500"
                    style={{ width: `${level?.progressPct ?? 0}%` }}
                  />
                </div>
                <p class="mt-3 text-xs text-slate-600 leading-relaxed">
                  XP comes from mastering cards, finishing quizzes, and keeping your streak alive.
                </p>
              </div>
            </div>

            {/* Streak card */}
            <div class="p-6 rounded-xl bg-white flex flex-col justify-between">
              <div class="flex items-center gap-4">
                <div class="w-12 h-12 rounded-lg bg-amber-50 flex items-center justify-center text-2xl transition-transform duration-200 hover:scale-110 hover:rotate-3" aria-hidden="true">
                  🔥
                </div>
                <div>
                  <div class="text-xs font-semibold text-slate-600">Study Streak</div>
                  <div class="text-lg font-extrabold text-slate-900">{state?.streakDays === 1 ? '1 day' : `${state?.streakDays || 0} days`}</div>
                </div>
              </div>
              <p class="mt-5 text-xs text-slate-600 leading-relaxed">
                Study any flashcard or quiz at least once a day to keep the flame going. Miss a day and it resets.
              </p>
            </div>

            {/* Score card */}
            <div class="p-6 rounded-xl bg-white flex flex-col justify-between">
              <div class="flex items-center gap-4">
                <div class="w-12 h-12 rounded-lg bg-slate-100 flex items-center justify-center text-2xl transition-transform duration-200 hover:scale-110 hover:-rotate-3" aria-hidden="true">
                  🧠
                </div>
                <div>
                  <div class="text-xs font-semibold text-slate-600">Card Mastery</div>
                  <div class="text-lg font-extrabold text-slate-900">
                    {masteredTotal} mastered
                  </div>
                </div>
              </div>
              <p class="mt-5 text-xs text-slate-600 leading-relaxed">
                {learningTotal === 0
                  ? 'Rate flashcards as you study — "Got It" earns 10 XP, "Still Learning" keeps them in your review queue.'
                  : `${learningTotal} ${learningTotal === 1 ? 'card is' : 'cards are'} still in learning — clear them to earn more XP.`}
              </p>
            </div>
          </div>

          {/* Badges wall (collapsible to keep home focused) */}
          <div class="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div class="flex items-center gap-3">
              <h3 class="font-bold text-slate-900">Badge wall</h3>
              <span class="text-xs font-semibold text-slate-600">
                {earnedIds.size} of {BADGES.length} earned
              </span>
            </div>
            <button
              type="button"
              onClick={() => setShowAllBadges((v) => !v)}
              aria-expanded={showAllBadges}
              class="min-h-[44px] px-3 py-1.5 rounded-lg bg-white text-xs font-bold text-brand-emerald hover:bg-emerald-50 transition cursor-pointer"
            >
              {showAllBadges ? 'Show less' : `View all ${BADGES.length} badges`}
            </button>
          </div>
          <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {(showAllBadges ? BADGES : BADGES.slice(0, 5)).map((b) => {
              const earned = earnedIds.has(b.id);
              return (
                <div
                  key={b.id}
                  title={b.desc}
                  class={`group p-4 rounded-xl text-center transition-all duration-200 ${
                    earned
                      ? `${TIER_CLASSES[b.tier]} hover:-translate-y-0.5 hover:shadow-sm`
                      : 'bg-white text-slate-600'
                  }`}
                >
                  <div
                    class={`text-3xl mb-1 transition-transform duration-200 ${
                      earned ? 'group-hover:scale-110 group-hover:rotate-3' : 'grayscale opacity-50'
                    }`}
                    aria-hidden="true"
                  >
                    {b.icon}
                  </div>
                  <div class="text-xs font-bold leading-tight mb-1">{b.label}</div>
                  <div class="text-[11px] leading-snug">
                    {earned ? b.desc : (
                      <>
                        <span aria-hidden="true">🔒 </span>
                        <span class="sr-only">Locked: </span>
                        {b.desc}
                      </>
                    )}
                  </div>
                  <div class="mt-2 text-[11px] font-bold capitalize">
                    {b.tier}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ===== 4. SHARE WITH PARENT / TEACHER ===== */}
      <section class="w-full">
        <div class="max-w-6xl mx-auto px-4 sm:px-6 py-12">
          <div class="p-6 sm:p-8 rounded-xl bg-white grid md:grid-cols-2 gap-6 items-center">
            <div>
              <h2 class="text-xl sm:text-2xl font-extrabold text-slate-900 mb-2">
                Share progress with one link
              </h2>
              <p class="text-sm text-slate-600 leading-relaxed">
                Generates a compact link carrying the streak, mastered cards and recent CBT scores — no account needed. Perfect for WhatsApp.
              </p>
            </div>
            <div class="flex flex-wrap gap-2">
              <label htmlFor="pupil-name" class="sr-only">
                Pupil's name (optional)
              </label>
              <input
                id="pupil-name"
                type="text"
                placeholder="Pupil's name (optional)"
                value={pupilName}
                onInput={(e) => setPupilName((e.target as HTMLInputElement).value)}
                class="flex-1 min-w-[160px] min-h-[44px] px-3.5 py-2 rounded-lg border border-slate-300 text-sm text-slate-900 placeholder:text-slate-500"
              />
              <button
                type="button"
                onClick={shareWhatsApp}
                class="min-h-[44px] px-4 py-2 rounded-lg bg-brand-emerald text-white text-sm font-bold hover:bg-brand-emeraldDark cursor-pointer transition"
              >
                WhatsApp
              </button>
              <button
                type="button"
                onClick={copyLink}
                class="min-h-[44px] px-4 py-2 rounded-lg bg-slate-100 text-slate-800 text-sm font-bold hover:bg-slate-200 cursor-pointer transition"
              >
                {copied ? 'Copied!' : 'Copy Link'}
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
