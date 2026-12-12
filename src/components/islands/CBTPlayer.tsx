import { useState, useEffect } from 'preact/hooks';
import {
  getNewlyEarnedBadges,
  loadProgress,
  recordCBTAttempt,
  type Badge,
} from '../../lib/progressStore';
import Mascot3D from './Mascot3D';
import EarnedBadgesBanner from './EarnedBadgesBanner';
import ConfettiBurst from './ConfettiBurst';
import type { MascotMood } from '../../lib/mascotState';

export interface CBTQuestion {
  id: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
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
  questions: CBTQuestion[];
  nextTopicUrl?: string;
  nextTopicTitle?: string;
}

export default function CBTPlayer({
  topicKey,
  topicTitle,
  questions,
  nextTopicUrl,
  nextTopicTitle,
}: Props) {
  const [mode, setMode] = useState<'practice' | 'exam'>('practice');
  const [started, setStarted] = useState(false);
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [submitted, setSubmitted] = useState(false);
  const [confirmSubmit, setConfirmSubmit] = useState(false);
  const [newBadges, setNewBadges] = useState<Badge[]>([]);
  const [secondsLeft, setSecondsLeft] = useState(questions.length * 60);

  useEffect(() => {
    if (!started || submitted || mode !== 'exam') return;
    const timer = setInterval(() => {
      setSecondsLeft((s) => {
        if (s <= 1) {
          clearInterval(timer);
          finishQuiz();
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [started, submitted, mode]);

  // Keyboard shortcuts: A-D or 1-4 to pick option, Enter/ArrowRight for next, ArrowLeft for prev
  useEffect(() => {
    if (!started || submitted) return;
    const onKey = (e: KeyboardEvent) => {
      const qCurrent = questions[index];
      if (!qCurrent) return;
      const key = e.key.toLowerCase();
      const letterIdx = ['a', 'b', 'c', 'd'].indexOf(key);
      const numIdx = ['1', '2', '3', '4'].indexOf(key);
      const picked = letterIdx !== -1 ? letterIdx : numIdx;
      if (picked !== -1 && picked < qCurrent.options.length) {
        e.preventDefault();
        selectOption(qCurrent.id, picked);
      } else if (e.key === 'ArrowRight' || (e.key === 'Enter' && index + 1 < questions.length)) {
        e.preventDefault();
        setIndex((i) => Math.min(questions.length - 1, i + 1));
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setIndex((i) => Math.max(0, i - 1));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [started, submitted, index, questions, answers, mode]);

  function selectOption(qId: string, optIdx: number) {
    if (submitted) return;
    if (mode === 'practice' && answers[qId] !== undefined) return;
    setAnswers((prev) => ({ ...prev, [qId]: optIdx }));
  }

  function finishQuiz(force = false) {
    const unansweredCount = questions.filter((q) => answers[q.id] === undefined).length;
    if (!force && mode === 'exam' && unansweredCount > 0) {
      setConfirmSubmit(true);
      return;
    }
    setConfirmSubmit(false);
    const score = questions.reduce(
      (acc, q) => (answers[q.id] === q.correctIndex ? acc + 1 : acc),
      0
    );
    const prevState = loadProgress();
    const nextState = recordCBTAttempt({ topicKey, score, total: questions.length, mode });
    setNewBadges(getNewlyEarnedBadges(prevState, nextState));
    setSubmitted(true);
  }

  function reset() {
    setAnswers({});
    setIndex(0);
    setSubmitted(false);
    setConfirmSubmit(false);
    setNewBadges([]);
    setSecondsLeft(questions.length * 60);
    setStarted(false);
  }

  if (!started) {
    return (
      <div class="max-w-xl mx-auto bg-white rounded-2xl border border-slate-200 p-8 shadow-sm">
        <h2 class="text-2xl font-bold text-slate-900 mb-2">{topicTitle} — CBT</h2>
        <p class="text-slate-600 mb-6">
          {questions.length} multiple-choice questions. Choose your mode:
        </p>
        <div class="grid sm:grid-cols-2 gap-4 mb-6">
          <button
            onClick={() => setMode('practice')}
            class={`p-4 rounded-xl border-2 text-left cursor-pointer transition ${
              mode === 'practice'
                ? 'border-[#009933] bg-emerald-50'
                : 'border-slate-200 hover:border-slate-300'
            }`}
          >
            <div class="font-bold text-slate-900 mb-1">Practice Mode</div>
            <div class="text-xs text-slate-600">
              Instant feedback &amp; explanations after each question.
            </div>
          </button>
          <button
            onClick={() => setMode('exam')}
            class={`p-4 rounded-xl border-2 text-left cursor-pointer transition ${
              mode === 'exam'
                ? 'border-[#009933] bg-emerald-50'
                : 'border-slate-200 hover:border-slate-300'
            }`}
          >
            <div class="font-bold text-slate-900 mb-1">Exam Mode</div>
            <div class="text-xs text-slate-600">
              Timed ({questions.length} mins). Results shown at the end.
            </div>
          </button>
        </div>
        <button
          type="button"
          onClick={() => setStarted(true)}
          class="w-full min-h-[44px] py-3 rounded-xl bg-brand-emerald text-white font-bold hover:bg-brand-emeraldDark transition cursor-pointer"
        >
          Start {mode === 'practice' ? 'Practice' : 'Exam'} →
        </button>
      </div>
    );
  }

  if (submitted) {
    const score = questions.reduce(
      (acc, q) => (answers[q.id] === q.correctIndex ? acc + 1 : acc),
      0
    );
    const pct = Math.round((score / questions.length) * 100);
    return (
      <div class="max-w-2xl mx-auto space-y-6">
        {pct >= 80 && <ConfettiBurst />}
        <div class="bg-white rounded-2xl border border-slate-200 p-8 text-center shadow-sm">
          <div class="flex justify-center mb-3">
            <Mascot3D
              mood={pct >= 80 ? 'celebrate' : 'encourage'}
              size="md"
              interactive
            />
          </div>
          <div class="text-4xl font-extrabold text-[#009933] mb-1">
            {score} / {questions.length} ({pct}%)
          </div>
          <p class="text-slate-600 mb-6">
            {pct >= 80
              ? 'Excellent work! You are NCEE ready on this topic.'
              : 'Good effort! Review the explanations below and try again.'}
          </p>
          <div class="flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={reset}
              class="min-h-[44px] px-5 py-2.5 rounded-xl bg-brand-emerald text-white font-bold hover:bg-brand-emeraldDark cursor-pointer transition"
            >
              Retake CBT
            </button>
            <a
              href="./cards"
              class="inline-flex items-center min-h-[44px] px-5 py-2.5 rounded-xl border border-slate-300 text-slate-800 font-bold hover:bg-slate-50 transition"
            >
              Review Flashcards
            </a>
            {nextTopicUrl && (
              <a
                href={nextTopicUrl}
                class="inline-flex items-center min-h-[44px] px-5 py-2.5 rounded-xl bg-brand-forest text-white font-bold hover:bg-brand-forestCard transition"
              >
                Next: {nextTopicTitle || 'Next Topic'} →
              </a>
            )}
          </div>
          <EarnedBadgesBanner badges={newBadges} />
        </div>

        <div class="space-y-4">
          {questions.map((q, i) => {
            const userAns = answers[q.id];
            const isCorrect = userAns === q.correctIndex;
            return (
              <div
                key={q.id}
                class={`bg-white rounded-xl border p-5 ${
                  isCorrect ? 'border-emerald-200' : 'border-rose-200'
                }`}
              >
                <div class="font-semibold text-slate-900 mb-2">
                  Q{i + 1}. {q.prompt}
                </div>
                <div class="text-sm mb-2">
                  <span class={isCorrect ? 'text-emerald-700 font-medium' : 'text-rose-700 font-medium'}>
                    Your answer: {userAns !== undefined ? q.options[userAns] : 'Unanswered'}
                  </span>
                  {!isCorrect && (
                    <span class="ml-3 text-emerald-700 font-medium">
                      Correct: {q.options[q.correctIndex]}
                    </span>
                  )}
                </div>
                <p class="text-xs text-slate-600 bg-slate-50 p-3 rounded-lg">{q.explanation}</p>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  const q = questions[index];
  const chosen = answers[q.id];
  const showFeedback = mode === 'practice' && chosen !== undefined;
  const mins = Math.floor(secondsLeft / 60);
  const secs = String(secondsLeft % 60).padStart(2, '0');

  const kobiMood: MascotMood = showFeedback
    ? chosen === q.correctIndex
      ? 'happy'
      : 'encourage'
    : mode === 'exam'
    ? 'idle'
    : 'thinking';

  const kobiMessage = showFeedback
    ? chosen === q.correctIndex
      ? 'Spot on! Great reasoning!'
      : 'Good try! Check the explanation below.'
    : mode === 'exam'
    ? 'Stay calm and watch the clock.'
    : 'Read carefully — you have got this!';

  return (
    <div class="max-w-2xl mx-auto bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-sm">
      <div class="flex items-center justify-between gap-4 mb-4">
        <div class="text-sm text-slate-600">
          <div>
            Question <strong class="text-slate-900">{index + 1}</strong> of {questions.length}
          </div>
          {mode === 'exam' && (
            <div class="font-mono font-bold text-rose-700 mt-1">
              <span aria-hidden="true">⏱ </span>{mins}:{secs}
            </div>
          )}
        </div>
        <div class="flex items-center gap-2">
          <span class="hidden sm:inline-block max-w-[200px] rounded-xl bg-emerald-50 border border-emerald-100 px-3 py-1.5 text-xs font-semibold text-emerald-900">
            {kobiMessage}
          </span>
          <Mascot3D mood={kobiMood} size="sm" interactive={mode !== 'exam'} />
        </div>
      </div>

      {/* Question navigator */}
      <div class="flex flex-wrap gap-1.5 mb-5" role="navigation" aria-label="Question navigator">
        {questions.map((item, idx) => {
          const isCurrent = idx === index;
          const isAnswered = answers[item.id] !== undefined;
          return (
            <button
              type="button"
              key={item.id}
              onClick={() => {
                setIndex(idx);
                setConfirmSubmit(false);
              }}
              aria-label={`Question ${idx + 1}${isAnswered ? ' (answered)' : ''}`}
              aria-current={isCurrent ? 'step' : undefined}
              class={`w-8 h-8 rounded-lg text-xs font-bold transition cursor-pointer ${
                isCurrent
                  ? 'bg-brand-forest text-white'
                  : isAnswered
                  ? 'bg-brand-mint text-brand-emerald'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {idx + 1}
            </button>
          );
        })}
      </div>

      <h3 class="text-lg sm:text-xl font-bold text-slate-900 mb-4">{q.prompt}</h3>

      {q.diagram?.svgInline && (
        <div
          class="mb-4 flex justify-center"
          dangerouslySetInnerHTML={{ __html: q.diagram.svgInline }}
        />
      )}
      {q.diagram?.src && (
        <img
          src={q.diagram.src}
          alt={q.diagram.alt}
          loading="lazy"
          decoding="async"
          class="mb-4 mx-auto max-h-48 object-contain"
        />
      )}

      <div class="space-y-3 mb-6">
        {q.options.map((opt, idx) => {
          const isSelected = chosen === idx;
          const isCorrect = idx === q.correctIndex;
          let cls = 'border-slate-200 hover:border-[#009933] bg-white';
          if (showFeedback) {
            if (isCorrect) cls = 'border-emerald-500 bg-emerald-50 text-emerald-900';
            else if (isSelected) cls = 'border-rose-500 bg-rose-50 text-rose-900';
          } else if (isSelected) {
            cls = 'border-[#009933] bg-emerald-50 text-[#0D1F17]';
          }
          return (
            <button
              key={idx}
              onClick={() => selectOption(q.id, idx)}
              class={`w-full text-left p-4 rounded-xl border-2 font-medium transition cursor-pointer flex items-center gap-3 ${cls}`}
            >
              <span class="w-7 h-7 rounded-md bg-slate-100 text-slate-700 text-sm font-bold flex items-center justify-center shrink-0">
                {String.fromCharCode(65 + idx)}
              </span>
              <span>{opt}</span>
            </button>
          );
        })}
      </div>

      {showFeedback && (
        <div class="mb-6 p-4 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-700">
          <strong class="block mb-1">
            {chosen === q.correctIndex ? '✅ Correct!' : '❌ Not quite.'}
          </strong>
          {q.explanation}
        </div>
      )}

      <div class="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => setIndex((i) => Math.max(0, i - 1))}
          disabled={index === 0}
          class="min-h-[44px] px-4 py-2 rounded-xl border border-slate-300 text-slate-700 font-semibold disabled:opacity-40 cursor-pointer"
        >
          ← Prev
        </button>

        {index + 1 < questions.length ? (
          <button
            type="button"
            onClick={() => setIndex((i) => i + 1)}
            class="min-h-[44px] px-5 py-2.5 rounded-xl bg-brand-emerald text-white font-bold hover:bg-brand-emeraldDark cursor-pointer transition"
          >
            Next →
          </button>
        ) : (
          <button
            type="button"
            onClick={() => finishQuiz(false)}
            class="min-h-[44px] px-5 py-2.5 rounded-xl bg-brand-emerald text-white font-bold hover:bg-brand-emeraldDark cursor-pointer transition"
          >
            Submit Quiz ✓
          </button>
        )}
      </div>

      {confirmSubmit && (
        <div class="mt-4 p-4 rounded-xl bg-amber-50 text-amber-900 flex flex-wrap items-center justify-between gap-3 text-sm">
          <span class="font-semibold">
            You have {questions.filter((item) => answers[item.id] === undefined).length} unanswered question(s). Submit anyway?
          </span>
          <div class="flex gap-2">
            <button
              type="button"
              onClick={() => setConfirmSubmit(false)}
              class="min-h-[44px] px-3.5 py-1.5 rounded-lg bg-white text-slate-800 font-bold hover:bg-slate-100 cursor-pointer"
            >
              Keep checking
            </button>
            <button
              type="button"
              onClick={() => finishQuiz(true)}
              class="min-h-[44px] px-3.5 py-1.5 rounded-lg bg-brand-emerald text-white font-bold hover:bg-brand-emeraldDark cursor-pointer"
            >
              Yes, submit
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
