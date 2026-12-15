import React from 'react';
import type {
  ReportFailedDetailRow,
  ReportRecurringBugRow,
  ReportStatusBreakdownRow,
  ReportTestCaseExecutionRow,
  ReportTestRunOverviewRow,
  ReportTopFailedRow,
} from '../../../types/reportStakeholderPayload';
import { DataTable, type TableColumn } from './ReportPreviewLayout';
import { formatPercent } from './formatPercent';

const testCaseLabel = (row: { test_case_id?: string; test_case_name?: string }) => (
  <>
    <span className="text-slate-500 dark:text-gray-400 mr-1">{row.test_case_id}</span>
    {row.test_case_name}
  </>
);

export const StatusSummaryTable: React.FC<{ rows: ReportStatusBreakdownRow[] }> = ({ rows }) => {
  const columns: TableColumn<ReportStatusBreakdownRow>[] = [
    { header: 'Status', render: (row) => row.label },
    { header: 'Count', render: (row) => row.count ?? 0, numeric: true },
    { header: '%', render: (row) => formatPercent(row.percentage), numeric: true },
  ];
  return <DataTable columns={columns} rows={rows} emptyMessage="No results." />;
};

export const TopFailedTable: React.FC<{ rows: ReportTopFailedRow[]; isSingleRun: boolean }> = ({ rows, isSingleRun }) => {
  const singleColumns: TableColumn<ReportTopFailedRow>[] = [
    { header: 'Test Case', render: testCaseLabel },
    { header: 'Configuration', render: (row) => row.configuration ?? '—' },
    { header: 'Priority', render: (row) => row.priority ?? '—' },
    { header: 'Failed attempts', render: (row) => row.fail_count ?? 0, numeric: true },
  ];
  const consolidatedColumns: TableColumn<ReportTopFailedRow>[] = [
    { header: 'Test Case', render: testCaseLabel },
    { header: 'Configuration', render: (row) => row.configuration ?? '—' },
    { header: 'Fail Count', render: (row) => row.fail_count ?? 0, numeric: true },
    { header: 'Appeared In', render: (row) => (row.appeared_in ?? []).join(', ') },
    { header: 'Last Failed', render: (row) => row.last_failed ?? '—' },
    { header: 'Most Frequent Failure Reason', render: (row) => row.most_frequent_failure_reason || '—' },
  ];
  return <DataTable columns={isSingleRun ? singleColumns : consolidatedColumns} rows={rows} emptyMessage="No failed test cases." />;
};

export const TestCaseExecutionsTable: React.FC<{ rows: ReportTestCaseExecutionRow[] }> = ({ rows }) => {
  const columns: TableColumn<ReportTestCaseExecutionRow>[] = [
    { header: 'Test Run', render: (row) => row.test_run ?? '—' },
    { header: 'ID', render: (row) => row.test_case_id },
    { header: 'Test Case Name', render: (row) => row.test_case_name },
    { header: 'Configuration', render: (row) => row.configuration ?? '—' },
    {
      header: 'Status',
      render: (row) => {
        const status = row.status ?? '—';
        const tone =
          status === 'Failed'
            ? 'text-red-600 dark:text-red-400'
            : status === 'Passed'
              ? 'text-emerald-600 dark:text-emerald-400'
              : '';
        return <span className={tone ? `${tone} font-medium` : undefined}>{status}</span>;
      },
    },
    { header: 'Priority', render: (row) => row.priority ?? '—' },
  ];
  return <DataTable columns={columns} rows={rows} emptyMessage="No executions in scope." />;
};

export const FailedCasesTable: React.FC<{ rows: ReportFailedDetailRow[]; showBugId: boolean }> = ({ rows, showBugId }) => {
  const columns: TableColumn<ReportFailedDetailRow>[] = [
    { header: 'Test Run', render: (row) => row.test_run ?? '—' },
    { header: 'ID', render: (row) => row.test_case_id },
    { header: 'Test Case Name', render: (row) => row.test_case_name },
    { header: 'Configuration', render: (row) => row.configuration ?? '—' },
    { header: 'Priority', render: (row) => row.priority ?? '—' },
    { header: 'Status', render: (row) => <span className="text-red-600 dark:text-red-400 font-medium">{row.status}</span> },
    { header: 'Failure Comment', render: (row) => row.failure_comment || '—' },
  ];
  if (showBugId) {
    columns.push({ header: 'Bug ID', render: (row) => row.bug_id ?? '—' });
  }
  return <DataTable columns={columns} rows={rows} emptyMessage="No failed test cases." />;
};

export const RunsOverviewTable: React.FC<{ rows: ReportTestRunOverviewRow[] }> = ({ rows }) => {
  const columns: TableColumn<ReportTestRunOverviewRow>[] = [
    { header: 'Test Run', render: (row) => row.test_run },
    { header: 'Type', render: (row) => row.type || '—' },
    { header: 'Status', render: (row) => row.status },
    { header: 'Total TC', render: (row) => row.total_tc ?? 0, numeric: true },
    { header: 'Passed', render: (row) => row.passed ?? 0, numeric: true },
    { header: 'Failed', render: (row) => row.failed ?? 0, numeric: true },
    { header: 'Skipped', render: (row) => row.skipped ?? 0, numeric: true },
    { header: 'Pass Rate', render: (row) => formatPercent(row.pass_rate), numeric: true },
    { header: 'Start Date', render: (row) => row.start_date ?? '—' },
    { header: 'End Date', render: (row) => row.end_date ?? '—' },
  ];
  return <DataTable columns={columns} rows={rows} emptyMessage="No test runs match the filters." />;
};

export const RecurringBugsTable: React.FC<{ rows: ReportRecurringBugRow[] }> = ({ rows }) => {
  const columns: TableColumn<ReportRecurringBugRow>[] = [
    { header: 'Bug ID', render: (row) => row.bug_id },
    { header: 'Title', render: (row) => row.title },
    { header: 'Occurrences', render: (row) => row.occurrences ?? 0, numeric: true },
    { header: 'Affected Test Runs', render: (row) => row.affected_test_runs },
    { header: 'Status', render: (row) => row.status },
  ];
  return <DataTable columns={columns} rows={rows} emptyMessage="No recurring bugs." />;
};
