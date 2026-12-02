import { useEffect, useState } from 'react';
import { testRunsApiService } from '../../../services/testRunsApi';
import { foldersApiService } from '../../../services/foldersApi';

/** Mirrors `TestRun::STATE_CLOSED` in the API; the test run payload has no `status` attribute. */
const TEST_RUN_STATE_CLOSED = 6;

export interface SelectOption {
  id: string;
  label: string;
  name?: string;
}

interface ReportFormOptions {
  testRuns: SelectOption[];
  folders: SelectOption[];
  loading: boolean;
}

async function fetchTestRunOptions(projectId: string): Promise<SelectOption[]> {
  const response = await testRunsApiService.getTestRuns(projectId, 1, 1000);
  return (response?.data ?? []).map((apiTestRun) => {
    const run = testRunsApiService.transformApiTestRun(apiTestRun, response.included);
    const status = Number(run.state) === TEST_RUN_STATE_CLOSED || run.status === 'closed' ? 'Closed' : 'Open';
    return { id: run.id, label: `${run.name} (${status})`, name: run.name };
  });
}

async function fetchFolderOptions(projectId: string): Promise<SelectOption[]> {
  const response = await foldersApiService.getFolders(projectId);
  return (response?.data ?? []).map((folder) => ({
    id: String(folder.attributes?.id ?? folder.id),
    label: folder.attributes?.name ?? `Folder ${folder.id}`,
  }));
}

/** Test runs and modules (folders) selectable in the report form for a project. */
export function useReportFormOptions(projectId: string): ReportFormOptions {
  const [testRuns, setTestRuns] = useState<SelectOption[]>([]);
  const [folders, setFolders] = useState<SelectOption[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!projectId) {
      setTestRuns([]);
      setFolders([]);
      return;
    }

    let cancelled = false;
    setLoading(true);
    Promise.allSettled([fetchTestRunOptions(projectId), fetchFolderOptions(projectId)])
      .then(([runs, modules]) => {
        if (cancelled) return;
        setTestRuns(runs.status === 'fulfilled' ? runs.value : []);
        setFolders(modules.status === 'fulfilled' ? modules.value : []);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [projectId]);

  return { testRuns, folders, loading };
}
