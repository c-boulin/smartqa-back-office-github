import React from 'react';
import type { ReportStakeholderSummary } from '../../../types/reportStakeholderPayload';
import { formatPercent } from './formatPercent';

interface ReportSummaryBoxProps {
  title: string;
  summary: ReportStakeholderSummary;
  showRuns?: boolean;
}

interface SummaryRowProps {
  label: string;
  value: React.ReactNode;
  tone?: string;
}

const SummaryRow: React.FC<SummaryRowProps> = ({ label, value, tone = 'text-slate-900 dark:text-white' }) => (
  <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-700 last:border-b-0">
    <span className="text-slate-600 dark:text-gray-300">{label}</span>
    <span className={`font-semibold tabular-nums ${tone}`}>{value}</span>
  </div>
);

const withPercent = (count?: number, pct?: number) => `${count ?? 0} (${formatPercent(pct)})`;

const ReportSummaryBox: React.FC<ReportSummaryBoxProps> = ({ title, summary, showRuns = false }) => (
  <div className="border border-slate-200 dark:border-slate-700 rounded-lg p-4 min-w-[240px] text-sm">
    <h4 className="font-semibold text-slate-800 dark:text-white mb-2">{title}</h4>
    {showRuns && <SummaryRow label="Total Test Runs" value={summary.total_test_runs ?? 0} />}
    <SummaryRow label="Total Test Cases" value={summary.total_test_cases ?? 0} />
    <SummaryRow label="Passed" value={withPercent(summary.passed, summary.passed_pct)} tone="text-green-600 dark:text-green-400" />
    <SummaryRow label="Failed" value={withPercent(summary.failed, summary.failed_pct)} tone="text-red-600 dark:text-red-400" />
    <SummaryRow label="Skipped" value={withPercent(summary.skipped, summary.skipped_pct)} tone="text-slate-500 dark:text-gray-400" />
    <SummaryRow label="Pass Rate" value={formatPercent(summary.pass_rate)} tone="text-blue-600 dark:text-blue-400" />
  </div>
);

export default ReportSummaryBox;
