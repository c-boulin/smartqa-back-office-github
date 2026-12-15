import React from 'react';
import type { ReportRecommendation, ReportStakeholderRelease } from '../../../types/reportStakeholderPayload';
import { ReportSection } from './ReportPreviewLayout';

const BADGE_CLASSES: Record<ReportRecommendation, string> = {
  approved: 'bg-green-100 text-green-800 border-green-300 dark:bg-green-900/40 dark:text-green-300 dark:border-green-700',
  approved_with_minor_issues: 'bg-amber-100 text-amber-800 border-amber-300 dark:bg-amber-900/40 dark:text-amber-300 dark:border-amber-700',
  not_approved: 'bg-red-100 text-red-800 border-red-300 dark:bg-red-900/40 dark:text-red-300 dark:border-red-700',
};

export const ReportRecommendationBadge: React.FC<{ release?: ReportStakeholderRelease }> = ({ release }) => {
  const recommendation = release?.recommendation ?? 'not_approved';
  return (
    <span className={`inline-block px-3 py-1 rounded-full border text-sm font-semibold ${BADGE_CLASSES[recommendation]}`}>
      {release?.recommendation_label ?? 'Not Approved'}
    </span>
  );
};

const ReportReleaseBlock: React.FC<{ release?: ReportStakeholderRelease }> = ({ release }) => (
  <ReportSection title="Conclusion & Release Recommendation">
    <div className="flex flex-col md:flex-row md:items-center gap-4">
      <p className="flex-1 text-sm text-slate-700 dark:text-gray-200">{release?.conclusion ?? '—'}</p>
      <ReportRecommendationBadge release={release} />
    </div>
  </ReportSection>
);

export default ReportReleaseBlock;
