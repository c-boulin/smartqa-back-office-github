import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useAiExecuteRun } from '../hooks/useAiExecuteRun';
import { AiExecuteInput, downloadAiExecuteReport } from '../services/aiExecuteApi';
import { useApp } from '../context/AppContext';
import ConfigureTestForm from '../components/AiRunner/ConfigureTestForm';
import LiveLogsPanel from '../components/AiRunner/LiveLogsPanel';
import RunSummaryCard from '../components/AiRunner/RunSummaryCard';
import StepsCard from '../components/AiRunner/StepsCard';
import FinalScreenshotCard from '../components/AiRunner/FinalScreenshotCard';
import { buildRunView } from '../components/AiRunner/aiRunnerViewModel';

function useReportDownload(projectId: string | undefined, runId: string | null) {
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const generate = async () => {
    if (!projectId || !runId) return;
    setIsGenerating(true);
    setError(null);
    try {
      await downloadAiExecuteReport(projectId, runId);
    } catch {
      setError('The report could not be generated. Please try again.');
    } finally {
      setIsGenerating(false);
    }
  };
  return { isGenerating, error, generate, clearError: () => setError(null) };
}

function RunStatusMessages({ execution, runFailed }: { execution: ReturnType<typeof useAiExecuteRun>; runFailed: boolean }) {
  const showStartError = execution.error && !runFailed;
  const canRetry = !execution.isRunning && (execution.timedOut || (showStartError && execution.run));
  return (
    <>
      {showStartError && <p data-mipqa="ai-execute-error" role="alert" className="text-sm text-red-700 dark:text-red-300">{execution.error}</p>}
      {execution.timedOut && <p data-mipqa="ai-execute-timeout" role="status" className="text-sm text-slate-700 dark:text-slate-300">The status check timed out. The test may still be running.</p>}
      {canRetry && (
        <button data-mipqa="ai-execute-retry-poll-button" type="button" onClick={execution.retryPoll} className="rounded-lg border border-cyan-700 px-4 py-2 text-sm font-medium text-cyan-700 dark:border-cyan-400 dark:text-cyan-400">Retry status check</button>
      )}
    </>
  );
}

function NoProjectNotice() {
  return (
    <p data-mipqa="ai-execute-no-project-text" className="rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:border-amber-700/60 dark:bg-amber-900/20 dark:text-amber-200">
      No project selected. Select a project from the Projects page to run a test.{' '}
      <Link data-mipqa="ai-execute-go-to-projects-link" to="/projects" className="font-semibold text-cyan-700 hover:underline dark:text-cyan-400">Go to Projects</Link>
    </p>
  );
}

const AiAgentExecuteContent: React.FC = () => {
  const { state } = useApp();
  const selectedProject = state.projects.find(project => project.id === state.selectedProjectId);
  const execution = useAiExecuteRun(selectedProject?.id);
  const [lastDevice, setLastDevice] = useState<AiExecuteInput['device']>('Desktop Chrome');
  const run = execution.run;
  const runId = run?.id ?? null;
  const view = buildRunView(run, execution.isRunning, lastDevice);
  const report = useReportDownload(selectedProject?.id, runId);
  const projectName = selectedProject?.name ?? null;
  const runSubtitle = runId ? `Run #${runId}${projectName ? ` · ${projectName}` : ''}` : '';

  const startRun = (input: AiExecuteInput) => {
    setLastDevice(input.device);
    report.clearError();
    execution.start(input);
  };

  const clearRun = () => {
    report.clearError();
    execution.reset();
  };

  return (
    <div data-mipqa="ai-execute-page" className="mx-auto max-w-6xl space-y-5">
      <header data-mipqa="ai-execute-header">
        <h1 data-mipqa="ai-execute-title" className="text-2xl font-bold text-slate-900 dark:text-white">AI Test Runner</h1>
        <p data-mipqa="ai-execute-subtitle" className="mt-1 text-sm text-slate-500 dark:text-slate-400">Run a browser test from a prompt and review each step, the logs, and the final screenshot.</p>
      </header>
      {!selectedProject && <NoProjectNotice />}
      <div data-mipqa="ai-execute-grid" className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <div className="space-y-5">
          <ConfigureTestForm canRun={Boolean(selectedProject)} isRunning={execution.isRunning} onRun={startRun} onClear={clearRun}>
            <RunStatusMessages execution={execution} runFailed={run?.status === 'failed'} />
          </ConfigureTestForm>
          <LiveLogsPanel lines={view.logLines} />
        </div>
        <div className="space-y-5">
          <RunSummaryCard
            view={view}
            runId={runId}
            projectName={projectName}
            isGeneratingReport={report.isGenerating}
            reportError={report.error}
            onGenerateReport={() => void report.generate()}
          />
          <StepsCard title={view.stepsTitle} steps={view.steps} emptyMessage={view.stepsEmptyMessage} />
          <FinalScreenshotCard
            projectId={selectedProject?.id ?? null}
            runId={runId}
            screenshotKey={view.screenshotKey}
            emptyMessage={view.screenshotEmptyMessage}
            subtitle={runSubtitle}
          />
        </div>
      </div>
    </div>
  );
};

const AiAgentExecute: React.FC = () => {
  const [queryClient] = useState(() => new QueryClient());
  const { state } = useApp();
  return (
    <QueryClientProvider client={queryClient}>
      <AiAgentExecuteContent key={state.selectedProjectId ?? 'none'} />
    </QueryClientProvider>
  );
};

export default AiAgentExecute;
