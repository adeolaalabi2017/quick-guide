import { useState, useEffect } from 'preact/hooks';
import { recordCBTAttempt } from '../../lib/progressStore';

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
}

export default function CBTPlayer({ topicKey, topicTitle, questions }: Props) {
  const [mode, setMode] = useState<'practice' | 'exam'>('practice');
  const [started, setStarted] = useState(false);
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [submitted, setSubmitted] = useState(false);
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

  function selectOption(qId: string, optIdx: number) {
    if (submitted) return;
    if (mode === 'practice' && answers[qId] !== undefined) return;
    setAnswers((prev) => ({ ...prev, [qId]: optIdx }));
  }

  function finishQuiz() {
    const score = questions.reduce(
      (acc, q) => (answers[q.id] === q.correctIndex ? acc + 1 : acc),
      0
    );
    recordCBTAttempt({ topicKey, score, total: questions.length, mode });
    setSubmitted(true);
  }

  function reset() {
    setAnswers({});
    setIndex(0);
    setSubmitted(false);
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
          onClick={() => setStarted(true)}
          class="w-full py-3 rounded-xl bg-[#009933] text-white font-bold hover:bg-[#007A29] transition cursor-pointer"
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
        <div class="bg-white rounded-2xl border border-slate-200 p-8 text-center shadow-sm">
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
              onClick={reset}
              class="px-5 py-2.5 rounded-xl bg-[#009933] text-white font-semibold hover:bg-[#007A29] cursor-pointer"
            >
              Retake CBT
            </button>
            <a
              href="./cards"
              class="px-5 py-2.5 rounded-xl border border-slate-300 text-slate-700 font-semibold hover:bg-slate-50"
            >
              Review Flashcards
            </a>
          </div>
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

  return (
    <div class="max-w-2xl mx-auto bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-sm">
      <div class="flex items-center justify-between text-sm text-slate-600 mb-4">
        <span>
          Question <strong class="text-slate-900">{index + 1}</strong> of {questions.length}
        </span>
        {mode === 'exam' && (
          <span class="font-mono font-bold text-rose-600">
            ⏱ {mins}:{secs}
          </span>
        )}
      </div>

      <h3 class="text-lg sm:text-xl font-bold text-slate-900 mb-4">{q.prompt}</h3>

      {q.diagram?.svgInline && (
        <div
          class="mb-4 flex justify-center"
          dangerouslySetInnerHTML={{ __html: q.diagram.svgInline }}
        />
      )}
      {q.diagram?.src && (
        <img src={q.diagram.src} alt={q.diagram.alt} class="mb-4 mx-auto max-h-48 object-contain" />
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
              <span class="w-7 h-7 rounded-full bg-slate-100 text-slate-700 text-sm font-bold flex items-center justify-center shrink-0">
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

      <div class="flex items-center justify-between">
        <button
          onClick={() => setIndex((i) => Math.max(0, i - 1))}
          disabled={index === 0}
          class="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 disabled:opacity-40 cursor-pointer"
        >
          ← Prev
        </button>

        {index + 1 < questions.length ? (
          <button
            onClick={() => setIndex((i) => i + 1)}
            class="px-5 py-2.5 rounded-xl bg-[#009933] text-white font-semibold hover:bg-[#007A29] cursor-pointer"
          >
            Next →
          </button>
        ) : (
          <button
            onClick={finishQuiz}
            class="px-5 py-2.5 rounded-xl bg-emerald-600 text-white font-semibold hover:bg-emerald-700 cursor-pointer"
          >
            Submit Quiz ✓
          </button>
        )}
      </div>
    </div>
  );
}
