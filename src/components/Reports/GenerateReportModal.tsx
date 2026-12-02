import React, { useMemo } from 'react';
import ReportConfigModal from './config/ReportConfigModal';
import type { ReportTemplateKey } from '../../services/reportFilterMapping';
import { createDefaultReportConfig, type ReportConfigValues } from '../../services/scheduledReportPayloadBuilder';

interface GenerateReportModalProps {
  isOpen: boolean;
  projectId: string;
  preset: ReportTemplateKey;
  currentUserEmail?: string;
  onClose: () => void;
  onSubmit: (values: ReportConfigValues) => Promise<void>;
}

/** Single entry point to generate a report; the configuration is always saved as a scheduled report. */
const GenerateReportModal: React.FC<GenerateReportModalProps> = ({ isOpen, projectId, preset, currentUserEmail, onClose, onSubmit }) => {
  const initialValues = useMemo(
    () => ({ ...createDefaultReportConfig(projectId, preset), recipientEmails: currentUserEmail ? [currentUserEmail] : [] }),
    [projectId, preset, currentUserEmail],
  );

  return (
    <ReportConfigModal
      isOpen={isOpen}
      title="Download Report"
      submitLabel="Generate Report"
      initialValues={initialValues}
      onClose={onClose}
      onSubmit={onSubmit}
    />
  );
};

export default GenerateReportModal;
