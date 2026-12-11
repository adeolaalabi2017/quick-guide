import { useState, useEffect } from 'preact/hooks';
import { decodeReport } from '../../lib/progressStore';

export default function ReportViewer() {
  const [report, setReport] = useState<ReturnType<typeof decodeReport>>(null);
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const raw = params.get('report');
    if (raw) {
      setReport(decodeReport(raw));
    }
    setChecked(true);
  }, []);

  if (!checked) return <div class="text-center py-12 text-slate-500">Loading report...</div>;

  if (!report) {
    return (
      <div class="max-w-lg mx-auto bg-white p-8 rounded-2xl border border-slate-200 text-center">
        <h2 class="text-xl font-bold text-slate-900 mb-2">No Valid Report Found</h2>
        <p class="text-sm text-slate-600 mb-4">
          Ask the pupil to share their progress link from the NCEE Prep dashboard.
        </p>
        <a href="/" class="text-[#009933] font-semibold hover:underline">
          ← Back to Home
        </a>
      </div>
    );
  }

  const hasHighScore = report.a.some((att) => att.to > 0 && att.sc / att.to >= 0.8);

  function downloadCertificate() {
    if (!report) return;
    const canvas = document.createElement('canvas');
    canvas.width = 900;
    canvas.height = 600;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Background & Border
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, 900, 600);
    ctx.strokeStyle = '#1d4ed8';
    ctx.lineWidth = 14;
    ctx.strokeRect(24, 24, 852, 552);
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 4;
    ctx.strokeRect(42, 42, 816, 516);

    // Text
    ctx.fillStyle = '#009933';
    ctx.font = 'bold 36px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('QUICK GUIDE NIGERIA', 450, 120);

    ctx.fillStyle = '#475569';
    ctx.font = '20px sans-serif';
    ctx.fillText('CERTIFICATE OF ACHIEVEMENT', 450, 165);

    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 44px sans-serif';
    ctx.fillText(report.n || 'NCEE Pupil', 450, 270);

    ctx.fillStyle = '#334155';
    ctx.font = '22px sans-serif';
    ctx.fillText('For achieving 80%+ mastery in NCEE CBT Practice', 450, 340);

    ctx.fillStyle = '#059669';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText(`Flashcards Mastered: ${report.m}  •  Study Streak: ${report.s} Days`, 450, 410);

    ctx.fillStyle = '#64748b';
    ctx.font = '16px sans-serif';
    ctx.fillText(`Issued on ${new Date().toLocaleDateString()}`, 450, 500);

    const link = document.createElement('a');
    link.download = `ncee-certificate-${(report.n || 'pupil').toLowerCase().replace(/\s+/g, '-')}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  }

  return (
    <div class="max-w-2xl mx-auto bg-white p-8 rounded-2xl border border-slate-200 shadow-sm space-y-6">
      <div class="flex items-center justify-between border-b border-slate-100 pb-4">
        <div>
          <div class="text-xs font-bold uppercase tracking-wide text-[#009933]">
            Quick Guide Progress Report
          </div>
          <h1 class="text-2xl font-bold text-slate-900">{report.n}</h1>
          <div class="text-sm text-slate-500 capitalize">Track: {report.g.replace('-', ' ')}</div>
        </div>
        <div class="text-right">
          <div class="text-2xl font-extrabold text-amber-600">🔥 {report.s}d</div>
          <div class="text-xs text-slate-500">Study Streak</div>
        </div>
      </div>

      <div class="grid grid-cols-2 gap-4">
        <div class="p-4 rounded-xl bg-emerald-50 border border-emerald-200">
          <div class="text-2xl font-bold text-emerald-700">{report.m}</div>
          <div class="text-xs font-medium text-emerald-800">Flashcards Mastered</div>
        </div>
        <div class="p-4 rounded-xl bg-amber-50 border border-amber-200">
          <div class="text-2xl font-bold text-amber-700">{report.l}</div>
          <div class="text-xs font-medium text-amber-800">Cards Still Learning</div>
        </div>
      </div>

      {hasHighScore && (
        <div class="p-4 rounded-xl bg-emerald-50 border border-emerald-200 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div class="font-bold text-[#0D1F17] text-sm">🏅 80%+ Achievement Unlocked!</div>
            <div class="text-xs text-[#007A29]">Download your printable NCEE Prep Certificate.</div>
          </div>
          <button
            onClick={downloadCertificate}
            class="px-4 py-2 rounded-xl bg-[#009933] text-white text-sm font-semibold hover:bg-[#007A29] cursor-pointer"
          >
            Download PNG Certificate
          </button>
        </div>
      )}

      <div>
        <h2 class="font-bold text-slate-900 mb-3">Recent CBT Attempts</h2>
        {report.a.length === 0 ? (
          <p class="text-sm text-slate-500">No CBT quizzes completed yet.</p>
        ) : (
          <div class="space-y-2">
            {report.a.map((att, idx) => (
              <div
                key={idx}
                class="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-200 text-sm"
              >
                <span class="font-medium text-slate-800">{att.t}</span>
                <span class="font-bold text-[#007A29]">
                  {att.sc} / {att.to} ({Math.round((att.sc / att.to) * 100)}%)
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
