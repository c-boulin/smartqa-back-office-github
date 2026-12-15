import React, { useMemo } from 'react';
import ReportConfigModal from './config/ReportConfigModal';
import type { ScheduledReport } from '../../services/scheduledReportsApi';
import {
  createDefaultReportConfig,
  reportConfigFromStored,
  type ReportConfigValues,
} from '../../services/scheduledReportPayloadBuilder';

interface UpdateScheduledReportModalProps {
  isOpen: boolean;
  report: ScheduledReport | null;
  onClose: () => void;
  onSubmit: (id: string, values: ReportConfigValues) => Promise<void>;
}

const UpdateScheduledReportModal: React.FC<UpdateScheduledReportModalProps> = ({ isOpen, report, onClose, onSubmit }) => {
  const initialValues = useMemo(
    () => (report ? reportConfigFromStored(report) : createDefaultReportConfig('')),
    [report],
  );

  if (!report) return null;

  return (
    <ReportConfigModal
      isOpen={isOpen}
      title="Edit Report"
      submitLabel="Save"
      initialValues={initialValues}
      onClose={onClose}
      onSubmit={(values) => onSubmit(report.id, values)}
    />
  );
};

export default UpdateScheduledReportModal;
