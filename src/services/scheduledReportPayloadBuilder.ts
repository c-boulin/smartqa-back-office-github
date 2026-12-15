import {
  DATE_RANGE_TO_API,
  REPORT_FORMAT_TO_API,
  REPORT_TEMPLATE_IDS,
  REPORT_TEMPLATE_LABELS,
  dateRangeFromApi,
  parseIdList,
  templateKeyForScope,
  toIdStrings,
  type DateRangeOption,
  type ExecutionResultsFilter,
  type ReportFileFormat,
  type ReportScope,
  type ReportTemplateKey,
  type TestRunLifecycle,
} from './reportFilterMapping.ts';

export type ReportFrequency = 'daily' | 'weekly';

/** Values of the Generate Report form (download customization + scheduling). */
export interface ReportConfigValues {
  projectId: string;
  scope: ReportScope;
  testRunIds: string[];
  lifecycle: TestRunLifecycle;
  results: ExecutionResultsFilter;
  dateRange: DateRangeOption;
  customFrom: string;
  customTo: string;
  priorityIds: string[];
  assigneeIds: string[];
  folderIds: string[];
  format: ReportFileFormat;
  title: string;
  description: string;
  frequency: ReportFrequency;
  dayOfWeek: string;
  time: string;
  timezone: string;
  recipientEmails: string[];
}

/** Subset of a stored scheduled report needed to prefill the form. */
export interface StoredReportConfig {
  title: string;
  description?: string;
  projectId: string;
  reportTemplate: ReportTemplateKey;
  reportFormat: ReportFileFormat;
  testRunCreationDate?: number | null;
  specificTestRunIds?: string[];
  testRunFilters?: { report_scope?: string; test_run_lifecycle?: string; execution_results?: string };
  testCaseFilters?: { priority?: number[]; user?: number[]; folder?: number[] };
  dateFilters?: { test_run_created_at?: { from?: string; to?: string } } | null;
  frequency: ReportFrequency;
  dayToSend?: string;
  scheduleTime: string;
  recipients: string[];
}

const DAY_OF_WEEK_TO_API: Record<string, number> = {
  monday: 1,
  tuesday: 2,
  wednesday: 3,
  thursday: 4,
  friday: 5,
  saturday: 6,
  sunday: 7,
};

const FREQUENCY_TO_API: Record<ReportFrequency, number> = { daily: 1, weekly: 2 };

export const DEFAULT_SCHEDULE_TIME = '05:00';

export function convertTimeToUTC(timeString: string, timezone = 'UTC'): string {
  if (!timeString) return '00:00';
  if (timezone === 'UTC') return timeString;

  const [hours, minutes] = timeString.split(':').map(Number);
  const date = new Date();
  date.setHours(hours, minutes, 0, 0);

  return `${String(date.getUTCHours()).padStart(2, '0')}:${String(date.getUTCMinutes()).padStart(2, '0')}`;
}

export function formatDefaultTitle(template: ReportTemplateKey, today = new Date()): string {
  const day = String(today.getDate()).padStart(2, '0');
  const month = String(today.getMonth() + 1).padStart(2, '0');
  return `${REPORT_TEMPLATE_LABELS[template]} ${day}/${month}/${today.getFullYear()}`;
}

/** Defaults of the form; `preset` matches the template cards of the Reports page. */
export function createDefaultReportConfig(projectId: string, preset: ReportTemplateKey = 'qa_consolidated'): ReportConfigValues {
  const isSingle = preset === 'single_test_run';
  return {
    projectId,
    scope: isSingle ? 'current_test_run' : 'filtered_test_runs',
    testRunIds: [],
    lifecycle: 'both',
    results: 'all',
    dateRange: 'last_30_days',
    customFrom: '',
    customTo: '',
    priorityIds: [],
    assigneeIds: [],
    folderIds: [],
    format: 'pdf',
    title: formatDefaultTitle(preset),
    description: '',
    frequency: 'weekly',
    dayOfWeek: 'monday',
    time: DEFAULT_SCHEDULE_TIME,
    timezone: 'UTC',
    recipientEmails: [],
  };
}

function resolveScope(stored: StoredReportConfig): ReportScope {
  const scope = stored.testRunFilters?.report_scope;
  if (scope === 'current_test_run' || scope === 'selected_test_runs' || scope === 'filtered_test_runs') {
    return scope;
  }
  if (!stored.specificTestRunIds?.length) return 'filtered_test_runs';
  return stored.reportTemplate === 'single_test_run' ? 'current_test_run' : 'selected_test_runs';
}

export function reportConfigFromStored(stored: StoredReportConfig): ReportConfigValues {
  const defaults = createDefaultReportConfig(stored.projectId, stored.reportTemplate);
  const customRange = stored.dateFilters?.test_run_created_at;

  return {
    ...defaults,
    scope: resolveScope(stored),
    testRunIds: stored.specificTestRunIds ?? [],
    lifecycle: (stored.testRunFilters?.test_run_lifecycle as TestRunLifecycle | undefined) ?? 'both',
    results: (stored.testRunFilters?.execution_results as ExecutionResultsFilter | undefined) ?? 'all',
    dateRange: dateRangeFromApi(stored.testRunCreationDate) ?? defaults.dateRange,
    customFrom: customRange?.from ?? '',
    customTo: customRange?.to ?? '',
    priorityIds: toIdStrings(stored.testCaseFilters?.priority),
    assigneeIds: toIdStrings(stored.testCaseFilters?.user),
    folderIds: toIdStrings(stored.testCaseFilters?.folder),
    format: stored.reportFormat,
    title: stored.title,
    description: stored.description ?? '',
    frequency: stored.frequency,
    dayOfWeek: stored.dayToSend ?? defaults.dayOfWeek,
    time: stored.scheduleTime || DEFAULT_SCHEDULE_TIME,
    recipientEmails: stored.recipients,
  };
}

/** Returns a user-facing error, or null when the form can be submitted. */
export function validateReportConfig(values: ReportConfigValues): string | null {
  if (!values.projectId) return 'Please select a project';
  if (!values.title.trim()) return 'Please enter a title';
  if (values.scope === 'current_test_run' && values.testRunIds.length !== 1) return 'Please select one test run';
  if (values.scope === 'selected_test_runs' && values.testRunIds.length === 0) return 'Please select at least one test run';
  if (values.scope === 'filtered_test_runs' && values.dateRange === 'custom' && (!values.customFrom || !values.customTo)) {
    return 'Please select a custom date range';
  }
  if (values.recipientEmails.length === 0) return 'Please add at least one recipient';
  return null;
}

function buildTestCaseFilters(values: ReportConfigValues): Record<string, number[]> {
  const filters: Record<string, number[]> = {};
  if (values.priorityIds.length) filters.priority = parseIdList(values.priorityIds);
  if (values.assigneeIds.length) filters.user = parseIdList(values.assigneeIds);
  if (values.folderIds.length) filters.folder = parseIdList(values.folderIds);
  return filters;
}

/** Report content attributes (scope, filters, format) of a scheduled report. */
export function buildReportSelectionAttributes(values: ReportConfigValues): Record<string, unknown> {
  const isFiltered = values.scope === 'filtered_test_runs';
  const isCustom = isFiltered && values.dateRange === 'custom';
  const testRunIds = values.scope === 'current_test_run' ? values.testRunIds.slice(0, 1) : values.testRunIds;

  return {
    reportTemplate: REPORT_TEMPLATE_IDS[templateKeyForScope(values.scope)],
    reportFormat: REPORT_FORMAT_TO_API[values.format],
    testRunFilters: {
      report_scope: values.scope,
      test_run_lifecycle: values.lifecycle,
      execution_results: values.results,
    },
    testRunCreationDate: isFiltered ? DATE_RANGE_TO_API[values.dateRange] : null,
    specificTestRunIds: isFiltered ? [] : parseIdList(testRunIds),
    dateFilters: isCustom ? { test_run_created_at: { from: values.customFrom, to: values.customTo } } : null,
    testCaseFilters: buildTestCaseFilters(values),
  };
}

/** Scheduling and sharing attributes of a scheduled report. */
export function buildScheduleAttributes(values: ReportConfigValues): Record<string, unknown> {
  return {
    title: values.title.trim(),
    description: values.description,
    scheduleFrequency: FREQUENCY_TO_API[values.frequency],
    dayToSend: values.frequency === 'weekly' ? DAY_OF_WEEK_TO_API[values.dayOfWeek] ?? 1 : null,
    scheduleTime: convertTimeToUTC(values.time, values.timezone),
    recipients: values.recipientEmails,
  };
}

export function buildScheduledReportAttributes(values: ReportConfigValues): Record<string, unknown> {
  return { ...buildScheduleAttributes(values), ...buildReportSelectionAttributes(values) };
}

/** JSON:API body of `POST /scheduled_reports`. */
export function buildScheduledReportPayload(values: ReportConfigValues, currentUserId: number | string) {
  return {
    data: {
      type: 'ScheduledReport',
      attributes: { ...buildScheduledReportAttributes(values), isActive: true },
      relationships: {
        project: { data: { type: 'Project', id: `/api/projects/${values.projectId}` } },
        creator: { data: { type: 'User', id: `/api/users/${currentUserId}` } },
      },
    },
  };
}
