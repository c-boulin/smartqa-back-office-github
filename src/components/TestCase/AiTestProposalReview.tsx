import React, { useEffect, useRef, useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { CheckCircle2, Info, Pencil, Sparkles, X } from 'lucide-react';
import { AiCommitCounts, AiCommitOptions, AiTestCaseOverride, AiTestProposal } from '../../services/aiTestProposal';
import { AiCommitResult } from '../../services/aiTestGenerationApi';
import { AiFolderOption, aiPriorityLabel, aiPriorityValue, buildAiStepSequence, pluralize, stepsAndResultsLabel } from './aiTestCaseDraft';
import AiProposalStepSequence from './AiProposalStepSequence';
import AiTestCaseEditForm from './AiTestCaseEditForm';

interface Props {
  proposal: AiTestProposal;
  initialAddedIds: string[];
  sentPrompt: string;
  commit: (ids: string[], signal: AbortSignal, options?: AiCommitOptions) => Promise<AiCommitResult>;
  onCommitted: (counts: AiCommitCounts, folderName: string | null) => void;
  onStartOver: () => void;
  folderOptions: AiFolderOption[];
  targetFolderId: string;
  onTargetFolderChange: (folderId: string) => void;
  onTargetFolderMissing: () => void;
}

type AiProposedTestCase = AiTestProposal['testCases'][number];
type InsertionOutcome = { kind: 'conflict' } | { kind: 'missingFolder' } | ({ kind: 'committed' } & AiCommitResult);

const MISSING_FOLDER_MESSAGE = 'The selected folder no longer exists. Please choose another destination.';
const hasStatus = (error: unknown, status: number) => typeof error === 'object' && error !== null && 'status' in error && error.status === status;
const union = (current: string[], incoming: string[]) => Array.from(new Set([...current, ...incoming]));

const PRIORITY_COLORS: Record<string, string> = {
  Critical: 'bg-red-100 text-red-800 dark:bg-red-500/15 dark:text-red-300',
  High: 'bg-orange-100 text-orange-800 dark:bg-orange-500/15 dark:text-orange-300',
  Medium: 'bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300',
  Low: 'bg-green-100 text-green-800 dark:bg-green-500/15 dark:text-green-300',
};

const PriorityBadge = ({ priority }: { priority: string | number | null | undefined }) => {
  const label = aiPriorityLabel(priority);
  return <span data-mipqa="ai-priority-badge" className={`inline-flex rounded-full px-2 py-1 text-xs font-medium ${PRIORITY_COLORS[label]}`}>{label}</span>;
};

const originalValues = (item: AiProposedTestCase): AiTestCaseOverride => ({
  title: item.title,
  description: item.description ?? '',
  priority: aiPriorityValue(item.priority),
  tags: item.tags ?? [],
});

const AiTestProposalReview: React.FC<Props> = ({ proposal, initialAddedIds, sentPrompt, commit, onCommitted, onStartOver, folderOptions, targetFolderId, onTargetFolderChange, onTargetFolderMissing }) => {
  const [addedIds, setAddedIds] = useState<string[]>(initialAddedIds);
  const [viewId, setViewId] = useState<string | null>(null);
  const [folderError, setFolderError] = useState(false);
  const [overrides, setOverrides] = useState<Record<string, AiTestCaseOverride>>({});
  const [editingId, setEditingId] = useState<string | null>(null);
  const lockedRef = useRef(false);
  const committedKey = initialAddedIds.join('\u0000');
  useEffect(() => {
    const committed = committedKey ? committedKey.split('\u0000') : [];
    if (committed.length) setAddedIds(previous => committed.every(id => previous.includes(id)) ? previous : union(previous, committed));
  }, [committedKey]);
  const remainingIds = proposal.testCases.filter(item => !addedIds.includes(item.tempId)).map(item => item.tempId);
  const allAdded = proposal.testCases.length > 0 && !remainingIds.length;
  const viewed = proposal.testCases.find(item => item.tempId === viewId);
  const valuesOf = (item: AiProposedTestCase) => overrides[item.tempId] ?? originalValues(item);
  const viewedValues = viewed ? valuesOf(viewed) : null;
  const sharedSteps = proposal.sharedSteps;
  const testCaseCount = proposal.testCases.length;
  const insertion = useMutation({
    retry: false,
    mutationFn: async ({ ids, folderId, edits }: { ids: string[]; folderId: string; edits: Record<string, AiTestCaseOverride> }): Promise<InsertionOutcome> => {
      try {
        return { kind: 'committed', ...await commit(ids, new AbortController().signal, { targetFolderId: folderId, overrides: edits }) };
      } catch (error) {
        if (hasStatus(error, 409)) return { kind: 'conflict' };
        if (folderId && hasStatus(error, 422)) return { kind: 'missingFolder' };
        throw error;
      }
    },
    onSuccess: (outcome, { ids, folderId }) => {
      lockedRef.current = false;
      if (outcome.kind === 'missingFolder') {
        setFolderError(true);
        onTargetFolderChange('');
        onTargetFolderMissing();
        return;
      }
      if (outcome.kind === 'conflict') { setAddedIds(previous => union(previous, ids)); return; }
      setAddedIds(previous => union(previous, outcome.committedTestCaseTempIds.length ? outcome.committedTestCaseTempIds : ids));
      onCommitted(outcome.counts, folderOptions.find(option => option.id === folderId)?.name ?? null);
    },
    onError: () => { lockedRef.current = false; },
  });
  const add = (ids: string[]) => {
    const pending = ids.filter(id => remainingIds.includes(id));
    if (lockedRef.current || !pending.length) return;
    lockedRef.current = true;
    setFolderError(false);
    insertion.mutate({ ids: pending, folderId: targetFolderId, edits: overrides });
  };
  const aiFolderNames = proposal.folders.map(folder => folder.name).join(', ');

  return (
    <section data-mipqa="ai-proposal-review" className="flex min-h-0 flex-1 flex-col">
      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto lg:flex-row">
        <div className="min-w-0 flex-1 space-y-8 p-6 sm:p-8">
          <div className="flex justify-end"><p data-mipqa="ai-sent-prompt-bubble" className="max-w-[85%] whitespace-pre-wrap break-words rounded-lg bg-slate-200 px-5 py-4 text-sm leading-relaxed dark:bg-slate-700">{sentPrompt}</p></div>
          <div className="flex items-start gap-3 pt-4 text-sm leading-relaxed"><Sparkles className="mt-1 h-4 w-4 shrink-0 text-pink-600 dark:text-pink-400" /><p data-mipqa="ai-generated-summary">We have generated <strong>{pluralize(testCaseCount, 'Test Case')}</strong>{sharedSteps.length > 0 && <> and <strong>{pluralize(sharedSteps.length, 'Shared Step')}</strong></>} across {pluralize(testCaseCount, 'scenario')}. You can generate results once you have saved these test cases to your repository.</p></div>
          <div data-mipqa="ai-generated-testcases-heading" className="flex flex-wrap items-baseline gap-x-2 gap-y-1"><h3 className="text-base font-semibold leading-tight">Generated Test Cases ({testCaseCount})</h3><p className="text-sm text-slate-500 dark:text-slate-400">– The following are the Test Cases created for this scope.</p></div>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-4">
            <label htmlFor="ai-target-folder" data-mipqa="ai-target-folder-label" className="shrink-0 text-sm font-medium">Destination folder</label>
            <select id="ai-target-folder" data-mipqa="ai-target-folder-select" value={targetFolderId} disabled={insertion.isPending} onChange={event => { setFolderError(false); onTargetFolderChange(event.target.value); }} className="w-full min-w-0 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-cyan-600 focus:outline-none focus:ring-1 focus:ring-cyan-600 disabled:opacity-50 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 sm:max-w-sm">
              <option value="">New folder suggested by AI{aiFolderNames ? ` (${aiFolderNames})` : ''}</option>
              {folderOptions.map(option => <option key={option.id} value={option.id}>{option.label}</option>)}
            </select>
          </div>
          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-800">
            <table data-mipqa="ai-proposal-table" className="w-full text-left text-sm">
              <thead className="text-xs text-slate-500 dark:text-slate-400"><tr><th scope="col" className="px-4 py-4 font-medium">NAME</th><th scope="col" className="px-3 py-4 font-medium">PRIORITY</th><th scope="col" className="px-3 py-4"><span className="sr-only">Actions</span></th></tr></thead>
              <tbody>{proposal.testCases.map(item => {
                const added = addedIds.includes(item.tempId);
                const values = valuesOf(item);
                const editing = editingId === item.tempId && !added;
                return <React.Fragment key={item.tempId}><tr data-mipqa="ai-proposed-testcase-row" className={`border-t border-slate-200 dark:border-slate-700 ${viewId === item.tempId ? 'bg-cyan-50 dark:bg-cyan-900/25' : ''}`}>
                  <td className="min-w-32 break-words px-4 py-4 font-medium">{values.title}</td>
                  <td className="px-3 py-4"><PriorityBadge priority={values.priority} /></td>
                  <td className="px-3 py-4"><div className="flex justify-end gap-4"><button type="button" data-mipqa="ai-testcase-view-button" aria-label={`View ${values.title}`} aria-expanded={viewId === item.tempId} aria-controls="ai-testcase-detail" onClick={() => setViewId(item.tempId)} className="rounded px-1 py-1 text-xs hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-500">View</button><button type="button" data-mipqa="ai-testcase-edit-button" aria-label={`Edit ${values.title}`} aria-expanded={editing} aria-controls={`ai-edit-${item.tempId}`} disabled={added || insertion.isPending} onClick={() => setEditingId(editing ? null : item.tempId)} className="inline-flex items-center gap-1 rounded px-1 py-1 text-xs hover:underline disabled:opacity-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-500"><Pencil className="h-3.5 w-3.5" aria-hidden="true" />Edit</button><button type="button" data-mipqa="ai-testcase-add-button" aria-label={`Add ${values.title}`} disabled={added || insertion.isPending} onClick={() => add([item.tempId])} className="rounded px-1 py-1 text-xs font-medium text-pink-700 hover:underline disabled:opacity-50 dark:text-pink-400">{added ? 'Added' : 'Add'}</button></div></td>
                </tr>
                {editing && <tr id={`ai-edit-${item.tempId}`} data-mipqa="ai-testcase-edit-row"><td colSpan={3} className="px-4 pb-4">
                  <AiTestCaseEditForm initial={values} onCancel={() => setEditingId(null)} onSave={override => { setOverrides(previous => ({ ...previous, [item.tempId]: override })); setEditingId(null); }} />
                </td></tr>}
                </React.Fragment>;
              })}</tbody>
            </table>
            {!proposal.testCases.length && <p className="p-6 text-sm text-slate-600 dark:text-slate-300">No test cases were generated.</p>}
          </div>
          {sharedSteps.length > 0 && <div data-mipqa="ai-shared-steps-section" className="space-y-4">
            <div data-mipqa="ai-generated-shared-steps-heading" className="flex flex-wrap items-baseline gap-x-2 gap-y-1"><h3 className="text-base font-semibold leading-tight">Generated Shared Steps ({sharedSteps.length})</h3><p className="text-sm text-slate-500 dark:text-slate-400">– Reusable steps referenced by the test cases above.</p></div>
            <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-800">
              <table data-mipqa="ai-shared-steps-table" className="w-full text-left text-sm">
                <thead className="text-xs text-slate-500 dark:text-slate-400"><tr><th scope="col" className="px-4 py-3 font-medium">NAME</th><th scope="col" className="px-3 py-3 font-medium">STEPS</th></tr></thead>
                <tbody>{sharedSteps.map(item => <tr key={item.tempId} data-mipqa="ai-proposed-shared-step-row" className="border-t border-slate-200 dark:border-slate-700">
                  <td className="min-w-32 px-4 py-3"><div className="flex flex-wrap items-center gap-2"><span className="break-words font-medium">{item.title}</span><span data-mipqa="ai-shared-step-pill" className="inline-flex rounded-full bg-purple-500/15 px-2 py-0.5 text-xs font-medium text-purple-700 dark:text-purple-300">Shared Step</span></div></td>
                  <td className="whitespace-nowrap px-3 py-3 text-slate-600 dark:text-slate-300">{stepsAndResultsLabel(item.steps.length)}</td>
                </tr>)}</tbody>
              </table>
            </div>
          </div>}
          {(folderError || insertion.isError) && <p role="alert" data-mipqa="ai-commit-error" className="text-sm text-red-700 dark:text-red-300">{folderError ? MISSING_FOLDER_MESSAGE : 'Could not add the test cases. Please try again.'}</p>}
          {insertion.isPending && <p role="status" className="text-sm text-slate-600 dark:text-slate-300">Adding test cases to your project…</p>}
          {allAdded && !insertion.isPending && <p role="status" data-mipqa="ai-all-added-message" className="flex items-center gap-2 text-sm font-medium text-green-700 dark:text-green-400"><CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />All test cases have been added to your repository.</p>}
        </div>
        {viewed && viewedValues && <aside id="ai-testcase-detail" aria-labelledby="ai-detail-heading" data-mipqa="ai-testcase-detail-panel" className="w-full shrink-0 space-y-6 border-t border-slate-200 p-6 dark:border-slate-700 lg:w-[360px] lg:border-l lg:border-t-0">
          <div className="flex items-center justify-between"><h3 id="ai-detail-heading" className="text-xs font-semibold tracking-wide">TEST CASE DETAIL</h3><button type="button" data-mipqa="ai-detail-close-button" aria-label="Close test case details" onClick={() => setViewId(null)} className="rounded p-1 hover:bg-slate-200 dark:hover:bg-slate-800"><X className="h-4 w-4" /></button></div>
          <h4 className="break-words text-xl font-semibold leading-tight">{viewedValues.title}</h4>
          <div className="grid grid-cols-2 gap-4 text-sm"><div><p className="mb-2">Priority</p><PriorityBadge priority={viewedValues.priority} /></div><div><p className="mb-2">State</p><span data-mipqa="ai-detail-state-badge" className="rounded-full bg-orange-100 px-2 py-1 text-xs text-orange-800 dark:bg-orange-500/15 dark:text-orange-300">Draft</span></div></div>
          <div className="text-sm"><p className="mb-2">Type of test case</p><span className="rounded-full bg-cyan-100 px-2 py-1 text-xs text-cyan-800 dark:bg-cyan-500/15 dark:text-cyan-300">Functional</span></div>
          <div className="space-y-2 text-sm leading-relaxed"><h5 className="font-semibold">Description</h5><p className="whitespace-pre-wrap break-words text-slate-600 dark:text-slate-300">{viewedValues.description || 'No description provided.'}</p></div>
          <div className="space-y-2 text-sm leading-relaxed"><h5 className="font-semibold">Tags</h5>{viewedValues.tags.length ? <div data-mipqa="ai-detail-tags" className="flex flex-wrap gap-2">{viewedValues.tags.map(tag => <span key={tag} className="rounded-full bg-purple-500/15 px-2.5 py-0.5 text-xs font-medium text-purple-800 dark:text-purple-200">{tag}</span>)}</div> : <p className="text-slate-600 dark:text-slate-300">No tags</p>}</div>
          <div className="space-y-2 text-sm leading-relaxed"><h5 className="font-semibold">Preconditions</h5><p className="whitespace-pre-wrap break-words text-slate-600 dark:text-slate-300">{viewed.preconditions || 'None'}</p></div>
          <div className="space-y-3 text-sm leading-relaxed"><h5 className="font-semibold">Steps</h5><AiProposalStepSequence sequence={buildAiStepSequence(viewed, sharedSteps)} /></div>
          <div className="flex justify-end border-t border-slate-200 pt-4 dark:border-slate-700"><button type="button" data-mipqa="ai-detail-add-button" disabled={insertion.isPending || addedIds.includes(viewed.tempId)} onClick={() => add([viewed.tempId])} className="rounded-lg border border-cyan-600 px-5 py-2 text-sm font-medium text-cyan-800 hover:bg-cyan-50 disabled:opacity-50 dark:text-cyan-300 dark:hover:bg-cyan-950">{addedIds.includes(viewed.tempId) ? 'Added' : 'Add Test Case'}</button></div>
        </aside>}
      </div>
      <footer className="flex shrink-0 flex-wrap items-center justify-between gap-4 border-t border-slate-200 bg-slate-100 px-6 py-5 dark:border-slate-700 dark:bg-slate-800">
        <p data-mipqa="ai-draft-hint" className="flex min-w-0 flex-1 basis-64 items-center gap-2 text-xs leading-relaxed text-slate-500 dark:text-slate-400 sm:text-sm"><Info className="h-4 w-4 shrink-0 text-slate-500 dark:text-slate-400" aria-hidden="true" />Test cases are added as Draft. Review and activate them from your repository.</p>
        <div className="flex flex-wrap justify-end gap-4">
        <button type="button" data-mipqa="ai-start-over-button" disabled={insertion.isPending} onClick={onStartOver} className="rounded-lg border border-slate-400 px-6 py-2 text-sm font-medium hover:bg-slate-200 disabled:opacity-50 dark:hover:bg-slate-700">Start Over</button>
        <button type="button" data-mipqa="ai-add-remaining-button" disabled={insertion.isPending || !remainingIds.length} onClick={() => add(remainingIds)} className="rounded-lg border border-pink-500 bg-pink-700 px-6 py-2 text-sm font-medium text-white hover:bg-pink-800 disabled:opacity-50">Add {pluralize(remainingIds.length, 'Test Case')}</button>
        </div>
      </footer>
    </section>
  );
};

export default AiTestProposalReview;
