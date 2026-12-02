import React from 'react';
import { format } from 'date-fns';
import { CreditCard as Edit2, Download, Eye, FileText, Trash2 } from 'lucide-react';
import { scheduledReportsApiService, type ScheduledReport } from '../../services/scheduledReportsApi';
import { REPORT_FORMAT_LABELS } from '../../services/reportFilterMapping';

interface ScheduledReportsTableProps {
  reports: ScheduledReport[];
  searchTerm: string;
  onView: (report: ScheduledReport) => void;
  onDownload: (report: ScheduledReport) => void;
  onEdit: (report: ScheduledReport) => void;
  onDelete: (report: ScheduledReport) => void;
  onStatusChange: (report: ScheduledReport, isActive: boolean) => void;
}

const HEADERS = ['TITLE', 'CREATED BY', 'FREQUENCY', 'TYPE OF REPORT', 'STATUS', 'ACTIONS'];

const ACTION_CLASS = 'p-2 text-slate-600 dark:text-gray-400 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg transition-colors';

function matchesSearch(report: ScheduledReport, searchTerm: string): boolean {
  const term = searchTerm.toLowerCase();
  return (
    !term ||
    report.title.toLowerCase().includes(term) ||
    report.createdBy.toLowerCase().includes(term) ||
    scheduledReportsApiService.getReportTemplateLabel(report.reportTemplate).toLowerCase().includes(term)
  );
}

const EmptyState: React.FC<{ searchTerm: string }> = ({ searchTerm }) => (
  <div className="text-center py-12 text-slate-600 dark:text-gray-400">
    <FileText className="w-12 h-12 mx-auto mb-4 opacity-50" />
    <p className="text-lg font-medium">No scheduled reports found</p>
    <p className="text-sm">{searchTerm ? `No reports found matching "${searchTerm}".` : 'No scheduled reports have been created yet.'}</p>
  </div>
);

const ReportRow: React.FC<Omit<ScheduledReportsTableProps, 'reports' | 'searchTerm'> & { report: ScheduledReport }> = ({
  report,
  onView,
  onDownload,
  onEdit,
  onDelete,
  onStatusChange,
}) => (
  <tr data-mipqa={`report-row-${report.id}`} className="hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors">
    <td className="py-4 px-6">
      <button data-mipqa={`report-view-title-btn-${report.id}`} onClick={() => onView(report)} className="text-left w-full">
        <div className="text-sm font-medium text-slate-900 dark:text-white hover:text-cyan-600 dark:hover:text-cyan-400 transition-colors">{report.title}</div>
        {report.description && <div className="text-xs text-slate-600 dark:text-gray-400 mt-1">{report.description}</div>}
      </button>
    </td>
    <td className="py-4 px-6">
      <div className="text-sm text-slate-900 dark:text-white">{report.createdBy}</div>
      <div className="text-sm text-slate-600 dark:text-gray-400">{format(report.createdAt, 'MMM dd, yyyy')}</div>
    </td>
    <td className="py-4 px-6">
      <div className="flex flex-col gap-1">
        <span className="text-sm text-slate-900 dark:text-white">{scheduledReportsApiService.getFrequencyLabel(report.frequency)}</span>
        {report.dayToSend && (
          <span className="text-xs text-slate-600 dark:text-gray-400">on {scheduledReportsApiService.getDayLabel(report.dayToSend)}</span>
        )}
      </div>
    </td>
    <td className="py-4 px-6">
      <div className="text-sm text-slate-900 dark:text-white">{scheduledReportsApiService.getReportTemplateLabel(report.reportTemplate)}</div>
      <div className="text-xs text-slate-600 dark:text-gray-400">{REPORT_FORMAT_LABELS[report.reportFormat]}</div>
    </td>
    <td className="py-4 px-6">
      <select
        data-mipqa={`report-status-select-${report.id}`}
        value={report.isActive ? 'active' : 'inactive'}
        onChange={(e) => onStatusChange(report, e.target.value === 'active')}
        className="px-3 py-1.5 bg-slate-100 dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-lg text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-cyan-400"
      >
        <option value="active">Active</option>
        <option value="inactive">Inactive</option>
      </select>
    </td>
    <td className="py-4 px-6">
      <div className="flex items-center gap-2">
        <button data-mipqa={`report-view-btn-${report.id}`} className={`${ACTION_CLASS} hover:text-green-400`} onClick={() => onView(report)} title="Preview report">
          <Eye className="w-4 h-4" />
        </button>
        <button data-mipqa={`report-download-btn-${report.id}`} className={`${ACTION_CLASS} hover:text-cyan-400`} onClick={() => onDownload(report)} title={`Download (${REPORT_FORMAT_LABELS[report.reportFormat]})`}>
          <Download className="w-4 h-4" />
        </button>
        <button data-mipqa={`report-edit-btn-${report.id}`} className={`${ACTION_CLASS} hover:text-cyan-400`} onClick={() => onEdit(report)} title="Edit report">
          <Edit2 className="w-4 h-4" />
        </button>
        <button data-mipqa={`report-delete-btn-${report.id}`} className={`${ACTION_CLASS} hover:text-red-400`} onClick={() => onDelete(report)} title="Delete report">
          <Trash2 className="w-4 h-4" />
        </button>
      </div>
    </td>
  </tr>
);

const ScheduledReportsTable: React.FC<ScheduledReportsTableProps> = ({ reports, searchTerm, ...actions }) => {
  const visibleReports = reports.filter((report) => matchesSearch(report, searchTerm));

  return (
    <div className="overflow-x-auto">
      <table className="w-full">
        <thead className="bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-700">
          <tr>
            {HEADERS.map((header) => (
              <th key={header} className="text-left py-3 px-6 text-sm font-medium text-slate-600 dark:text-gray-400 uppercase tracking-wider">
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
          {visibleReports.map((report) => (
            <ReportRow key={report.id} report={report} {...actions} />
          ))}
        </tbody>
      </table>
      {visibleReports.length === 0 && <EmptyState searchTerm={searchTerm} />}
    </div>
  );
};

export default ScheduledReportsTable;
