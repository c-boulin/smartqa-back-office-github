import React from 'react';
import type { ReportStakeholderPayload } from '../../../types/reportStakeholderPayload';
import { ReportMetaList } from './ReportPreviewLayout';
import ReportSummaryBox from './ReportSummaryBox';

interface ReportHeaderBlockProps {
  report: ReportStakeholderPayload;
  heading: string;
  metaRows: Array<{ label: string; value?: string | null }>;
  summaryTitle: string;
  showRuns?: boolean;
}

/** Title, report metadata and the summary box, as on the first page of the PDF. */
const ReportHeaderBlock: React.FC<ReportHeaderBlockProps> = ({ report, heading, metaRows, summaryTitle, showRuns }) => (
  <section className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-5">
    <div className="flex flex-col lg:flex-row gap-6 justify-between">
      <div className="space-y-3">
        <div>
          <p className="text-xs uppercase tracking-wide text-slate-500 dark:text-gray-400">{heading}</p>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white">{report.title}</h2>
          {report.description && <p className="text-sm text-slate-600 dark:text-gray-300 mt-1">{report.description}</p>}
        </div>
        <ReportMetaList rows={metaRows} />
      </div>
      <ReportSummaryBox title={summaryTitle} summary={report.summary ?? {}} showRuns={showRuns} />
    </div>
  </section>
);

export default ReportHeaderBlock;
