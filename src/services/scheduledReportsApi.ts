import { apiService } from './api';
import {
  REPORT_TEMPLATE_LABELS,
  reportFormatFromApi,
  templateKeyFromApi,
  toIdStrings,
  type ReportFileFormat,
  type ReportTemplateKey,
} from './reportFilterMapping';
import type { ReportFrequency, StoredReportConfig } from './scheduledReportPayloadBuilder';
import type { ReportStakeholderPayload } from '../types/reportStakeholderPayload';

type DayOfWeek = 'monday' | 'tuesday' | 'wednesday' | 'thursday' | 'friday' | 'saturday' | 'sunday';

interface ApiScheduledReportAttributes {
  id?: number;
  title?: string;
  description?: string | null;
  reportTemplate?: number;
  testRunCreationDate?: number | null;
  scheduleFrequency?: number;
  reportFormat?: number;
  dayToSend?: number | null;
  scheduleTime?: string;
  recipients?: string[];
  isActive?: boolean;
  createdAt?: string;
  updatedAt?: string;
  specificTestRunIds?: Array<number | string> | null;
  testRunFilters?: StoredReportConfig['testRunFilters'] | null;
  testCaseFilters?: StoredReportConfig['testCaseFilters'] | unknown[] | null;
  dateFilters?: StoredReportConfig['dateFilters'] | unknown[] | null;
}

export interface ApiScheduledReport {
  id?: number | string;
  type?: string;
  attributes?: ApiScheduledReportAttributes;
  relationships?: {
    project?: { data?: { type?: string; id?: string } };
    creator?: { data?: { type?: string; id?: string } };
  };
}

interface ApiIncluded {
  id: string;
  type: string;
  attributes?: Record<string, unknown>;
}

export interface ScheduledReport extends StoredReportConfig {
  id: string;
  reportTemplate: ReportTemplateKey;
  reportFormat: ReportFileFormat;
  frequency: ReportFrequency;
  dayToSend?: DayOfWeek;
  specificTestRunIds: string[];
  timezone: string;
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
  isActive: boolean;
}

const FREQUENCIES: Record<number, ReportFrequency> = { 1: 'daily', 2: 'weekly' };

const DAYS_TO_SEND: Record<number, DayOfWeek> = {
  1: 'monday',
  2: 'tuesday',
  3: 'wednesday',
  4: 'thursday',
  5: 'friday',
  6: 'saturday',
  7: 'sunday',
};

function asObject<T>(value: T | unknown[] | null | undefined): T | undefined {
  return value && !Array.isArray(value) ? (value as T) : undefined;
}

function resolveCreatorName(apiReport: ApiScheduledReport, included: ApiIncluded[]): string {
  const creatorId = apiReport.relationships?.creator?.data?.id?.split('/').pop();
  const creator = included.find((item) => item.type === 'User' && item.id?.toString().split('/').pop() === creatorId);
  return String(creator?.attributes?.name ?? creator?.attributes?.email ?? 'Unknown');
}

class ScheduledReportsApiService {
  transformApiScheduledReport(apiReport: ApiScheduledReport, included: ApiIncluded[] = []): ScheduledReport {
    const attrs = apiReport.attributes ?? {};

    return {
      id: attrs.id?.toString() ?? apiReport.id?.toString().split('/').pop() ?? '0',
      title: attrs.title ?? '',
      description: attrs.description ?? undefined,
      projectId: apiReport.relationships?.project?.data?.id?.split('/').pop() ?? '0',
      reportTemplate: templateKeyFromApi(attrs.reportTemplate),
      reportFormat: reportFormatFromApi(attrs.reportFormat),
      testRunCreationDate: attrs.testRunCreationDate ?? null,
      specificTestRunIds: toIdStrings(attrs.specificTestRunIds),
      testRunFilters: attrs.testRunFilters ?? undefined,
      testCaseFilters: asObject(attrs.testCaseFilters),
      dateFilters: asObject(attrs.dateFilters) ?? null,
      frequency: FREQUENCIES[attrs.scheduleFrequency ?? 1] ?? 'daily',
      dayToSend: attrs.dayToSend ? DAYS_TO_SEND[attrs.dayToSend] : undefined,
      scheduleTime: (attrs.scheduleTime ?? '00:00').substring(0, 5),
      timezone: 'UTC',
      recipients: attrs.recipients ?? [],
      createdBy: resolveCreatorName(apiReport, included),
      createdAt: attrs.createdAt ? new Date(attrs.createdAt) : new Date(),
      updatedAt: attrs.updatedAt ? new Date(attrs.updatedAt) : new Date(),
      isActive: attrs.isActive !== undefined ? Boolean(attrs.isActive) : true,
    };
  }

  async getScheduledReports(projectId?: string): Promise<ScheduledReport[]> {
    const endpoint = projectId
      ? `/scheduled_reports?project_id=${projectId}&include=creator`
      : '/scheduled_reports?include=creator';
    const response = await apiService.authenticatedRequest(endpoint);
    if (!response?.data) {
      return [];
    }

    const reports: ApiScheduledReport[] = Array.isArray(response.data) ? response.data : [response.data];
    return reports.map((report) => this.transformApiScheduledReport(report, response.included ?? []));
  }

  async getScheduledReport(id: string): Promise<ScheduledReport> {
    const response = await apiService.authenticatedRequest(`/scheduled_reports/${id}?include=creator`);
    return this.transformApiScheduledReport(response.data, response.included ?? []);
  }

  async createScheduledReport(payload: Record<string, unknown>): Promise<ScheduledReport> {
    const response = await apiService.authenticatedRequest('/scheduled_reports?include=creator', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return this.transformApiScheduledReport(response.data, response.included ?? []);
  }

  /** PATCH only the given attributes (camelCase, as returned by the API). */
  async updateScheduledReport(id: string, attributes: Record<string, unknown>): Promise<ScheduledReport> {
    const response = await apiService.authenticatedRequest(`/scheduled_reports/${id}?include=creator`, {
      method: 'PATCH',
      body: JSON.stringify({
        data: { type: 'ScheduledReport', id: `/api/scheduled_reports/${id}`, attributes },
      }),
    });
    return this.transformApiScheduledReport(response.data, response.included ?? []);
  }

  async deleteScheduledReport(id: string): Promise<void> {
    await apiService.authenticatedRequest(`/scheduled_reports/${id}`, { method: 'DELETE' });
  }

  /** Report payload used by the in-browser preview (same data as the PDF / Excel files). */
  async getPreview(id: string): Promise<ReportStakeholderPayload> {
    const response = await apiService.authenticatedRequest(`/scheduled_reports/${id}/preview`, {
      headers: { Accept: 'application/json' },
    });
    if (response?.success === false) {
      throw new Error(response.message ?? 'Failed to load report preview');
    }
    return (response?.data ?? {}) as ReportStakeholderPayload;
  }

  getReportTemplateLabel(template: ReportTemplateKey): string {
    return REPORT_TEMPLATE_LABELS[template] ?? template;
  }

  getFrequencyLabel(frequency: string): string {
    return frequency.charAt(0).toUpperCase() + frequency.slice(1);
  }

  getDayLabel(day: string): string {
    return day.charAt(0).toUpperCase() + day.slice(1);
  }
}

export const scheduledReportsApiService = new ScheduledReportsApiService();
