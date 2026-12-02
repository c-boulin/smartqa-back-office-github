export type ReportScope = 'current_test_run' | 'selected_test_runs' | 'filtered_test_runs';
export type TestRunLifecycle = 'open' | 'closed' | 'both';
export type ExecutionResultsFilter = 'all' | 'failed' | 'passed' | 'skipped';
export type DateRangeOption = 'today' | 'last_7_days' | 'last_30_days' | 'custom';
export type ReportFileFormat = 'pdf' | 'xlsx';
export type ReportTemplateKey = 'single_test_run' | 'qa_consolidated';

export const REPORT_TEMPLATE_IDS: Record<ReportTemplateKey, number> = {
  qa_consolidated: 1,
  single_test_run: 2,
};

export const REPORT_TEMPLATE_LABELS: Record<ReportTemplateKey, string> = {
  single_test_run: 'Single Test Run Report',
  qa_consolidated: 'QA Consolidated Report',
};

export const REPORT_SCOPE_LABELS: Record<ReportScope, string> = {
  current_test_run: 'Current test run',
  selected_test_runs: 'Selected test runs',
  filtered_test_runs: 'All filtered test runs',
};

export const TEST_RUN_LIFECYCLE_LABELS: Record<TestRunLifecycle, string> = {
  open: 'Open',
  closed: 'Closed',
  both: 'Both',
};

export const EXECUTION_RESULTS_LABELS: Record<ExecutionResultsFilter, string> = {
  all: 'All results',
  failed: 'Failed only',
  passed: 'Passed only',
  skipped: 'Skipped only',
};

export const DATE_RANGE_LABELS: Record<DateRangeOption, string> = {
  today: 'Today',
  last_7_days: 'Last 7 days',
  last_30_days: 'Last 30 days',
  custom: 'Custom',
};

/** Canonical `test_run_creation_date` numbering shared with the API. */
export const DATE_RANGE_TO_API: Record<DateRangeOption, number> = {
  today: 1,
  last_7_days: 2,
  last_30_days: 3,
  custom: 4,
};

export const REPORT_FORMAT_TO_API: Record<ReportFileFormat, number> = {
  pdf: 1,
  xlsx: 2,
};

export const REPORT_FORMAT_LABELS: Record<ReportFileFormat, string> = {
  pdf: 'PDF',
  xlsx: 'Excel',
};

export function templateKeyFromApi(id?: number | null): ReportTemplateKey {
  return id === REPORT_TEMPLATE_IDS.single_test_run ? 'single_test_run' : 'qa_consolidated';
}

export function templateKeyForScope(scope: ReportScope): ReportTemplateKey {
  return scope === 'current_test_run' ? 'single_test_run' : 'qa_consolidated';
}

export function dateRangeFromApi(value?: number | null): DateRangeOption | null {
  const entry = Object.entries(DATE_RANGE_TO_API).find(([, id]) => id === value);
  return entry ? (entry[0] as DateRangeOption) : null;
}

export function reportFormatFromApi(value?: number | null): ReportFileFormat {
  return value === REPORT_FORMAT_TO_API.xlsx ? 'xlsx' : 'pdf';
}

export function parseIdList(values: string[]): number[] {
  return values.map((id) => parseInt(id, 10)).filter((n) => !Number.isNaN(n) && n > 0);
}

export function toIdStrings(values?: Array<number | string> | null): string[] {
  return (values ?? []).map((value) => String(value));
}
