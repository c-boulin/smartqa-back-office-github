import React, { useRef, useState } from 'react';
import ScreenshotImage from './ScreenshotImage';
import ScreenshotViewer from './ScreenshotViewer';
import { cardClass, cardTitleClass, emptyPanelClass, outlineAccentButtonClass } from './aiRunnerStyles';

interface FinalScreenshotCardProps {
  projectId: string | null;
  runId: string | null;
  screenshotKey: string | null;
  emptyMessage: string;
  subtitle: string;
}

const FinalScreenshotCard: React.FC<FinalScreenshotCardProps> = ({ projectId, runId, screenshotKey, emptyMessage, subtitle }) => {
  const [viewerOpen, setViewerOpen] = useState(false);
  const openButtonRef = useRef<HTMLButtonElement>(null);
  const screenshot = projectId && runId && screenshotKey ? { projectId, runId, screenshotKey } : null;

  const closeViewer = () => {
    setViewerOpen(false);
    openButtonRef.current?.focus();
  };

  return (
    <section data-mipqa="ai-runner-final-screenshot" aria-labelledby="ai-runner-final-screenshot-title" className={cardClass}>
      <div className="flex items-center justify-between gap-3">
        <h2 id="ai-runner-final-screenshot-title" className={cardTitleClass}>Final screenshot</h2>
        {screenshot && (
          <button ref={openButtonRef} data-mipqa="ai-runner-view-full-size-button" type="button" onClick={() => setViewerOpen(true)} className={outlineAccentButtonClass}>
            View full size
          </button>
        )}
      </div>
      {screenshot ? (
        <button data-mipqa="ai-execute-screenshot-1-button" type="button" aria-label="Open final screenshot" onClick={() => setViewerOpen(true)} className={`${emptyPanelClass} mt-3 w-full justify-start p-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500`}>
          <ScreenshotImage {...screenshot} variant="thumbnail" />
        </button>
      ) : (
        <p data-mipqa="ai-runner-screenshot-empty" className={`${emptyPanelClass} mt-3 h-36`}>{emptyMessage}</p>
      )}
      {screenshot && viewerOpen && <ScreenshotViewer {...screenshot} subtitle={subtitle} onClose={closeViewer} />}
    </section>
  );
};

export default FinalScreenshotCard;
