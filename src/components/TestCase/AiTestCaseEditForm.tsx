import React, { useState } from 'react';
import { X } from 'lucide-react';
import type { AiTestCaseOverride } from '../../services/aiTestProposal';
import { AI_PRIORITY_OPTIONS, normalizeTags } from './aiTestCaseDraft';

interface Props {
  initial: AiTestCaseOverride;
  onCancel: () => void;
  onSave: (override: AiTestCaseOverride) => void;
}

const fieldClass = 'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-pink-500 focus:outline-none focus:ring-1 focus:ring-pink-500 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500';
const labelClass = 'mb-2 block text-sm font-medium text-slate-700 dark:text-slate-200';

const AiTestCaseEditForm: React.FC<Props> = ({ initial, onCancel, onSave }) => {
  const [title, setTitle] = useState(initial.title);
  const [priority, setPriority] = useState(initial.priority);
  const [description, setDescription] = useState(initial.description);
  const [tags, setTags] = useState<string[]>(normalizeTags(initial.tags));
  const [tagInput, setTagInput] = useState('');
  const canSave = title.trim().length > 0;

  const commitTagInput = (value: string) => {
    setTags(previous => normalizeTags([...previous, ...value.split(',')]));
    setTagInput('');
  };

  const handleTagKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter' || event.key === ',') {
      event.preventDefault();
      commitTagInput(tagInput);
    } else if (event.key === 'Backspace' && !tagInput && tags.length) {
      setTags(previous => previous.slice(0, -1));
    }
  };

  const handleTagChange = (value: string) => {
    if (value.includes(',')) commitTagInput(value);
    else setTagInput(value);
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!canSave) return;
    onSave({ title: title.trim(), priority, description, tags: normalizeTags([...tags, ...tagInput.split(',')]) });
  };

  return (
    <form data-mipqa="ai-testcase-edit-form" onSubmit={handleSubmit} aria-labelledby="ai-edit-heading" className="space-y-5 rounded-xl border border-purple-500/50 bg-slate-50 p-5 dark:bg-slate-900/60 sm:p-6">
      <h4 id="ai-edit-heading" data-mipqa="ai-edit-title" className="text-base font-semibold leading-tight"><span className="text-pink-700 dark:text-pink-400">Edit</span> Test Case</h4>
      <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_200px]">
        <div>
          <label htmlFor="ai-edit-name" className={labelClass}>Name <span className="text-pink-700 dark:text-pink-400">*</span></label>
          <input id="ai-edit-name" data-mipqa="ai-edit-name-input" type="text" required maxLength={255} value={title} onChange={event => setTitle(event.target.value)} autoFocus className={fieldClass} />
        </div>
        <div>
          <label htmlFor="ai-edit-priority" className={labelClass}>Priority <span className="text-pink-700 dark:text-pink-400">*</span></label>
          <select id="ai-edit-priority" data-mipqa="ai-edit-priority-select" required value={priority} onChange={event => setPriority(Number(event.target.value))} className={fieldClass}>
            {AI_PRIORITY_OPTIONS.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
          </select>
        </div>
      </div>
      <div>
        <label htmlFor="ai-edit-description" className={labelClass}>Description</label>
        <textarea id="ai-edit-description" data-mipqa="ai-edit-description-input" rows={3} value={description} onChange={event => setDescription(event.target.value)} className={`${fieldClass} resize-y leading-relaxed`} />
      </div>
      <div>
        <label htmlFor="ai-edit-tags" className={labelClass}>Tags</label>
        <div className="flex min-h-[42px] flex-wrap items-center gap-2 rounded-lg border border-slate-300 bg-white px-2 py-1.5 focus-within:border-pink-500 focus-within:ring-1 focus-within:ring-pink-500 dark:border-slate-600 dark:bg-slate-800">
          {tags.map(tag => (
            <span key={tag} data-mipqa="ai-edit-tag-chip" className="inline-flex items-center gap-1 rounded-full bg-purple-500/15 py-0.5 pl-2.5 pr-1 text-xs font-medium text-purple-800 dark:text-purple-200">
              {tag}
              <button type="button" data-mipqa="ai-edit-tag-remove-button" aria-label={`Remove tag ${tag}`} onClick={() => setTags(previous => previous.filter(item => item !== tag))} className="rounded-full p-0.5 transition-colors hover:bg-purple-500/25"><X className="h-3 w-3" aria-hidden="true" /></button>
            </span>
          ))}
          <input id="ai-edit-tags" data-mipqa="ai-edit-tags-input" type="text" value={tagInput} placeholder="Add tag…" onChange={event => handleTagChange(event.target.value)} onKeyDown={handleTagKeyDown} onBlur={() => tagInput.trim() && commitTagInput(tagInput)} className="min-w-[120px] flex-1 bg-transparent px-1 py-1 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none dark:text-slate-100 dark:placeholder:text-slate-500" />
        </div>
      </div>
      <div className="flex flex-wrap justify-end gap-3 pt-1">
        <button type="button" data-mipqa="ai-edit-cancel-button" onClick={onCancel} className="rounded-lg border border-slate-400 px-5 py-2 text-sm font-medium transition-colors hover:bg-slate-200 dark:hover:bg-slate-700">Cancel</button>
        <button type="submit" data-mipqa="ai-edit-save-button" disabled={!canSave} className="rounded-lg border border-pink-500 bg-pink-700 px-5 py-2 text-sm font-medium text-white transition-colors hover:bg-pink-800 disabled:cursor-not-allowed disabled:opacity-50">Save Changes</button>
      </div>
    </form>
  );
};

export default AiTestCaseEditForm;
