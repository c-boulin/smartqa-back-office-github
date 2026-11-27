import React from 'react';
import { Layers } from 'lucide-react';
import { AiStepSequenceItem } from './aiTestCaseDraft';

const stepNumber = (index: number) => String(index + 1).padStart(2, '0');

const StepHeading = ({ index, shared }: { index: number; shared: boolean }) => (
  <h6 className="flex items-center gap-2 text-sm font-medium text-slate-900 dark:text-white">
    <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${shared ? 'bg-purple-500 text-white' : 'bg-cyan-500 text-slate-900'}`}>{stepNumber(index)}</span>
    Step {stepNumber(index)}
    {shared && <span data-mipqa="ai-detail-shared-step-pill" className="rounded-full bg-purple-100 px-2 py-0.5 text-xs font-medium text-purple-800 dark:bg-purple-500/20 dark:text-purple-300">Shared Step</span>}
  </h6>
);

const AiProposalStepSequence: React.FC<{ sequence: AiStepSequenceItem[] }> = ({ sequence }) => {
  if (!sequence.length) return <p className="text-sm text-slate-600 dark:text-slate-300">No steps provided.</p>;
  return (
    <ol data-mipqa="ai-detail-steps-list" className="space-y-3">
      {sequence.map((item, index) => item.kind === 'step' ? (
        <li key={index} data-mipqa="ai-detail-step" className="space-y-2 rounded-lg border border-slate-200 p-3 dark:border-slate-700">
          <StepHeading index={index} shared={false} />
          <p className="whitespace-pre-wrap break-words">{item.step}</p>
          {item.result?.trim() && <p className="whitespace-pre-wrap break-words text-slate-600 dark:text-slate-300"><span className="font-medium">Expected result: </span>{item.result}</p>}
        </li>
      ) : (
        <li key={index} data-mipqa="ai-detail-shared-step" className="space-y-3 rounded-lg border border-purple-300 bg-purple-50 p-3 dark:border-purple-500/40 dark:bg-purple-900/20">
          <StepHeading index={index} shared />
          <p data-mipqa="ai-detail-shared-step-title" className="flex items-center gap-2 break-words font-medium text-purple-900 dark:text-purple-200"><Layers className="h-4 w-4 shrink-0 text-purple-600 dark:text-purple-400" aria-hidden="true" />{item.title}</p>
          {item.steps.length ? item.steps.map((inner, innerIndex) => (
            <div key={innerIndex} data-mipqa="ai-detail-shared-inner-step" className="space-y-2 rounded border border-purple-300 bg-white/60 p-3 dark:border-purple-500/30 dark:bg-purple-900/20">
              <p className="text-xs font-medium text-purple-800 dark:text-purple-300">Shared Step {innerIndex + 1}</p>
              <div><p className="mb-1 text-xs text-purple-700 dark:text-purple-400">Step</p><p className="whitespace-pre-wrap break-words">{inner.step}</p></div>
              {inner.result?.trim() && <div><p className="mb-1 text-xs text-purple-700 dark:text-purple-400">Result</p><p className="whitespace-pre-wrap break-words text-slate-700 dark:text-slate-300">{inner.result}</p></div>}
            </div>
          )) : <p className="text-xs text-purple-700 dark:text-purple-400">This shared step has no steps.</p>}
        </li>
      ))}
    </ol>
  );
};

export default AiProposalStepSequence;
