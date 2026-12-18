import React, { useLayoutEffect, useRef, useState } from 'react';
import type { AiExecuteDevice, AiExecuteInput } from '../../services/aiExecuteApi';
import { DEVICE_OPTIONS, PROMPT_MAX, PROMPT_TEMPLATES, PromptTemplate, URL_PREFIX } from './aiRunnerConstants';
import { cardClass, cardTitleClass, fieldLabelClass, inputClass, secondaryButtonClass } from './aiRunnerStyles';

interface ConfigureTestFormProps {
  canRun: boolean;
  isRunning: boolean;
  onRun: (input: AiExecuteInput) => void;
  onClear: () => void;
  children?: React.ReactNode;
}

const PROMPT_MIN_HEIGHT = 104;

function stripUrlPrefix(value: string): string {
  return value.trim().replace(/^https?:\/\//i, '');
}

function buildUrl(host: string): string | undefined {
  const trimmed = stripUrlPrefix(host);
  return trimmed === '' ? undefined : `${URL_PREFIX}${trimmed}`;
}

function useAutoGrow(value: string) {
  const ref = useRef<HTMLTextAreaElement>(null);
  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;
    element.style.height = 'auto';
    element.style.height = `${Math.max(element.scrollHeight, PROMPT_MIN_HEIGHT)}px`;
  }, [value]);
  return ref;
}

function TemplatePill({ template, selected, disabled, onSelect }: { template: PromptTemplate; selected: boolean; disabled: boolean; onSelect: (template: PromptTemplate) => void }) {
  const tone = selected
    ? 'border-cyan-400 bg-cyan-400 text-slate-900'
    : 'border-slate-300 bg-slate-100 text-slate-700 hover:border-cyan-600 hover:text-cyan-700 dark:border-slate-600 dark:bg-slate-700/60 dark:text-slate-200 dark:hover:border-cyan-400 dark:hover:text-cyan-300';
  return (
    <button
      type="button"
      data-mipqa={`ai-runner-template-${template.id}`}
      aria-pressed={selected}
      disabled={disabled}
      onClick={() => onSelect(template)}
      className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 disabled:cursor-not-allowed disabled:opacity-60 ${tone}`}
    >
      {template.label}
    </button>
  );
}

function RunButton({ disabled, isRunning }: { disabled: boolean; isRunning: boolean }) {
  return (
    <button
      data-mipqa="ai-execute-run-button"
      type="submit"
      disabled={disabled}
      className="min-w-[110px] rounded-lg bg-gradient-to-r from-purple-600 to-cyan-500 px-5 py-2 text-sm font-semibold text-white shadow-lg shadow-purple-500/20 transition-all hover:from-purple-500 hover:to-cyan-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 disabled:cursor-not-allowed disabled:from-slate-300 disabled:to-slate-300 disabled:text-slate-500 disabled:shadow-none dark:disabled:from-slate-700 dark:disabled:to-slate-700 dark:disabled:text-slate-400"
    >
      {isRunning ? 'Running…' : 'Run test'}
    </button>
  );
}

const ConfigureTestForm: React.FC<ConfigureTestFormProps> = ({ canRun, isRunning, onRun, onClear, children }) => {
  const [device, setDevice] = useState<AiExecuteDevice>('Desktop Chrome');
  const [host, setHost] = useState('');
  const [prompt, setPrompt] = useState('');
  const [templateId, setTemplateId] = useState<string | null>(null);
  const [showBrowser, setShowBrowser] = useState(false);
  const promptRef = useAutoGrow(prompt);
  const runEnabled = canRun && !isRunning && prompt.trim() !== '' && prompt.length <= PROMPT_MAX;

  const selectTemplate = (template: PromptTemplate) => {
    const deselect = templateId === template.id;
    setTemplateId(deselect ? null : template.id);
    setPrompt(deselect ? '' : template.text.slice(0, PROMPT_MAX));
  };

  const clearForm = () => {
    setHost('');
    setPrompt('');
    setTemplateId(null);
    onClear();
  };

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (runEnabled) onRun({ url: buildUrl(host), device, prompt, headless: !showBrowser });
  };

  return (
    <section data-mipqa="ai-execute-run-card" aria-labelledby="ai-runner-configure-title" className={cardClass}>
      <h2 id="ai-runner-configure-title" data-mipqa="ai-execute-run-title" className={cardTitleClass}>Configure test</h2>
      <form data-mipqa="ai-execute-form" className="mt-4 space-y-4" onSubmit={submit}>
        <fieldset disabled={isRunning} className="space-y-4">
          <label className="block space-y-1.5">
            <span className={fieldLabelClass}>Device</span>
            <select data-mipqa="ai-execute-device-select" className={`${inputClass} sm:w-56`} value={device} onChange={event => setDevice(event.target.value as AiExecuteDevice)}>
              {DEVICE_OPTIONS.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
            </select>
          </label>
          <label className="block space-y-1.5">
            <span className={fieldLabelClass}>Base URL</span>
            <span className="flex overflow-hidden rounded-lg border border-slate-300 bg-slate-50 focus-within:ring-2 focus-within:ring-cyan-500 dark:border-slate-600 dark:bg-slate-900/60">
              <span aria-hidden="true" className="flex items-center border-r border-slate-300 px-3 text-sm text-slate-500 dark:border-slate-600 dark:text-slate-400">{URL_PREFIX}</span>
              <input
                data-mipqa="ai-execute-url-input"
                aria-label="Base URL (optional)"
                className="w-full bg-transparent px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus-visible:outline-none dark:text-white dark:placeholder:text-slate-500"
                type="text"
                inputMode="url"
                autoComplete="url"
                placeholder="example.com"
                value={host}
                onChange={event => setHost(stripUrlPrefix(event.target.value))}
              />
            </span>
          </label>
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label htmlFor="ai-runner-prompt" className={fieldLabelClass}>Test prompt <span aria-hidden="true">*</span></label>
              <span id="ai-execute-prompt-counter" data-mipqa="ai-execute-prompt-counter" className="text-xs text-slate-500 dark:text-slate-400">{prompt.length} / {PROMPT_MAX}</span>
            </div>
            <textarea
              id="ai-runner-prompt"
              ref={promptRef}
              data-mipqa="ai-execute-prompt-input"
              className={`${inputClass} resize-none overflow-hidden`}
              style={{ minHeight: PROMPT_MIN_HEIGHT }}
              required
              maxLength={PROMPT_MAX}
              value={prompt}
              onChange={event => { setPrompt(event.target.value); setTemplateId(null); }}
              placeholder="Describe the actions and checks to run."
              aria-describedby="ai-execute-prompt-counter"
            />
          </div>
          <div className="space-y-2">
            <p className={fieldLabelClass}>Prompt templates</p>
            <div className="flex flex-wrap gap-2">
              {PROMPT_TEMPLATES.map(template => (
                <TemplatePill key={template.id} template={template} selected={templateId === template.id} disabled={isRunning} onSelect={selectTemplate} />
              ))}
            </div>
          </div>
          <label className="flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-200">
            <input data-mipqa="ai-runner-show-browser-checkbox" type="checkbox" checked={showBrowser} onChange={event => setShowBrowser(event.target.checked)} className="h-4 w-4 rounded border-slate-400 text-cyan-600 focus:ring-cyan-500 dark:border-slate-500 dark:bg-slate-900" />
            Show browser during test
          </label>
        </fieldset>
        <div className="flex justify-end gap-3">
          <button data-mipqa="ai-runner-clear-button" type="button" onClick={clearForm} disabled={isRunning} className={secondaryButtonClass}>Clear form</button>
          <RunButton disabled={!runEnabled} isRunning={isRunning} />
        </div>
        {children}
      </form>
    </section>
  );
};

export default ConfigureTestForm;
