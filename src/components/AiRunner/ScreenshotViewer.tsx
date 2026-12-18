import React, { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import ScreenshotImage from './ScreenshotImage';

interface ScreenshotViewerProps {
  projectId: string;
  runId: string;
  screenshotKey: string;
  subtitle: string;
  onClose: () => void;
}

type ZoomMode = 'fit' | 'actual';

function ZoomToggle({ mode, onChange }: { mode: ZoomMode; onChange: (mode: ZoomMode) => void }) {
  const option = (value: ZoomMode, label: string, mipqa: string) => (
    <button
      type="button"
      data-mipqa={mipqa}
      aria-pressed={mode === value}
      onClick={() => onChange(value)}
      className={`px-2.5 py-1 text-xs font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 ${mode === value ? 'bg-slate-200 text-slate-900 dark:bg-slate-600 dark:text-white' : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'}`}
    >
      {label}
    </button>
  );
  return (
    <div role="group" aria-label="Zoom" className="flex overflow-hidden rounded-md border border-slate-300 dark:border-slate-600">
      {option('fit', 'Fit', 'ai-runner-viewer-fit')}
      {option('actual', '100%', 'ai-runner-viewer-100')}
    </div>
  );
}

const ScreenshotViewer: React.FC<ScreenshotViewerProps> = ({ projectId, runId, screenshotKey, subtitle, onClose }) => {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [mode, setMode] = useState<ZoomMode>('fit');

  useEffect(() => {
    dialogRef.current?.showModal();
  }, []);

  return (
    <dialog
      ref={dialogRef}
      data-mipqa="ai-execute-lightbox"
      aria-labelledby="ai-runner-viewer-title"
      onClose={onClose}
      onClick={event => { if (event.target === dialogRef.current) dialogRef.current?.close(); }}
      className="w-[calc(100%-32px)] max-w-3xl rounded-xl border border-slate-300 bg-white p-4 text-slate-900 backdrop:bg-slate-950/80 dark:border-slate-600 dark:bg-slate-800 dark:text-white"
    >
      <div className="mb-3 flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h3 id="ai-runner-viewer-title" className="text-sm font-semibold">Final screenshot</h3>
          <p className="truncate text-xs text-slate-500 dark:text-slate-400">{subtitle}</p>
        </div>
        <div className="flex items-center gap-2">
          <ZoomToggle mode={mode} onChange={setMode} />
          <button data-mipqa="ai-execute-lightbox-close-button" type="button" aria-label="Close screenshot" onClick={() => dialogRef.current?.close()} className="rounded-md p-1.5 text-slate-500 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 dark:text-slate-300 dark:hover:text-white">
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
      </div>
      <div className={`max-h-[75vh] rounded-lg border border-slate-200 bg-slate-50 p-2 dark:border-slate-700 dark:bg-slate-900/60 ${mode === 'actual' ? 'overflow-auto' : 'flex justify-center overflow-hidden'}`}>
        <ScreenshotImage projectId={projectId} runId={runId} screenshotKey={screenshotKey} variant={mode} />
      </div>
    </dialog>
  );
};

export default ScreenshotViewer;
