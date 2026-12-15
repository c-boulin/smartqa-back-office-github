export interface ReportStakeholderMeta {
  template?: 'single_test_run' | 'qa_consolidated';
  template_id?: number;
  generated_at?: string;
  confidential?: boolean;
}

export interface ReportStakeholderHeader {
  project_name?: string;
  test_run_name?: string | null;
  environment?: string | null;
  tester?: string;
  execution_date?: string;
  report_generation_date?: string;
  date_range?: { from?: string | null; to?: string | null };
}

export interface ReportStakeholderSummary {
  total_test_runs?: number;
  total_test_cases?: number;
  passed?: number;
  failed?: number;
  skipped?: number;
  pass_rate?: number;
  passed_pct?: number;
  failed_pct?: number;
  skipped_pct?: number;
}

export interface ReportStatusBreakdownRow {
  result_id?: number;
  label?: string;
  count?: number;
  percentage?: number;
}

export interface ReportTestRunOverviewRow {
  test_run?: string;
  type?: string;
  status?: string;
  total_tc?: number;
  passed?: number;
  failed?: number;
  skipped?: number;
  pass_rate?: number;
  start_date?: string;
  end_date?: string;
}

export interface ReportTopFailedRow {
  test_case_id?: string;
  test_case_name?: string;
  configuration?: string;
  fail_count?: number;
  appeared_in?: string[];
  last_failed?: string;
  most_frequent_failure_reason?: string;
  priority?: string;
}

export interface ReportTestCaseExecutionRow {
  test_run?: string;
  test_case_id?: string;
  test_case_name?: string;
  configuration?: string;
  status?: string;
  priority?: string;
}

export interface ReportFailedDetailRow {
  test_run?: string;
  test_case_id?: string;
  test_case_name?: string;
  configuration?: string;
  priority?: string;
  status?: string;
  failure_comment?: string;
  bug_id?: string | null;
}

export interface ReportRecurringBugRow {
  bug_id?: string;
  title?: string;
  occurrences?: number;
  affected_test_runs?: string;
  status?: string;
}

/** Single run: `{label, passed, failed, skipped}` per day. Consolidated: `{label, test_run, pass_rate}` per run. */
export interface ReportTrendPoint {
  label: string;
  passed?: number;
  failed?: number;
  skipped?: number;
  test_run?: string;
  pass_rate?: number;
}

export interface ReportStakeholderCharts {
  pie_breakdown?: Array<{ label: string; value: number; color?: string }>;
  pie_chart_src?: string;
  trend_points?: ReportTrendPoint[];
  trend_chart_src?: string;
}

export type ReportRecommendation = 'approved' | 'approved_with_minor_issues' | 'not_approved';

export interface ReportStakeholderRelease {
  conclusion?: string;
  recommendation?: ReportRecommendation;
  recommendation_label?: string;
}

export interface ReportStakeholderPayload {
  meta?: ReportStakeholderMeta;
  header?: ReportStakeholderHeader;
  summary?: ReportStakeholderSummary;
  status_breakdown?: ReportStatusBreakdownRow[];
  charts?: ReportStakeholderCharts;
  top_failed?: ReportTopFailedRow[];
  test_case_executions?: ReportTestCaseExecutionRow[];
  failed_details?: ReportFailedDetailRow[];
  test_runs_overview?: ReportTestRunOverviewRow[];
  recurring_bugs?: ReportRecurringBugRow[];
  has_linked_bugs?: boolean;
  release?: ReportStakeholderRelease;
  title?: string;
  description?: string | null;
  project?: { name?: string; id?: number };
  generated_by?: string;
  generated_at?: string;
}
