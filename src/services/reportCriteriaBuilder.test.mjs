import test from 'node:test';
import assert from 'node:assert/strict';
import { buildReportGenerateBody } from './reportCriteriaBuilder.ts';
import { createDefaultReportConfig } from './scheduledReportPayloadBuilder.ts';

const config = (overrides = {}) => ({ ...createDefaultReportConfig('176'), title: 'Weekly', ...overrides });

test('filtered scope sends the creation date range and the consolidated template', () => {
  const body = buildReportGenerateBody(config({ dateRange: 'last_7_days', lifecycle: 'closed', results: 'failed' }));

  assert.equal(body.project_id, 176);
  assert.equal(body.report_template, 1);
  assert.equal(body.report_format, 1);
  assert.equal(body.test_run_creation_date, 2);
  assert.equal(body.specific_test_run_ids, undefined);
  assert.deepEqual(body.test_run_filters, {
    report_scope: 'filtered_test_runs',
    test_run_lifecycle: 'closed',
    execution_results: 'failed',
  });
});

test('current test run scope sends one run id and the single template', () => {
  const body = buildReportGenerateBody(config({ scope: 'current_test_run', testRunIds: ['105'] }), 'xlsx');

  assert.equal(body.report_template, 2);
  assert.equal(body.report_format, 2);
  assert.deepEqual(body.specific_test_run_ids, [105]);
  assert.equal(body.test_run_creation_date, undefined);
});

test('custom range is sent in date_filters.test_run_created_at', () => {
  const body = buildReportGenerateBody(config({ dateRange: 'custom', customFrom: '2026-11-01', customTo: '2026-11-15' }));

  assert.equal(body.test_run_creation_date, 4);
  assert.deepEqual(body.date_filters, { test_run_created_at: { from: '2026-11-01', to: '2026-11-15' } });
});

test('invalid project id is rejected', () => {
  assert.throws(() => buildReportGenerateBody(config({ projectId: '' })), /Invalid project id/);
});
