import React, { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { ArrowLeft, FileSpreadsheet, FileText, Loader, Pencil, Share2 } from 'lucide-react';
import Button from '../../UI/Button';
import ShareModal from '../ShareModal';
import SingleTestRunReportView from './SingleTestRunReportView';
import ConsolidatedReportView from './ConsolidatedReportView';
import { scheduledReportsApiService, type ScheduledReport } from '../../../services/scheduledReportsApi';
import { downloadScheduledReport, fetchScheduledReportBlob } from '../../../services/reportExportService';
import { reportEmailService } from '../../../services/reportEmailService';
import type { ReportFileFormat } from '../../../services/reportFilterMapping';
import type { ReportStakeholderPayload } from '../../../types/reportStakeholderPayload';

interface ReportPreviewProps {
  report: ScheduledReport;
  onBack: () => void;
  onEdit: (report: ScheduledReport) => void;
}

const errorMessage = (error: unknown, fallback: string) => (error instanceof Error ? error.message : fallback);

function usePreviewPayload(reportId: string, version: Date) {
  const [payload, setPayload] = useState<ReportStakeholderPayload | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    scheduledReportsApiService
      .getPreview(reportId)
      .then((data) => !cancelled && setPayload(data))
      .catch((error) => !cancelled && toast.error(errorMessage(error, 'Failed to load report preview')))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [reportId, version]);

  return { payload, loading };
}

/** In-browser rendering of a scheduled report, fed by the same payload as the PDF / Excel files. */
const ReportPreview: React.FC<ReportPreviewProps> = ({ report, onBack, onEdit }) => {
  const { payload, loading } = usePreviewPayload(report.id, report.updatedAt);
  const [downloading, setDownloading] = useState<ReportFileFormat | null>(null);
  const [isShareOpen, setIsShareOpen] = useState(false);
  const [isSharing, setIsSharing] = useState(false);

  const handleDownload = async (format: ReportFileFormat) => {
    setDownloading(format);
    try {
      await downloadScheduledReport(report.id, format);
    } catch (error) {
      toast.error(errorMessage(error, 'Failed to download report'));
    } finally {
      setDownloading(null);
    }
  };

  const handleShare = useCallback(
    async (emails: string[], message: string, format: ReportFileFormat) => {
      setIsSharing(true);
      try {
        const { blob } = await fetchScheduledReportBlob(report.id, format);
        const projectName = payload?.project?.name ?? '';
        const reportType = scheduledReportsApiService.getReportTemplateLabel(report.reportTemplate);
        await reportEmailService.sendReportEmail(emails, report.title, reportType, projectName, message, blob, format);
        toast.success('Report sent');
        setIsShareOpen(false);
      } catch (error) {
        toast.error(errorMessage(error, 'Failed to send report'));
      } finally {
        setIsSharing(false);
      }
    },
    [payload, report],
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button type="button" onClick={onBack} className="flex items-center text-sm text-slate-600 dark:text-gray-300 hover:text-slate-900 dark:hover:text-white">
          <ArrowLeft className="w-4 h-4 mr-1" /> Back to reports
        </button>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" icon={FileText} onClick={() => handleDownload('pdf')} disabled={downloading !== null}>
            {downloading === 'pdf' ? 'Downloading...' : 'Download PDF'}
          </Button>
          <Button variant="secondary" icon={FileSpreadsheet} onClick={() => handleDownload('xlsx')} disabled={downloading !== null}>
            {downloading === 'xlsx' ? 'Downloading...' : 'Download Excel'}
          </Button>
          <Button variant="secondary" icon={Share2} onClick={() => setIsShareOpen(true)}>
            Share
          </Button>
          <Button icon={Pencil} onClick={() => onEdit(report)}>
            Edit
          </Button>
        </div>
      </div>

      {loading && (
        <div className="flex items-center justify-center py-16 text-slate-500 dark:text-gray-400">
          <Loader className="w-5 h-5 mr-2 animate-spin" /> Generating preview...
        </div>
      )}
      {!loading && payload && (payload.meta?.template === 'single_test_run'
        ? <SingleTestRunReportView report={payload} />
        : <ConsolidatedReportView report={payload} />)}
      {payload?.meta?.confidential && <p className="text-xs text-center text-slate-400">Confidential</p>}

      <ShareModal
        isOpen={isShareOpen}
        onClose={() => setIsShareOpen(false)}
        onSendEmail={handleShare}
        reportTitle={report.title}
        reportType={scheduledReportsApiService.getReportTemplateLabel(report.reportTemplate)}
        projectName={payload?.project?.name ?? ''}
        isSubmitting={isSharing}
      />
    </div>
  );
};

export default ReportPreview;
