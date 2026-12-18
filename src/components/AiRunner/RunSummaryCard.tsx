import React from 'react';
import { FileText, Loader2 } from 'lucide-react';
import type { RunDisplayStatus, RunView } from './aiRunnerViewModel';
import { cardClass, cardSubtitleClass, cardTitleClass, outlineAccentButtonClass } from './aiRunnerStyles';

interface RunSummaryCardProps {
  view: RunView;
  runId: string | null;
  projectName: string | null;
  isGeneratingReport: boolean;
  reportError: string | null;
  onGenerateReport: () => void;
}

const STATUS_TEXT_CLASSES: Record<RunDisplayStatus, string> = {
  not_started: 'text-slate-900 dark:text-white',
  running: 'text-cyan-700 dark:text-cyan-300',
  passed: 'text-green-700 dark:text-green-400',
  failed: 'text-red-700 dark:text-red-400',
  error: 'text-orange-700 dark:text-orange-400',
};

function SummaryTile({ label, value, valueClass, mipqa }: { label: string; value: string; valueClass?: string; mipqa: string }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 dark:border-slate-700 dark:bg-slate-900/60">
      <dt className="text-[11px] text-slate-500 dark:text-slate-400">{label}</dt>
      <dd data-mipqa={mipqa} className={`mt-1 truncate text-sm font-bold ${valueClass ?? 'text-slate-900 dark:text-white'}`}>{value}</dd>
    </div>
  );
}

function buildSubtitle(runId: string | null, projectName: string | null): string {
  if (!runId) return 'Results will appear after the test runs.';
  return projectName ? `Run #${runId} · ${projectName}` : `Run #${runId}`;
}

const RunSummaryCard: React.FC<RunSummaryCardProps> = ({ view, runId, projectName, isGeneratingReport, reportError, onGenerateReport }) => (
  <section data-mipqa="ai-execute-result-summary" aria-labelledby="ai-execute-result-summary-title" className={cardClass}>
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div className="min-w-0">
        <h2 id="ai-execute-result-summary-title" data-mipqa="ai-execute-result-summary-title" className={cardTitleClass}>Run summary</h2>
        <p data-mipqa="ai-runner-summary-subtitle" className={`${cardSubtitleClass} truncate`}>{buildSubtitle(runId, projectName)}</p>
      </div>
      {view.isFinished && runId && (
        <button data-mipqa="ai-runner-generate-report-button" type="button" onClick={onGenerateReport} disabled={isGeneratingReport} className={outlineAccentButtonClass}>
          {isGeneratingReport ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <FileText className="h-4 w-4" aria-hidden="true" />}
          {isGeneratingReport ? 'Generating…' : 'Generate report'}
        </button>
      )}
    </div>
    <dl data-mipqa="ai-execute-result-tiles" className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
      <SummaryTile label="Status" value={view.statusLabel} valueClass={STATUS_TEXT_CLASSES[view.status]} mipqa="ai-execute-status-badge" />
      <SummaryTile label="Duration" value={view.durationLabel} mipqa="ai-execute-duration" />
      <SummaryTile label="Steps" value={view.stepsLabel} mipqa="ai-execute-steps-count" />
      <SummaryTile label="Errors" value={view.errorsLabel} mipqa="ai-runner-errors-count" />
    </dl>
    {reportError && <p data-mipqa="ai-runner-report-error" role="alert" className="mt-3 text-xs text-red-700 dark:text-red-300">{reportError}</p>}
  </section>
);

export default RunSummaryCard;
