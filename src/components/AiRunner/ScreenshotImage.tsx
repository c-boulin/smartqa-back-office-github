import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { createAiExecuteApi } from '../../services/aiExecuteApi';
import { apiService } from '../../services/api';

interface ScreenshotImageProps {
  projectId: string;
  runId: string;
  screenshotKey: string;
  variant: 'thumbnail' | 'fit' | 'actual';
}

const VARIANT_CLASSES: Record<ScreenshotImageProps['variant'], string> = {
  thumbnail: 'max-h-48 w-auto rounded-md object-contain',
  fit: 'max-h-[70vh] w-full object-contain',
  actual: 'max-w-none',
};

const ScreenshotImage: React.FC<ScreenshotImageProps> = ({ projectId, runId, screenshotKey, variant }) => {
  const [api] = useState(() => createAiExecuteApi((path, options) => apiService.authenticatedRequest(path, options)));
  const [imageFailed, setImageFailed] = useState(false);
  const image = useQuery({
    queryKey: ['ai-execute-image', projectId, runId, screenshotKey],
    queryFn: ({ signal }) => api.getScreenshotUrl(projectId, runId, screenshotKey, signal),
    staleTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false,
    retry: false,
  });
  if (image.isPending) return <span role="status" className="block p-4 text-xs text-slate-500 dark:text-slate-400">Loading screenshot…</span>;
  if (image.isError || imageFailed) return <span data-mipqa="ai-execute-screenshot-placeholder" className="block p-4 text-xs text-slate-500 dark:text-slate-400">Screenshot could not be loaded</span>;
  return (
    <img
      data-mipqa={variant === 'thumbnail' ? 'ai-execute-thumbnail-img' : 'ai-execute-full-img'}
      src={image.data}
      alt={variant === 'thumbnail' ? 'Final screenshot preview' : 'Final screenshot'}
      referrerPolicy="no-referrer"
      onError={() => setImageFailed(true)}
      className={VARIANT_CLASSES[variant]}
    />
  );
};

export default ScreenshotImage;
