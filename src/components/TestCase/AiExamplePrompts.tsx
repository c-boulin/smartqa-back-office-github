import React from 'react';
import { MessageSquare, Sparkles } from 'lucide-react';
import { AiPromptMode } from './aiTestCaseDraft';

const EXAMPLES: { mode: AiPromptMode; label: string; mipqa: string }[] = [
  { mode: 'screenshots', label: 'Create test cases from screenshots.', mipqa: 'ai-example-prompt-screenshots' },
  { mode: 'url', label: 'Create test cases from a URL.', mipqa: 'ai-example-prompt-url' },
];

interface Props {
  selected: AiPromptMode | null;
  disabled: boolean;
  onSelect: (mode: AiPromptMode) => void;
}

const AiExamplePrompts: React.FC<Props> = ({ selected, disabled, onSelect }) => (
  <div data-mipqa="ai-example-prompts" className="mt-8 w-full max-w-md rounded-xl border border-pink-400/40 bg-purple-500/10 p-4 text-left">
    <p data-mipqa="ai-example-prompts-title" className="mb-3 flex items-center gap-2 text-sm font-semibold"><Sparkles className="h-4 w-4 shrink-0 text-pink-600 dark:text-pink-400" aria-hidden="true" />Try these example prompts:</p>
    <div className="space-y-2">
      {EXAMPLES.map(({ mode, label, mipqa }) => {
        const active = selected === mode;
        return (
          <button key={mode} type="button" data-mipqa={mipqa} aria-pressed={active} disabled={disabled} onClick={() => onSelect(mode)} className={`flex w-full items-center gap-3 rounded-full border px-4 py-2 text-left text-sm text-slate-800 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-pink-400 disabled:cursor-not-allowed disabled:opacity-50 dark:text-slate-100 ${active ? 'border-pink-400 bg-pink-500/25' : 'border-slate-300 bg-white/70 hover:border-pink-400 hover:bg-pink-500/10 dark:border-slate-600 dark:bg-slate-800/60'}`}>
            <MessageSquare className="h-4 w-4 shrink-0 text-pink-600 dark:text-pink-400" aria-hidden="true" />
            <span className="min-w-0 flex-1">{label}</span>
          </button>
        );
      })}
    </div>
  </div>
);

export default AiExamplePrompts;
