import React from 'react';
import { STEP_STATUS_LABELS, StepDisplayStatus, StepView } from './aiRunnerViewModel';
import { cardClass, cardSubtitleClass, cardTitleClass } from './aiRunnerStyles';

const BADGE_CLASSES: Record<StepDisplayStatus, string> = {
  passed: 'border-green-300 bg-green-50 text-green-700 dark:border-green-700/60 dark:bg-green-900/30 dark:text-green-400',
  failed: 'border-red-300 bg-red-50 text-red-700 dark:border-red-700/60 dark:bg-red-900/30 dark:text-red-400',
  error: 'border-orange-300 bg-orange-50 text-orange-700 dark:border-orange-700/60 dark:bg-orange-900/30 dark:text-orange-400',
  running: 'border-cyan-300 bg-cyan-50 text-cyan-700 dark:border-cyan-700/60 dark:bg-cyan-900/30 dark:text-cyan-300',
  not_run: 'border-slate-300 bg-slate-100 text-slate-600 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-400',
  info: 'border-slate-300 bg-slate-100 text-slate-600 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-300',
};

function StepRow({ step, index }: { step: StepView; index: number }) {
  const number = index + 1;
  return (
    <li data-mipqa={`ai-execute-step-${number}`} className="flex items-start gap-3 py-3 first:pt-0 last:pb-0">
      <span data-mipqa={`ai-execute-step-${number}-number`} aria-hidden="true" className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-slate-300 text-xs font-semibold text-slate-600 dark:border-slate-600 dark:text-slate-300">{number}</span>
      <div className="min-w-0 flex-1">
        <p className="break-words text-sm font-semibold text-slate-900 dark:text-white">{step.title}</p>
        {step.detail && <p className="mt-0.5 break-words text-xs text-slate-500 dark:text-slate-400">{step.detail}</p>}
      </div>
      <span data-mipqa={`ai-execute-step-${number}-status-badge`} className={`shrink-0 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${BADGE_CLASSES[step.status]}`}>
        {STEP_STATUS_LABELS[step.status]}
      </span>
    </li>
  );
}

const StepsCard: React.FC<{ title: string; steps: StepView[]; emptyMessage: string }> = ({ title, steps, emptyMessage }) => (
  <section data-mipqa="ai-execute-steps-card" aria-labelledby="ai-execute-steps-title" className={cardClass}>
    <h2 id="ai-execute-steps-title" data-mipqa="ai-execute-steps-title" className={cardTitleClass}>{title}</h2>
    {steps.length === 0
      ? <p data-mipqa="ai-execute-empty-steps" className={`${cardSubtitleClass} mt-1`}>{emptyMessage}</p>
      : (
        <ol data-mipqa="ai-execute-steps-list" className="mt-4 divide-y divide-slate-200 dark:divide-slate-700">
          {steps.map((step, index) => <StepRow key={index} step={step} index={index} />)}
        </ol>
      )}
  </section>
);

export default StepsCard;
