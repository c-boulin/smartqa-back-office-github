import React, { useState } from 'react';
import { ChevronDown, ChevronRight, FileSpreadsheet, FileText } from 'lucide-react';
import MultiSelectDropdown from '../../UI/MultiSelectDropdown';
import { useUsers } from '../../../context/UsersContext';
import { PRIORITIES } from '../../../constants/testCaseConstants';
import {
  DATE_RANGE_LABELS,
  type DateRangeOption,
  type ExecutionResultsFilter,
  type ReportScope,
  type TestRunLifecycle,
} from '../../../services/reportFilterMapping';
import type { ReportConfigValues, ReportFrequency } from '../../../services/scheduledReportPayloadBuilder';
import { CheckboxOption, FormatCard, FormStep, INPUT_CLASS, InlineField, RadioOption, ToggleOption } from './ReportFormControls';
import { useReportFormOptions, type SelectOption } from './useReportFormOptions';

interface ReportConfigFormProps {
  values: ReportConfigValues;
  onChange: (values: ReportConfigValues) => void;
  disabled?: boolean;
}

interface SectionProps {
  values: ReportConfigValues;
  update: <K extends keyof ReportConfigValues>(field: K, value: ReportConfigValues[K]) => void;
  disabled?: boolean;
}

const RESULT_OPTIONS: Array<[ExecutionResultsFilter, string]> = [
  ['all', 'All Results'],
  ['passed', 'Passed Only'],
  ['failed', 'Failed Only'],
  ['skipped', 'Skipped Only'],
];

const FREQUENCY_OPTIONS: Array<[ReportFrequency, string]> = [
  ['daily', 'Daily'],
  ['weekly', 'Weekly'],
];

const DAYS_OF_WEEK = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];

const PRIORITY_OPTIONS: SelectOption[] = Object.entries(PRIORITIES).map(([id, priority]) => ({ id, label: priority.label }));

const capitalize = (value: string) => value.charAt(0).toUpperCase() + value.slice(1);

function applyScope(values: ReportConfigValues, scope: ReportScope): ReportConfigValues {
  const testRunIds = scope === 'current_test_run' ? values.testRunIds.slice(0, 1) : values.testRunIds;
  return { ...values, scope, testRunIds };
}

/** Open / Closed checkboxes; unchecking the last one is ignored so a lifecycle is always selected. */
function toggleLifecycle(current: TestRunLifecycle, toggled: 'open' | 'closed'): TestRunLifecycle {
  const other = toggled === 'open' ? 'closed' : 'open';
  if (current === 'both') return other;
  return current === toggled ? current : 'both';
}

function runName(testRuns: SelectOption[], id?: string): string | undefined {
  return testRuns.find((run) => run.id === id)?.name;
}

const SelectedRunsChecklist: React.FC<SectionProps & { testRuns: SelectOption[] }> = ({ values, update, disabled, testRuns }) => {
  const toggle = (id: string) =>
    update('testRunIds', values.testRunIds.includes(id) ? values.testRunIds.filter((runId) => runId !== id) : [...values.testRunIds, id]);

  return (
    <div className="ml-7 max-h-44 overflow-y-auto rounded-lg border border-slate-300 dark:border-slate-600 divide-y divide-slate-200 dark:divide-slate-700">
      {testRuns.length === 0 && <p className="px-3 py-2 text-sm text-slate-500 dark:text-gray-400">No test runs available</p>}
      {testRuns.map((run) => (
        <div key={run.id} className="px-3 py-2">
          <CheckboxOption label={run.label} checked={values.testRunIds.includes(run.id)} onChange={() => toggle(run.id)} disabled={disabled} />
        </div>
      ))}
    </div>
  );
};

const ScopeStep: React.FC<SectionProps & { onScopeChange: (scope: ReportScope) => void; testRuns: SelectOption[]; loading: boolean }> = (props) => {
  const { values, update, disabled, testRuns, loading, onScopeChange } = props;
  const [showRunList, setShowRunList] = useState(false);
  const currentName = runName(testRuns, values.scope === 'current_test_run' ? values.testRunIds[0] : undefined);
  const selectedCount = values.scope === 'selected_test_runs' ? values.testRunIds.length : 0;

  const openRunList = () => {
    onScopeChange('selected_test_runs');
    setShowRunList((open) => !open);
  };

  return (
    <FormStep index={1} title="Report scope" subtitle="Select what you want to include in the report">
      <RadioOption
        name="reportScope"
        label={`Current Test Run${currentName ? ` (${currentName})` : ''}`}
        checked={values.scope === 'current_test_run'}
        onChange={() => onScopeChange('current_test_run')}
        disabled={disabled}
      />
      {values.scope === 'current_test_run' && (
        <select value={values.testRunIds[0] ?? ''} onChange={(e) => update('testRunIds', e.target.value ? [e.target.value] : [])} className={`${INPUT_CLASS} ml-7 !w-[calc(100%-1.75rem)]`} disabled={disabled || loading}>
          <option value="">{loading ? 'Loading test runs...' : 'Select a test run'}</option>
          {testRuns.map((run) => (
            <option key={run.id} value={run.id}>
              {run.label}
            </option>
          ))}
        </select>
      )}
      <div className="flex items-center justify-between gap-3">
        <RadioOption
          name="reportScope"
          label={`Selected Test Runs${selectedCount > 0 ? ` (${selectedCount})` : ''}`}
          checked={values.scope === 'selected_test_runs'}
          onChange={() => onScopeChange('selected_test_runs')}
          disabled={disabled}
        />
        <button type="button" onClick={openRunList} disabled={disabled || loading} className="px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-600 bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-gray-200 hover:bg-slate-200 dark:hover:bg-slate-700">
          Select Test Runs
        </button>
      </div>
      {values.scope === 'selected_test_runs' && showRunList && <SelectedRunsChecklist {...props} />}
      <RadioOption
        name="reportScope"
        label="All Filtered Test Runs"
        checked={values.scope === 'filtered_test_runs'}
        onChange={() => onScopeChange('filtered_test_runs')}
        disabled={disabled}
      />
    </FormStep>
  );
};

const StatusStep: React.FC<SectionProps> = ({ values, update, disabled }) => (
  <FormStep index={2} title="Test run status">
    <div className="grid grid-cols-3 gap-3">
      <CheckboxOption label="Open" checked={values.lifecycle !== 'closed'} onChange={() => update('lifecycle', toggleLifecycle(values.lifecycle, 'open'))} disabled={disabled} />
      <CheckboxOption label="Closed" checked={values.lifecycle !== 'open'} onChange={() => update('lifecycle', toggleLifecycle(values.lifecycle, 'closed'))} disabled={disabled} />
      <CheckboxOption label="Both" checked={values.lifecycle === 'both'} onChange={() => update('lifecycle', 'both')} disabled={disabled} />
    </div>
  </FormStep>
);

const ResultsStep: React.FC<SectionProps> = ({ values, update, disabled }) => (
  <FormStep index={3} title="Results to include">
    <div className="grid grid-cols-2 gap-3">
      {RESULT_OPTIONS.map(([key, label]) => (
        <CheckboxOption key={key} label={label} checked={values.results === key} onChange={() => update('results', key)} disabled={disabled} />
      ))}
    </div>
  </FormStep>
);

const DateRangeStep: React.FC<SectionProps> = ({ values, update, disabled }) => {
  const appliesToScope = values.scope === 'filtered_test_runs';
  const isCustom = values.dateRange === 'custom';

  return (
    <FormStep index={4} title="Date range" subtitle={appliesToScope ? undefined : 'Applies to All Filtered Test Runs'}>
      <div className="grid grid-cols-2 gap-3 items-start">
        <select value={values.dateRange} onChange={(e) => update('dateRange', e.target.value as DateRangeOption)} className={INPUT_CLASS} disabled={disabled || !appliesToScope}>
          {(Object.keys(DATE_RANGE_LABELS) as DateRangeOption[]).map((key) => (
            <option key={key} value={key}>
              {DATE_RANGE_LABELS[key]}
            </option>
          ))}
        </select>
        <div className="space-y-2">
          <InlineField label="From">
            <input type="date" value={values.customFrom} max={values.customTo || undefined} onChange={(e) => update('customFrom', e.target.value)} className={INPUT_CLASS} disabled={disabled || !appliesToScope || !isCustom} />
          </InlineField>
          <InlineField label="To">
            <input type="date" value={values.customTo} min={values.customFrom || undefined} onChange={(e) => update('customTo', e.target.value)} className={INPUT_CLASS} disabled={disabled || !appliesToScope || !isCustom} />
          </InlineField>
        </div>
      </div>
    </FormStep>
  );
};

const FiltersStep: React.FC<SectionProps & { folders: SelectOption[]; assignees: SelectOption[] }> = ({ values, update, disabled, folders, assignees }) => (
  <FormStep index={5} title="Additional filters">
    <div className="grid grid-cols-2 gap-3">
      <InlineField label="Priority">
        <MultiSelectDropdown label="" options={PRIORITY_OPTIONS} selectedIds={values.priorityIds} onChange={(ids) => update('priorityIds', ids)} placeholder="All" disabled={disabled} />
      </InlineField>
      <InlineField label="Module">
        <MultiSelectDropdown label="" options={folders} selectedIds={values.folderIds} onChange={(ids) => update('folderIds', ids)} placeholder="All" disabled={disabled} />
      </InlineField>
      <InlineField label="Assignee">
        <MultiSelectDropdown label="" options={assignees} selectedIds={values.assigneeIds} onChange={(ids) => update('assigneeIds', ids)} placeholder="All" disabled={disabled} />
      </InlineField>
      <InlineField label="Env.">
        <select className={INPUT_CLASS} disabled title="Coming soon">
          <option>All</option>
        </select>
      </InlineField>
    </div>
    <div className="space-y-3 pt-1" title="Coming soon">
      <ToggleOption label="Include Linked Bugs Only" checked={false} onChange={() => undefined} disabled />
      <ToggleOption label="Include Attachments" checked={false} onChange={() => undefined} disabled />
    </div>
  </FormStep>
);

const ReportNameBanner: React.FC<SectionProps> = ({ values, update, disabled }) => (
  <section className="pb-4 mb-2 border-b border-slate-200 dark:border-slate-700 space-y-3">
    <p className="text-xs font-semibold uppercase tracking-wide text-slate-800 dark:text-white">Report name</p>
    <InlineField label="Title *">
      <input type="text" value={values.title} onChange={(e) => update('title', e.target.value)} className={INPUT_CLASS} disabled={disabled} />
    </InlineField>
    <InlineField label="Notes">
      <input type="text" value={values.description} onChange={(e) => update('description', e.target.value)} className={INPUT_CLASS} disabled={disabled} placeholder="Optional description" />
    </InlineField>
  </section>
);

const FormatStep: React.FC<SectionProps> = ({ values, update, disabled }) => (
  <FormStep index={6} title="Output format">
    <div className="flex gap-3">
      <FormatCard
        label="PDF"
        icon={<FileText className="w-4 h-4" />}
        tone="border-red-500/40 bg-red-500/10 text-red-600 dark:text-red-400"
        checked={values.format === 'pdf'}
        onSelect={() => update('format', 'pdf')}
        disabled={disabled}
      />
      <FormatCard
        label="Excel"
        icon={<FileSpreadsheet className="w-4 h-4" />}
        tone="border-green-500/40 bg-green-500/10 text-green-600 dark:text-green-400"
        checked={values.format === 'xlsx'}
        onSelect={() => update('format', 'xlsx')}
        disabled={disabled}
      />
    </div>
  </FormStep>
);

const ScheduleFields: React.FC<SectionProps & { recipients: SelectOption[] }> = ({ values, update, disabled, recipients }) => (
  <div className="space-y-3">
    <InlineField label="Send">
      <div className="flex gap-2">
        <select value={values.frequency} onChange={(e) => update('frequency', e.target.value as ReportFrequency)} className={INPUT_CLASS} disabled={disabled}>
          {FREQUENCY_OPTIONS.map(([key, label]) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
        </select>
        {values.frequency === 'weekly' && (
          <select value={values.dayOfWeek} onChange={(e) => update('dayOfWeek', e.target.value)} className={INPUT_CLASS} disabled={disabled}>
            {DAYS_OF_WEEK.map((day) => (
              <option key={day} value={day}>
                {capitalize(day)}
              </option>
            ))}
          </select>
        )}
        <input type="time" value={values.time} onChange={(e) => update('time', e.target.value)} className={INPUT_CLASS} disabled={disabled} title="UTC" />
      </div>
    </InlineField>
    <InlineField label="To *">
      <MultiSelectDropdown label="" options={recipients} selectedIds={values.recipientEmails} onChange={(ids) => update('recipientEmails', ids)} placeholder="Add recipient..." disabled={disabled} />
    </InlineField>
  </div>
);

const ScheduleStep: React.FC<SectionProps & { recipients: SelectOption[]; defaultOpen: boolean }> = ({ defaultOpen, ...props }) => {
  const [open, setOpen] = useState(defaultOpen);
  const summary = `${capitalize(props.values.frequency)}${props.values.frequency === 'weekly' ? ` on ${capitalize(props.values.dayOfWeek)}` : ''} at ${props.values.time} UTC · ${props.values.recipientEmails.length} recipient(s)`;

  return (
    <section className="py-4 space-y-3">
      <button type="button" onClick={() => setOpen(!open)} className="w-full flex items-center justify-between text-left">
        <span>
          <span className="block text-xs font-semibold uppercase tracking-wide text-slate-800 dark:text-white">7. Schedule &amp; share</span>
          <span className="block text-xs text-slate-500 dark:text-gray-400 mt-1">{summary}</span>
        </span>
        {open ? <ChevronDown className="w-4 h-4 text-slate-500" /> : <ChevronRight className="w-4 h-4 text-slate-500" />}
      </button>
      {open && <ScheduleFields {...props} />}
    </section>
  );
};

/** Download Report form (mockup sections 1 to 6) plus the scheduling of the saved report. */
const ReportConfigForm: React.FC<ReportConfigFormProps> = ({ values, onChange, disabled }) => {
  const { users } = useUsers();
  const { testRuns, folders, loading } = useReportFormOptions(values.projectId);

  const update: SectionProps['update'] = (field, value) => onChange({ ...values, [field]: value });
  const validUsers = users.filter((user) => user?.id && user.name);
  const assignees = validUsers.map((user) => ({ id: String(user.id), label: user.name }));
  const recipients = validUsers.filter((user) => user.email).map((user) => ({ id: user.email, label: `${user.name} (${user.email})` }));
  const sectionProps = { values, update, disabled };

  return (
    <div>
      <ReportNameBanner {...sectionProps} />
      <ScopeStep {...sectionProps} onScopeChange={(scope) => onChange(applyScope(values, scope))} testRuns={testRuns} loading={loading} />
      <StatusStep {...sectionProps} />
      <ResultsStep {...sectionProps} />
      <DateRangeStep {...sectionProps} />
      <FiltersStep {...sectionProps} folders={folders} assignees={assignees} />
      <FormatStep {...sectionProps} />
      <ScheduleStep {...sectionProps} recipients={recipients} defaultOpen={values.recipientEmails.length === 0} />
    </div>
  );
};

export default ReportConfigForm;
