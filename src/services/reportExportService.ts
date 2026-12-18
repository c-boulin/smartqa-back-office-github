import { downloadBlob } from './exportHelpers';
import type { ReportFileFormat } from './reportFilterMapping';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL as string;

export function parseFilenameFromDisposition(header: string | null): string | null {
  if (!header) return null;
  const utf8 = /filename\*=UTF-8''([^;]+)/i.exec(header);
  if (utf8?.[1]) {
    return decodeURIComponent(utf8[1].trim());
  }
  const simple = /filename="([^"]+)"/i.exec(header);
  return simple?.[1] ?? null;
}

async function readErrorMessage(response: Response): Promise<string> {
  try {
    const data = await response.json();
    if (typeof data.message === 'string') {
      return data.message;
    }
  } catch {
    // Non-JSON error body: fall back to the status code.
  }
  return `Report download failed: ${response.status}`;
}

export async function authenticatedBinaryRequest(endpoint: string): Promise<Response> {
  const token = localStorage.getItem('auth_token');
  if (!token?.trim()) {
    throw new Error('No authentication token found');
  }

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    headers: { Authorization: `Bearer ${token}` },
  });

  if (response.status === 401) {
    localStorage.removeItem('auth_token');
    localStorage.removeItem('user_data');
    window.location.href = '/login';
    throw new Error('Authentication expired. Please login again.');
  }
  if (!response.ok) {
    throw new Error(await readErrorMessage(response));
  }

  return response;
}

/**
 * Fetches the scheduled report file. `format` overrides the stored format without saving it.
 */
export async function fetchScheduledReportBlob(
  scheduledReportId: string,
  format?: ReportFileFormat,
): Promise<{ blob: Blob; filename: string; format: ReportFileFormat }> {
  const query = format ? `?format=${format}` : '';
  const response = await authenticatedBinaryRequest(`/scheduled_reports/${scheduledReportId}/download${query}`);

  const blob = await response.blob();
  const resolvedFormat: ReportFileFormat = (response.headers.get('Content-Type') ?? '').includes('spreadsheet') ? 'xlsx' : 'pdf';
  const filename =
    parseFilenameFromDisposition(response.headers.get('Content-Disposition')) ??
    `report-${scheduledReportId}.${resolvedFormat}`;

  return { blob, filename, format: resolvedFormat };
}

export async function downloadScheduledReport(scheduledReportId: string, format?: ReportFileFormat): Promise<void> {
  const { blob, filename } = await fetchScheduledReportBlob(scheduledReportId, format);
  downloadBlob(blob, filename);
}
