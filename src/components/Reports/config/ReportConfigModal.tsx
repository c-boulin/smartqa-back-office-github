import React, { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import Modal from '../../UI/Modal';
import ReportConfigForm from './ReportConfigForm';
import { validateReportConfig, type ReportConfigValues } from '../../../services/scheduledReportPayloadBuilder';

interface ReportConfigModalProps {
  isOpen: boolean;
  title: string;
  submitLabel: string;
  initialValues: ReportConfigValues;
  onClose: () => void;
  onSubmit: (values: ReportConfigValues) => Promise<void>;
}

/** Modal wrapper around ReportConfigForm: owns the draft values, validation and submit state. */
const ReportConfigModal: React.FC<ReportConfigModalProps> = ({ isOpen, title, submitLabel, initialValues, onClose, onSubmit }) => {
  const [values, setValues] = useState(initialValues);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) setValues(initialValues);
  }, [isOpen, initialValues]);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const error = validateReportConfig(values);
    if (error) {
      toast.error(error);
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit(values);
    } catch {
      // The caller already reported the failure; keep the modal open for corrections.
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={title} size="md" contentClassName="no-scrollbar overflow-x-hidden themed-scrollbars">
      <form onSubmit={handleSubmit}>
        <ReportConfigForm values={values} onChange={setValues} disabled={submitting} />
        <div className="flex justify-between gap-3 pt-4 border-t border-slate-200 dark:border-slate-700">
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="px-5 py-2 rounded-lg border border-slate-300 dark:border-slate-600 text-sm font-medium text-slate-800 dark:text-gray-200 hover:bg-slate-100 dark:hover:bg-slate-700"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="px-6 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-sm font-semibold text-white shadow disabled:opacity-50"
          >
            {submitting ? 'Generating...' : submitLabel}
          </button>
        </div>
      </form>
    </Modal>
  );
};

export default ReportConfigModal;
