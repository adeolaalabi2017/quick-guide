import { useState } from 'preact/hooks';
import CBTPlayer, { type CBTQuestion } from './CBTPlayer';

interface Props {
  paper1Questions: CBTQuestion[];
  paper2Questions: CBTQuestion[];
}

export default function MockExamSimulator({ paper1Questions, paper2Questions }: Props) {
  const [paper, setPaper] = useState<'paper-1' | 'paper-2' | null>(null);

  if (!paper) {
    return (
      <div class="max-w-2xl mx-auto grid sm:grid-cols-2 gap-6">
        <button
          onClick={() => setPaper('paper-1')}
          class="p-6 rounded-2xl bg-white border-2 border-slate-200 hover:border-[#009933] text-left transition cursor-pointer shadow-sm"
        >
          <div class="text-xs font-bold uppercase text-[#009933] mb-1">NCEE Paper I</div>
          <h2 class="text-xl font-bold text-slate-900 mb-2">
            Maths, Basic Science, English &amp; National Values
          </h2>
          <p class="text-sm text-slate-600">{paper1Questions.length} pooled questions</p>
        </button>

        <button
          onClick={() => setPaper('paper-2')}
          class="p-6 rounded-2xl bg-white border-2 border-slate-200 hover:border-indigo-500 text-left transition cursor-pointer shadow-sm"
        >
          <div class="text-xs font-bold uppercase text-indigo-600 mb-1">NCEE Paper II</div>
          <h2 class="text-xl font-bold text-slate-900 mb-2">
            Quantitative &amp; Verbal Aptitude
          </h2>
          <p class="text-sm text-slate-600">{paper2Questions.length} pooled questions</p>
        </button>
      </div>
    );
  }

  const questions = paper === 'paper-1' ? paper1Questions : paper2Questions;
  const title = paper === 'paper-1' ? 'NCEE Mock Exam — Paper I' : 'NCEE Mock Exam — Paper II';

  return (
    <div>
      <button
        onClick={() => setPaper(null)}
        class="mb-4 text-sm font-semibold text-[#009933] hover:underline cursor-pointer"
      >
        ← Choose another Paper
      </button>
      <CBTPlayer topicKey={`mock-${paper}`} topicTitle={title} questions={questions} />
    </div>
  );
}
