import { REPORT_FORMAT_TO_API, type ReportFileFormat } from './reportFilterMapping.ts';
import { buildReportSelectionAttributes, type ReportConfigValues } from './scheduledReportPayloadBuilder.ts';

/** Body of `POST /reports/generate` (one-off export, snake_case keys). */
export interface ReportGenerateBody {
  project_id: number;
  title: string;
  description?: string;
  report_template: number;
  report_format: number;
  specific_test_run_ids?: number[];
  test_run_creation_date?: number;
  test_case_filters: Record<string, number[]>;
  date_filters?: Record<string, { from: string; to: string }>;
  test_run_filters: Record<string, string>;
}

export function buildReportGenerateBody(values: ReportConfigValues, fileFormat: ReportFileFormat = values.format): ReportGenerateBody {
  const projectId = parseInt(values.projectId, 10);
  if (Number.isNaN(projectId) || projectId <= 0) {
    throw new Error('Invalid project id');
  }

  const selection = buildReportSelectionAttributes(values);
  const body: ReportGenerateBody = {
    project_id: projectId,
    title: values.title || 'Report',
    description: values.description || undefined,
    report_template: selection.reportTemplate as number,
    report_format: REPORT_FORMAT_TO_API[fileFormat],
    test_case_filters: selection.testCaseFilters as Record<string, number[]>,
    test_run_filters: selection.testRunFilters as Record<string, string>,
  };

  const ids = selection.specificTestRunIds as number[];
  if (ids.length > 0) body.specific_test_run_ids = ids;
  if (selection.testRunCreationDate !== null) body.test_run_creation_date = selection.testRunCreationDate as number;
  if (selection.dateFilters !== null) body.date_filters = selection.dateFilters as Record<string, { from: string; to: string }>;

  return body;
}
