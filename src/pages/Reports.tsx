import React, { useCallback, useEffect, useState } from 'react';
import { Loader, Plus, Search, X } from 'lucide-react';
import { useLocation } from 'react-router-dom';
import toast from 'react-hot-toast';
import PageBreadcrumb from '../components/UI/PageBreadcrumb';
import Card from '../components/UI/Card';
import Button from '../components/UI/Button';
import ConfirmDialog from '../components/UI/ConfirmDialog';
import GenerateReportModal from '../components/Reports/GenerateReportModal';
import UpdateScheduledReportModal from '../components/Reports/UpdateScheduledReportModal';
import ReportTemplateCards from '../components/Reports/ReportTemplateCards';
import ScheduledReportsTable from '../components/Reports/ScheduledReportsTable';
import ReportPreview from '../components/Reports/preview/ReportPreview';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { useScheduledReports } from '../hooks/useScheduledReports';
import { useRestoreLastProject } from '../hooks/useRestoreLastProject';
import { downloadScheduledReport } from '../services/reportExportService';
import type { ScheduledReport } from '../services/scheduledReportsApi';
import type { ReportTemplateKey } from '../services/reportFilterMapping';
import {
  buildScheduledReportAttributes,
  buildScheduledReportPayload,
  type ReportConfigValues,
} from '../services/scheduledReportPayloadBuilder';

const IntroductionPanel: React.FC<{ onClose: () => void }> = ({ onClose }) => (
  <Card className="relative overflow-hidden border-cyan-500/30">
    <div className="absolute inset-0 bg-gradient-to-r from-cyan-500/5 to-blue-500/5" />
    <div className="relative p-6">
      <button data-mipqa="reports-intro-close-btn" onClick={onClose} className="absolute top-4 right-4 text-slate-600 dark:text-gray-400 hover:text-slate-900 dark:hover:text-white transition-colors">
        <X className="w-5 h-5" />
      </button>
      <div className="pr-8">
        <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-3">Introducing Reports</h2>
        <p className="text-slate-700 dark:text-gray-300 text-base">
          Generate, preview, schedule and share Single Test Run and QA Consolidated reports in a few clicks.
        </p>
      </div>
    </div>
  </Card>
);

const SearchInput: React.FC<{ value: string; onChange: (value: string) => void }> = ({ value, onChange }) => (
  <div className="relative">
    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-600 dark:text-gray-400 w-4 h-4" />
    <input
      data-mipqa="reports-search-input"
      type="text"
      placeholder="Search reports..."
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="w-full pl-10 pr-4 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:border-transparent"
    />
    {value && (
      <button onClick={() => onChange('')} className="absolute right-3 top-1/2 transform -translate-y-1/2 text-slate-600 dark:text-gray-400 hover:text-slate-900 dark:hover:text-white">
        <X className="w-4 h-4" />
      </button>
    )}
  </div>
);

const Reports: React.FC = () => {
  const { getSelectedProject } = useApp();
  const { state: authState } = useAuth();
  const selectedProject = getSelectedProject();
  const location = useLocation();

  useRestoreLastProject();
  const { scheduledReports, loading, createScheduledReport, updateScheduledReport, deleteScheduledReport } =
    useScheduledReports(selectedProject?.id);

  const [searchTerm, setSearchTerm] = useState('');
  const [generatePreset, setGeneratePreset] = useState<ReportTemplateKey | null>(null);
  const [editedReport, setEditedReport] = useState<ScheduledReport | null>(null);
  const [reportIdToDelete, setReportIdToDelete] = useState<string | null>(null);
  const [previewReportId, setPreviewReportId] = useState<string | null>(null);
  const [showTemplates, setShowTemplates] = useState(true);
  const [showIntroduction, setShowIntroduction] = useState(true);

  const previewReport = scheduledReports.find((report) => report.id === previewReportId) ?? null;

  useEffect(() => {
    if (location.pathname === '/reports' && location.state?.resetView !== false) {
      setPreviewReportId(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- location.pathname and location.state?.resetView are tracked via location.key
  }, [location.key]);

  const openGenerateModal = (preset: ReportTemplateKey) => {
    if (!selectedProject) {
      toast.error('Please select a project first');
      return;
    }
    setGeneratePreset(preset);
  };

  const handleGenerate = useCallback(
    async (values: ReportConfigValues) => {
      if (!authState.user) {
        toast.error('You must be logged in to generate a report');
        return;
      }
      const created = await createScheduledReport(buildScheduledReportPayload(values, authState.user.id));
      setGeneratePreset(null);
      setPreviewReportId(created.id);
    },
    [authState.user, createScheduledReport],
  );

  const handleUpdate = useCallback(
    async (id: string, values: ReportConfigValues) => {
      await updateScheduledReport(id, buildScheduledReportAttributes(values));
      setEditedReport(null);
    },
    [updateScheduledReport],
  );

  const handleStatusChange = useCallback(
    (report: ScheduledReport, isActive: boolean) => {
      updateScheduledReport(report.id, { isActive }).catch(() => undefined);
    },
    [updateScheduledReport],
  );

  const handleDownload = useCallback((report: ScheduledReport) => {
    downloadScheduledReport(report.id).catch((error) =>
      toast.error(error instanceof Error ? error.message : 'Failed to download report'),
    );
  }, []);

  const handleConfirmDelete = useCallback(async () => {
    if (!reportIdToDelete) return;
    await deleteScheduledReport(reportIdToDelete).catch(() => undefined);
    setReportIdToDelete(null);
  }, [reportIdToDelete, deleteScheduledReport]);

  const modals = (
    <>
      <GenerateReportModal
        isOpen={generatePreset !== null}
        projectId={selectedProject?.id ?? ''}
        preset={generatePreset ?? 'qa_consolidated'}
        currentUserEmail={authState.user?.email}
        onClose={() => setGeneratePreset(null)}
        onSubmit={handleGenerate}
      />
      <UpdateScheduledReportModal isOpen={editedReport !== null} report={editedReport} onClose={() => setEditedReport(null)} onSubmit={handleUpdate} />
      <ConfirmDialog
        isOpen={reportIdToDelete !== null}
        onClose={() => setReportIdToDelete(null)}
        onConfirm={handleConfirmDelete}
        title="Delete Scheduled Report"
        message="Are you sure you want to delete this scheduled report? This action is irreversible."
        confirmText="Delete"
        variant="danger"
      />
    </>
  );

  if (previewReport) {
    return (
      <>
        <ReportPreview report={previewReport} onBack={() => setPreviewReportId(null)} onEdit={setEditedReport} />
        {modals}
      </>
    );
  }

  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <PageBreadcrumb currentPage="Reports" />
        <div className="flex items-center justify-between">
          <div>
            <h1 data-mipqa="reports-title" className="text-2xl font-bold text-slate-900 dark:text-white">Reports</h1>
            <p className="text-slate-600 dark:text-gray-400">Generate and manage test reports</p>
          </div>
          <Button data-mipqa="create-report-button" onClick={() => openGenerateModal('qa_consolidated')} className="bg-cyan-600 hover:bg-cyan-700">
            <Plus className="w-4 h-4 mr-2" />
            Generate Report
          </Button>
        </div>
      </div>

      {showIntroduction && <IntroductionPanel onClose={() => setShowIntroduction(false)} />}
      <SearchInput value={searchTerm} onChange={setSearchTerm} />
      {showTemplates && <ReportTemplateCards onSelect={openGenerateModal} onClose={() => setShowTemplates(false)} />}

      <Card className="overflow-hidden">
        {loading && scheduledReports.length === 0 ? (
          <div className="flex items-center justify-center py-12">
            <Loader className="w-8 h-8 text-cyan-400 animate-spin" />
          </div>
        ) : (
          <ScheduledReportsTable
            reports={scheduledReports}
            searchTerm={searchTerm}
            onView={(report) => setPreviewReportId(report.id)}
            onDownload={handleDownload}
            onEdit={setEditedReport}
            onDelete={(report) => setReportIdToDelete(report.id)}
            onStatusChange={handleStatusChange}
          />
        )}
      </Card>

      {modals}
    </div>
  );
};

export default Reports;
