import type { AiExecuteRun, AiExecutionReport, AiExecutionStep } from '../../services/aiExecuteApi';
import { deviceLabel } from './aiRunnerConstants';

export type RunDisplayStatus = 'not_started' | 'running' | 'passed' | 'failed' | 'error';
export type StepDisplayStatus = 'passed' | 'failed' | 'error' | 'running' | 'not_run' | 'info';
export type LogTone = 'default' | 'muted' | 'success' | 'error';

export interface StepView {
  title: string;
  detail: string;
  status: StepDisplayStatus;
}

export interface LogLine {
  text: string;
  tone: LogTone;
}

export interface RunView {
  status: RunDisplayStatus;
  statusLabel: string;
  isFinished: boolean;
  durationLabel: string;
  stepsLabel: string;
  errorsLabel: string;
  steps: StepView[];
  stepsTitle: string;
  stepsEmptyMessage: string;
  logLines: LogLine[];
  screenshotKey: string | null;
  screenshotEmptyMessage: string;
}

const EMPTY_VALUE = '—';
const HIDDEN_STEP_KINDS: ReadonlyArray<AiExecutionStep['kind']> = ['start', 'end', 'screenshot'];
const COUNTED_STEP_STATUSES: ReadonlyArray<StepDisplayStatus> = ['passed', 'failed', 'error', 'not_run'];

export const RUN_STATUS_LABELS: Record<RunDisplayStatus, string> = {
  not_started: 'Not started',
  running: 'Running…',
  passed: 'Passed',
  failed: 'Failed',
  error: 'Error',
};

export const STEP_STATUS_LABELS: Record<StepDisplayStatus, string> = {
  passed: 'Passed',
  failed: 'Failed',
  error: 'Error',
  running: 'Running',
  not_run: 'Not run',
  info: 'Info',
};

export function resolveRunStatus(run: AiExecuteRun | undefined, isRunning: boolean): RunDisplayStatus {
  if (isRunning || run?.status === 'processing') return 'running';
  if (!run || run.status === 'draft') return 'not_started';
  if (run.status === 'failed' || !run.executionReport) return 'error';
  return run.executionReport.status;
}

function splitStepMessage(message: string): { title: string; detail: string } {
  const separator = message.indexOf(' — ');
  if (separator === -1) return { title: message, detail: '' };
  return { title: message.slice(0, separator), detail: message.slice(separator + 3) };
}

function mapStepStatus(step: AiExecutionStep, runStatus: RunDisplayStatus): StepDisplayStatus {
  if (step.kind === 'error') return 'error';
  if (step.status === 'pass') return 'passed';
  if (step.status === 'info') return 'info';
  return runStatus === 'error' ? 'error' : 'failed';
}

function stepDetail(step: AiExecutionStep, fallback: string): string {
  return typeof step.detail === 'string' && step.detail !== '' ? step.detail : fallback;
}

export function buildReportSteps(report: AiExecutionReport, runStatus: RunDisplayStatus): StepView[] {
  let interrupted = false;
  return report.steps
    .filter(step => !HIDDEN_STEP_KINDS.includes(step.kind))
    .map(step => {
      const { title, detail } = splitStepMessage(step.message);
      const status: StepDisplayStatus = interrupted ? 'not_run' : mapStepStatus(step, runStatus);
      interrupted = interrupted || status === 'error';
      return { title, detail: stepDetail(step, detail), status };
    });
}

function buildSteps(run: AiExecuteRun | undefined, status: RunDisplayStatus): StepView[] {
  if (run?.executionReport) return buildReportSteps(run.executionReport, status);
  if (status !== 'error') return [];
  return [{ title: 'Run interrupted', detail: run?.errorMessage || 'The test could not be executed.', status: 'error' }];
}

function countSteps(steps: StepView[], status: StepDisplayStatus): number {
  return steps.filter(step => step.status === status).length;
}

function buildStepsLabel(steps: StepView[], finished: boolean): string {
  if (!finished) return EMPTY_VALUE;
  const counted = steps.filter(step => COUNTED_STEP_STATUSES.includes(step.status)).length;
  return `${countSteps(steps, 'passed')} / ${counted} passed`;
}

function buildErrorsLabel(steps: StepView[], status: RunDisplayStatus, finished: boolean): string {
  if (!finished) return EMPTY_VALUE;
  const errors = countSteps(steps, 'error');
  return String(status === 'error' ? Math.max(errors, 1) : errors);
}

function formatDuration(report: AiExecutionReport | null | undefined): string {
  return report ? `${(report.duration_ms / 1000).toFixed(1)} s` : EMPTY_VALUE;
}

function buildStepsEmptyMessage(status: RunDisplayStatus): string {
  if (status === 'not_started') return 'Steps will appear when the test starts.';
  if (status === 'running') return 'Steps will appear when the run finishes.';
  return 'No steps were executed.';
}

function buildScreenshotEmptyMessage(status: RunDisplayStatus): string {
  if (status === 'not_started') return 'The screenshot will appear after the test runs.';
  if (status === 'running') return 'The screenshot will appear when the run finishes.';
  if (status === 'error') return 'The run was interrupted before a screenshot was captured.';
  return 'No screenshot was captured for this run.';
}

function resolveScreenshotKey(run: AiExecuteRun | undefined): string | null {
  const keys = run?.status === 'ready' ? run.executionReport?.screenshot_keys ?? [] : [];
  return keys.length > 0 ? keys[keys.length - 1] : null;
}

function stepLogLine(step: StepView, index: number): LogLine[] {
  const lines: LogLine[] = [{ text: `→ Step ${index + 1}: ${step.title}`, tone: 'default' }];
  if (step.status === 'failed') lines.push({ text: `✗ Assertion failed: ${step.detail || step.title}`, tone: 'error' });
  if (step.status === 'error') lines.push({ text: `! ${step.detail || step.title}`, tone: 'error' });
  return lines;
}

function buildFinishedLogFooter(status: RunDisplayStatus, durationLabel: string): LogLine[] {
  const tone: LogTone = status === 'passed' ? 'success' : 'error';
  const prefix = status === 'passed' ? '✓ Completed' : status === 'failed' ? '✗ Completed' : '! Run ended';
  return [
    { text: '', tone: 'default' },
    { text: `${prefix}. Status: ${RUN_STATUS_LABELS[status]}`, tone },
    { text: `◷ Duration: ${durationLabel}`, tone: 'muted' },
  ];
}

function buildAgentOutputLines(report: AiExecutionReport | null | undefined): LogLine[] {
  const raw = report?.log_excerpt.trim() ?? '';
  if (!raw.includes('\n')) return [];
  const lines = raw.split('\n').map(text => ({ text, tone: 'muted' as LogTone }));
  return [{ text: '', tone: 'default' }, { text: '— Agent output —', tone: 'muted' }, ...lines];
}

interface LogContext {
  run: AiExecuteRun | undefined;
  status: RunDisplayStatus;
  steps: StepView[];
  durationLabel: string;
  fallbackDevice: string;
}

export function buildLogLines({ run, status, steps, durationLabel, fallbackDevice }: LogContext): LogLine[] {
  if (status === 'not_started') return [];
  const device = deviceLabel(run?.executionReport?.device ?? run?.device ?? fallbackDevice);
  const header: LogLine[] = [
    { text: '• Starting run …', tone: 'default' },
    { text: `• Device: ${device}`, tone: 'default' },
  ];
  if (status === 'running') return [...header, { text: '• Waiting for agent output…', tone: 'muted' }];
  return [
    ...header,
    { text: `• Steps: ${steps.length}`, tone: 'default' },
    { text: '', tone: 'default' },
    ...steps.flatMap(stepLogLine),
    ...buildFinishedLogFooter(status, durationLabel),
    ...buildAgentOutputLines(run?.executionReport),
  ];
}

export function buildRunView(run: AiExecuteRun | undefined, isRunning: boolean, fallbackDevice: string): RunView {
  const status = resolveRunStatus(run, isRunning);
  const isFinished = status === 'passed' || status === 'failed' || status === 'error';
  const steps = isFinished ? buildSteps(run, status) : [];
  const durationLabel = formatDuration(run?.executionReport);
  return {
    status,
    statusLabel: RUN_STATUS_LABELS[status],
    isFinished,
    durationLabel,
    stepsLabel: buildStepsLabel(steps, isFinished),
    errorsLabel: buildErrorsLabel(steps, status, isFinished),
    steps,
    stepsTitle: status === 'passed' ? 'Executed steps' : 'Planned / Executed steps',
    stepsEmptyMessage: buildStepsEmptyMessage(status),
    logLines: buildLogLines({ run, status, steps, durationLabel, fallbackDevice }),
    screenshotKey: resolveScreenshotKey(run),
    screenshotEmptyMessage: buildScreenshotEmptyMessage(status),
  };
}
