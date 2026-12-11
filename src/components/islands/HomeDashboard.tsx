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

  return (
    <div class="w-full">
      {/* ===== 1. SUBJECTS + GRADE SWITCHER (primary action) ===== */}
      <section id="subjects" class="w-full">
        <div class="max-w-6xl mx-auto px-4 sm:px-6 py-12">
          <div class="flex flex-wrap items-end justify-between gap-4 mb-6">
            <div>
              <p class="eyebrow-tag mb-1">Start here</p>
              <h2 class="text-2xl sm:text-3xl font-extrabold text-slate-900">Choose your class and subject</h2>
            </div>
            <div class="flex items-center gap-3 text-sm">
              <span class="px-3 py-1 rounded-full bg-amber-50 text-amber-800 font-semibold border border-amber-200">
                🔥 {state?.streakDays || 0}d Streak
              </span>
              <span class="px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 font-semibold border border-emerald-200">
                ✓ {masteredTotal} Mastered
              </span>
            </div>
          </div>

          <div class="flex flex-wrap gap-2 mb-8">
            {GRADES.map((g) => (
              <button
                key={g.id}
                onClick={() => switchGrade(g.id)}
                class={`px-5 py-2.5 rounded-full font-bold text-sm transition cursor-pointer ${
                  activeGrade === g.id
                    ? 'bg-[#009933] text-white shadow-sm'
                    : 'bg-white text-slate-700 border border-slate-200 hover:border-[#009933] hover:text-[#007A29]'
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
                  class={`block p-6 rounded-2xl border ${subj.borderLight} ${subj.bgLight} hover:shadow-md transition`}
                >
                  <div class="flex items-center justify-between mb-2">
                    <span class={`text-xs font-bold uppercase tracking-wide ${subj.color}`}>
                      {subj.paperLabel}
                    </span>
                    <span class="text-xs font-medium text-slate-600">
                      {subjTopics.length} topics
                    </span>
                  </div>
                  <h3 class="text-lg font-bold text-slate-900 mb-1">{subj.name}</h3>
                  <p class="text-xs text-slate-600">{subj.description}</p>
                  <div class="mt-4 text-xs font-semibold text-[#007A29]">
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
          <p class="eyebrow-tag mb-1">Level up faster</p>
          <h2 class="text-2xl sm:text-3xl font-extrabold text-slate-900 mb-6">Test yourself at exam scale</h2>
          <div class="grid sm:grid-cols-2 gap-4">
            <a
              href="/mock-exam/ncee"
              class="group p-6 sm:p-8 rounded-2xl bg-[#0D1F17] text-white shadow-sm hover:bg-[#132C21] transition flex items-center justify-between gap-4"
            >
              <div>
                <div class="text-xs font-bold uppercase tracking-wider text-emerald-400 mb-1">
                  Full Exam Simulation
                </div>
                <div class="text-xl font-extrabold mb-1">NCEE Mock Exam</div>
                <div class="text-sm text-slate-300">
                  Paper I &amp; II, questions pooled from the whole bank, on the clock.
                </div>
              </div>
              <span class="text-3xl group-hover:scale-110 transition-transform">📝</span>
            </a>

            <a
              href="/review-queue"
              class="group p-6 sm:p-8 rounded-2xl bg-[#009933] text-white shadow-sm hover:bg-[#007A29] transition flex items-center justify-between gap-4"
            >
              <div>
                <div class="text-xs font-bold uppercase tracking-wider text-emerald-100 mb-1">
                  Weak-Area Booster
                </div>
                <div class="text-xl font-extrabold mb-1">Review Queue</div>
                <div class="text-sm text-emerald-100/90">
                  {learningTotal === 0
                    ? 'Cards you mark "Still Learning" wait here for focused revision.'
                    : `${learningTotal} ${learningTotal === 1 ? 'card is' : 'cards are'} waiting for focused revision.`}
                </div>
              </div>
              <span class="text-3xl group-hover:scale-110 transition-transform">🔁</span>
            </a>
          </div>
        </div>
      </section>

      {/* ===== 3. GAMIFICATION (levels + badges) ===== */}
      <section class="w-full bg-gradient-to-b from-emerald-50/70 to-white border-y border-emerald-100">
        <div class="max-w-6xl mx-auto px-4 sm:px-6 py-12">
          <p class="eyebrow-tag mb-1">Gamification</p>
          <h2 class="text-2xl sm:text-3xl font-extrabold text-slate-900 mb-6">Earn badges. Level up.</h2>

          <div class="grid md:grid-cols-3 gap-4 mb-8">
            {/* Level card */}
            <div class="p-6 rounded-2xl bg-white border border-emerald-200 shadow-sm flex flex-col justify-between">
              <div class="flex items-center gap-4">
                <div class="w-14 h-14 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-3xl">
                  {level?.icon || '🌱'}
                </div>
                <div>
                  <div class="text-xs font-bold uppercase tracking-wide text-slate-500">
                    Level {(level?.levelIndex ?? 0) + 1}
                  </div>
                  <div class="text-lg font-extrabold text-slate-900">{level?.name || 'Beginner'}</div>
                </div>
              </div>
              <div class="mt-5">
                <div class="flex justify-between text-xs font-semibold text-slate-500 mb-1.5">
                  <span>{level?.xp ?? 0} XP</span>
                  <span>{level?.next ? `Next: ${level.next.name} at ${level.next.minXP} XP` : 'Max level!'}</span>
                </div>
                <div class="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    class="h-full bg-gradient-to-r from-[#009933] to-[#00B140] rounded-full transition-all duration-500"
                    style={{ width: `${level?.progressPct ?? 0}%` }}
                  />
                </div>
                <p class="mt-3 text-xs text-slate-500 leading-relaxed">
                  XP comes from mastering cards, finishing quizzes, and keeping your streak alive.
                </p>
              </div>
            </div>

            {/* Streak card */}
            <div class="p-6 rounded-2xl bg-white border border-amber-200 shadow-sm flex flex-col justify-between">
              <div class="flex items-center gap-4">
                <div class="w-14 h-14 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-center text-3xl">
                  🔥
                </div>
                <div>
                  <div class="text-xs font-bold uppercase tracking-wide text-slate-500">Study Streak</div>
                  <div class="text-lg font-extrabold text-slate-900">{state?.streakDays === 1 ? '1 day' : `${state?.streakDays || 0} days`}</div>
                </div>
              </div>
              <p class="mt-5 text-xs text-slate-500 leading-relaxed">
                Study any flashcard or quiz at least once a day to keep the flame going. Miss a day and it resets.
              </p>
            </div>

            {/* Score card */}
            <div class="p-6 rounded-2xl bg-white border border-slate-200 shadow-sm flex flex-col justify-between">
              <div class="flex items-center gap-4">
                <div class="w-14 h-14 rounded-2xl bg-slate-100 border border-slate-200 flex items-center justify-center text-3xl">
                  🧠
                </div>
                <div>
                  <div class="text-xs font-bold uppercase tracking-wide text-slate-500">Card Mastery</div>
                  <div class="text-lg font-extrabold text-slate-900">
                    {masteredTotal} mastered
                  </div>
                </div>
              </div>
              <p class="mt-5 text-xs text-slate-500 leading-relaxed">
                {learningTotal === 0
                  ? 'Rate flashcards as you study — "Got It" earns 10 XP, "Still Learning" keeps them in your review queue.'
                  : `${learningTotal} ${learningTotal === 1 ? 'card is' : 'cards are'} still in learning — clear them to earn more XP.`}
              </p>
            </div>
          </div>

          {/* Badges wall */}
          <div class="flex flex-wrap items-end justify-between gap-2 mb-4">
            <h3 class="font-bold text-slate-900">Badge wall</h3>
            <span class="text-xs font-semibold text-slate-500">
              {earnedIds.size} of {BADGES.length} earned
            </span>
          </div>
          <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {BADGES.map((b) => {
              const earned = earnedIds.has(b.id);
              return (
                <div
                  key={b.id}
                  title={b.desc}
                  class={`p-4 rounded-2xl border text-center transition ${
                    earned ? `${TIER_CLASSES[b.tier]} shadow-sm` : 'bg-white border-slate-200 text-slate-400'
                  }`}
                >
                  <div class={`text-3xl mb-1 ${earned ? '' : 'grayscale opacity-40'}`}>{b.icon}</div>
                  <div class="text-xs font-bold leading-tight mb-1">{b.label}</div>
                  <div class="text-[10px] leading-snug opacity-80">
                    {earned ? b.desc : `🔒 ${b.desc}`}
                  </div>
                  <div class="mt-2 text-[10px] font-extrabold uppercase tracking-wider">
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
          <div class="p-6 sm:p-8 rounded-2xl bg-white border border-slate-200 shadow-sm grid md:grid-cols-2 gap-6 items-center">
            <div>
              <p class="eyebrow-tag mb-1">For parents &amp; teachers</p>
              <h2 class="text-xl sm:text-2xl font-extrabold text-slate-900 mb-2">
                Share progress with one link
              </h2>
              <p class="text-sm text-slate-600 leading-relaxed">
                Generates a compact link carrying the streak, mastered cards and recent CBT scores — no account needed. Perfect for WhatsApp.
              </p>
            </div>
            <div class="flex flex-wrap gap-2">
              <input
                type="text"
                placeholder="Pupil's name (optional)"
                value={pupilName}
                onInput={(e) => setPupilName((e.target as HTMLInputElement).value)}
                class="flex-1 min-w-[160px] px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
              <button
                onClick={shareWhatsApp}
                class="px-4 py-2 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 cursor-pointer"
              >
                WhatsApp
              </button>
              <button
                onClick={copyLink}
                class="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 text-sm font-semibold hover:bg-slate-50 cursor-pointer"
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
