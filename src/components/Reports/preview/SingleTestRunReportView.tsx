import React from 'react';
import type { ReportStakeholderPayload } from '../../../types/reportStakeholderPayload';
import { ReportSection } from './ReportPreviewLayout';
import ReportHeaderBlock from './ReportHeaderBlock';
import { ReportResultsPie, ReportTrendChart } from './ReportCharts';
import { FailedCasesTable, StatusSummaryTable, TestCaseExecutionsTable, TopFailedTable } from './ReportTables';
import ReportReleaseBlock from './ReportReleaseBlock';

const SingleTestRunReportView: React.FC<{ report: ReportStakeholderPayload }> = ({ report }) => {
  const header = report.header ?? {};
  const metaRows = [
    { label: 'Project', value: header.project_name },
    { label: 'Test Run', value: header.test_run_name },
    { label: 'Environment', value: header.environment },
    { label: 'Tester', value: header.tester },
    { label: 'Execution Date', value: header.execution_date },
    { label: 'Report Generated', value: header.report_generation_date },
  ];

  return (
    <div className="space-y-4">
      <ReportHeaderBlock report={report} heading="Single Test Run Report" metaRows={metaRows} summaryTitle="Summary" />
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        <ReportSection title="Test Results Distribution">
          <ReportResultsPie charts={report.charts} />
        </ReportSection>
        <ReportSection title="Execution Trend">
          <ReportTrendChart points={report.charts?.trend_points ?? []} isSingleRun />
        </ReportSection>
        <ReportSection title="Test Results Summary">
          <StatusSummaryTable rows={report.status_breakdown ?? []} />
        </ReportSection>
        <ReportSection title="Top 3 Failed Test Cases">
          <TopFailedTable rows={report.top_failed ?? []} isSingleRun />
        </ReportSection>
      </div>
      <ReportSection title="Test Case Executions">
        <TestCaseExecutionsTable rows={report.test_case_executions ?? []} />
      </ReportSection>
      <ReportSection title="Failed Test Cases Details">
        <FailedCasesTable rows={report.failed_details ?? []} showBugId={Boolean(report.has_linked_bugs)} />
      </ReportSection>
      <ReportReleaseBlock release={report.release} />
    </div>
  );
};

export default SingleTestRunReportView;
