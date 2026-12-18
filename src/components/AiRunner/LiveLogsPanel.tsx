import React from 'react';
import type { LogLine, LogTone } from './aiRunnerViewModel';
import { cardClass, cardTitleClass } from './aiRunnerStyles';

const TONE_CLASSES: Record<LogTone, string> = {
  default: 'text-slate-200',
  muted: 'text-slate-400',
  success: 'text-green-400',
  error: 'text-red-400',
};

const LiveLogsPanel: React.FC<{ lines: LogLine[] }> = ({ lines }) => {
  const lineCount = lines.filter(line => line.text !== '').length;
  return (
    <section data-mipqa="ai-execute-live-logs" aria-labelledby="ai-execute-live-logs-title" className={cardClass}>
      <div className="flex items-center justify-between">
        <h2 id="ai-execute-live-logs-title" data-mipqa="ai-execute-live-logs-title" className={cardTitleClass}>Live logs</h2>
        <span data-mipqa="ai-execute-live-logs-count" className="text-xs text-slate-500 dark:text-slate-400">{lineCount} {lineCount === 1 ? 'line' : 'lines'}</span>
      </div>
      <div data-mipqa="ai-execute-raw-output" role="log" aria-live="polite" className="mt-3 max-h-64 overflow-y-auto rounded-lg border border-slate-700 bg-slate-950 p-3 dark:bg-black/40">
        <pre data-mipqa="ai-execute-raw-output-pre" className="whitespace-pre-wrap break-words font-mono text-xs leading-5">
          {lines.length === 0
            ? <span className="text-slate-400">Logs will appear when the test starts.</span>
            : lines.map((line, index) => <span key={index} className={`block min-h-5 ${TONE_CLASSES[line.tone]}`}>{line.text}</span>)}
        </pre>
      </div>
    </section>
  );
};

export default LiveLogsPanel;
