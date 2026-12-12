import { useState, useEffect } from 'preact/hooks';
import { decodeReport, encodeReportLink, loadProgress } from '../../lib/progressStore';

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

  function loadLocalReport() {
    const state = loadProgress();
    const url = encodeReportLink('Quick Guide Pupil', state);
    const query = url.split('?report=')[1];
    if (query) {
      setReport(decodeReport(query));
    }
  }

  if (!checked) return <div class="text-center py-12 text-slate-500">Loading report...</div>;

  if (!report) {
    return (
      <div class="max-w-lg mx-auto bg-white p-8 rounded-2xl text-center shadow-sm">
        <h1 class="text-xl font-bold text-slate-900 mb-2">Progress Report</h1>
        <p class="text-sm text-slate-600 mb-6">
          Open a shared link from a pupil, or view the progress saved on this device.
        </p>
        <div class="flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={loadLocalReport}
            class="min-h-[44px] px-5 py-2.5 rounded-xl bg-brand-emerald text-white text-sm font-bold hover:bg-brand-emeraldDark cursor-pointer transition"
          >
            View My Device Progress
          </button>
          <a
            href="/"
            class="inline-flex items-center min-h-[44px] px-5 py-2.5 rounded-xl bg-slate-100 text-slate-800 text-sm font-bold hover:bg-slate-200 transition"
          >
            ← Back to Home
          </a>
        </div>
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

    // Background & Border (brand emerald + gold)
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, 900, 600);
    ctx.strokeStyle = '#007A29';
    ctx.lineWidth = 14;
    ctx.strokeRect(24, 24, 852, 552);
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 4;
    ctx.strokeRect(42, 42, 816, 516);

    // Text
    ctx.fillStyle = '#0B2117';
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
    <div class="max-w-2xl mx-auto bg-white p-8 rounded-xl shadow-sm space-y-6">
      <div class="flex items-center justify-between pb-2">
        <div>
          <div class="text-xs font-bold text-brand-emerald">
            Quick Guide Progress Report
          </div>
          <h1 class="text-2xl font-bold text-slate-900">{report.n}</h1>
          <div class="text-sm text-slate-600 capitalize">Track: {report.g.replace('-', ' ')}</div>
        </div>
        <div class="text-right">
          <div class="text-2xl font-extrabold text-amber-700">
            <span aria-hidden="true">🔥 </span>{report.s}d
          </div>
          <div class="text-xs text-slate-600">Study Streak</div>
        </div>
      </div>

      <div class="grid grid-cols-2 gap-4">
        <div class="p-4 rounded-xl bg-emerald-50 border border-emerald-200">
          <div class="text-2xl font-bold text-emerald-800">{report.m}</div>
          <div class="text-xs font-medium text-emerald-900">Flashcards Mastered</div>
        </div>
        <div class="p-4 rounded-xl bg-amber-50 border border-amber-200">
          <div class="text-2xl font-bold text-amber-800">{report.l}</div>
          <div class="text-xs font-medium text-amber-900">Cards Still Learning</div>
        </div>
      </div>

      {hasHighScore && (
        <div class="p-4 rounded-xl bg-emerald-50 border border-emerald-200 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div class="font-bold text-brand-ink text-sm">
              <span aria-hidden="true">🏅 </span>80%+ Achievement Unlocked!
            </div>
            <div class="text-xs text-brand-emerald">Download your printable NCEE Prep Certificate.</div>
          </div>
          <button
            type="button"
            onClick={downloadCertificate}
            class="min-h-[44px] px-4 py-2 rounded-xl bg-brand-emerald text-white text-sm font-bold hover:bg-brand-emeraldDark cursor-pointer transition"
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
