import React from 'react';
import { BarChart, FileText, X } from 'lucide-react';
import Card from '../UI/Card';
import type { ReportTemplateKey } from '../../services/reportFilterMapping';

interface ReportTemplateCardsProps {
  onSelect: (template: ReportTemplateKey) => void;
  onClose: () => void;
}

interface TemplateCardProps {
  dataMipqa: string;
  title: string;
  description: string;
  icon: React.ReactNode;
  accent: string;
  onClick: () => void;
}

const TemplateCard: React.FC<TemplateCardProps> = ({ dataMipqa, title, description, icon, accent, onClick }) => (
  <Card data-mipqa={dataMipqa} className={`p-6 cursor-pointer transition-all duration-200 ${accent}`} onClick={onClick}>
    <div className="flex items-start space-x-4">
      {icon}
      <div>
        <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-1">{title}</h3>
        <p className="text-sm text-slate-600 dark:text-gray-400">{description}</p>
      </div>
    </div>
  </Card>
);

const ReportTemplateCards: React.FC<ReportTemplateCardsProps> = ({ onSelect, onClose }) => (
  <div className="space-y-6">
    <div className="flex items-center justify-between">
      <h2 className="text-xl font-semibold text-slate-900 dark:text-white">Report Templates</h2>
      <button onClick={onClose} className="text-slate-600 dark:text-gray-400 hover:text-slate-900 dark:hover:text-white">
        <X className="w-5 h-5" />
      </button>
    </div>
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      <TemplateCard
        dataMipqa="report-template-single-test-run"
        title="Single Test Run Report"
        description="Results, trend, top failures and release recommendation for one test run."
        accent="hover:border-purple-500/50"
        icon={<div className="p-3 bg-purple-500/20 rounded-lg"><FileText className="w-6 h-6 text-purple-400" /></div>}
        onClick={() => onSelect('single_test_run')}
      />
      <TemplateCard
        dataMipqa="report-template-qa-consolidated"
        title="QA Consolidated Report"
        description="Overview of several test runs: pass rate trend, most failed test cases and release recommendation."
        accent="hover:border-cyan-500/50"
        icon={<div className="p-3 bg-cyan-500/20 rounded-lg"><BarChart className="w-6 h-6 text-cyan-400" /></div>}
        onClick={() => onSelect('qa_consolidated')}
      />
    </div>
  </div>
);

export default ReportTemplateCards;
