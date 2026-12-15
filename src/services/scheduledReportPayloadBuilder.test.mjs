import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildReportSelectionAttributes,
  buildScheduleAttributes,
  buildScheduledReportPayload,
  createDefaultReportConfig,
  reportConfigFromStored,
  validateReportConfig,
} from './scheduledReportPayloadBuilder.ts';

const config = (overrides = {}) => ({
  ...createDefaultReportConfig('176'),
  title: 'Report',
  recipientEmails: ['qa@example.com'],
  ...overrides,
});

test('scope drives the template: current run is single, others are consolidated', () => {
  assert.equal(buildReportSelectionAttributes(config({ scope: 'current_test_run', testRunIds: ['105'] })).reportTemplate, 2);
  assert.equal(buildReportSelectionAttributes(config({ scope: 'selected_test_runs', testRunIds: ['101', '102'] })).reportTemplate, 1);
  assert.equal(buildReportSelectionAttributes(config({ scope: 'filtered_test_runs' })).reportTemplate, 1);
});

test('current run scope keeps only the first run', () => {
  const attributes = buildReportSelectionAttributes(config({ scope: 'current_test_run', testRunIds: ['105', '104'] }));
  assert.deepEqual(attributes.specificTestRunIds, [105]);
  assert.equal(attributes.testRunCreationDate, null);
});

test('date ranges map to the canonical API numbering', () => {
  const expected = { today: 1, last_7_days: 2, last_30_days: 3, custom: 4 };
  for (const [dateRange, id] of Object.entries(expected)) {
    const attributes = buildReportSelectionAttributes(config({ dateRange, customFrom: '2026-11-01', customTo: '2026-11-02' }));
    assert.equal(attributes.testRunCreationDate, id, dateRange);
  }
});

test('custom range is only sent for the custom option of the filtered scope', () => {
  const custom = buildReportSelectionAttributes(config({ dateRange: 'custom', customFrom: '2026-11-01', customTo: '2026-11-30' }));
  assert.deepEqual(custom.dateFilters, { test_run_created_at: { from: '2026-11-01', to: '2026-11-30' } });

  const selected = buildReportSelectionAttributes(config({ scope: 'selected_test_runs', testRunIds: ['101'], dateRange: 'custom', customFrom: 'x', customTo: 'y' }));
  assert.equal(selected.dateFilters, null);
  assert.equal(selected.testRunCreationDate, null);
});

test('lifecycle, results and additional filters are sent', () => {
  const attributes = buildReportSelectionAttributes(
    config({ lifecycle: 'closed', results: 'failed', priorityIds: ['2'], assigneeIds: ['7'], folderIds: ['12', 'x'], format: 'xlsx' }),
  );
  assert.deepEqual(attributes.testRunFilters, { report_scope: 'filtered_test_runs', test_run_lifecycle: 'closed', execution_results: 'failed' });
  assert.deepEqual(attributes.testCaseFilters, { priority: [2], user: [7], folder: [12] });
  assert.equal(attributes.reportFormat, 2);
});

test('schedule attributes: day is only sent for weekly reports', () => {
  assert.equal(buildScheduleAttributes(config({ frequency: 'weekly', dayOfWeek: 'friday' })).dayToSend, 5);
  const daily = buildScheduleAttributes(config({ frequency: 'daily', time: '07:30' }));
  assert.equal(daily.dayToSend, null);
  assert.equal(daily.scheduleFrequency, 1);
  assert.equal(daily.scheduleTime, '07:30');
});

test('create payload carries project and creator relationships and is active', () => {
  const payload = buildScheduledReportPayload(config(), 3);
  assert.equal(payload.data.attributes.isActive, true);
  assert.equal(payload.data.relationships.project.data.id, '/api/projects/176');
  assert.equal(payload.data.relationships.creator.data.id, '/api/users/3');
});

test('validation reports missing runs, custom dates and recipients', () => {
  assert.equal(validateReportConfig(config()), null);
  assert.match(validateReportConfig(config({ scope: 'current_test_run' })), /one test run/);
  assert.match(validateReportConfig(config({ scope: 'selected_test_runs' })), /at least one test run/);
  assert.match(validateReportConfig(config({ dateRange: 'custom' })), /custom date range/);
  assert.match(validateReportConfig(config({ recipientEmails: [] })), /recipient/);
});

test('stored report round-trips into the form values', () => {
  const values = reportConfigFromStored({
    title: 'Monthly',
    projectId: '176',
    reportTemplate: 'qa_consolidated',
    reportFormat: 'xlsx',
    testRunCreationDate: 3,
    specificTestRunIds: [],
    testRunFilters: { report_scope: 'filtered_test_runs', test_run_lifecycle: 'closed', execution_results: 'failed' },
    testCaseFilters: { priority: [2] },
    frequency: 'weekly',
    dayToSend: 'monday',
    scheduleTime: '05:00',
    recipients: ['po@example.com'],
  });

  assert.equal(values.scope, 'filtered_test_runs');
  assert.equal(values.dateRange, 'last_30_days');
  assert.equal(values.lifecycle, 'closed');
  assert.equal(values.results, 'failed');
  assert.deepEqual(values.priorityIds, ['2']);
  assert.equal(values.format, 'xlsx');
  assert.deepEqual(values.recipientEmails, ['po@example.com']);
});

test('stored report without scope infers it from template and run ids', () => {
  const base = { title: 'T', projectId: '176', reportFormat: 'pdf', frequency: 'daily', scheduleTime: '05:00', recipients: [] };
  assert.equal(reportConfigFromStored({ ...base, reportTemplate: 'single_test_run', specificTestRunIds: ['105'] }).scope, 'current_test_run');
  assert.equal(reportConfigFromStored({ ...base, reportTemplate: 'qa_consolidated', specificTestRunIds: ['101', '102'] }).scope, 'selected_test_runs');
});
