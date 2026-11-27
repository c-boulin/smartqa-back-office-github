import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import ts from 'typescript';

const cache = new URL('../../../node_modules/.cache/ai-test-generation/', import.meta.url);
mkdirSync(cache, { recursive: true });
async function load(path, name) {
  const source = readFileSync(new URL(path, import.meta.url), 'utf8');
  const output = new URL(name, cache);
  writeFileSync(output, ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText.replace("'./aiTestProposal'", "'./proposal.mjs'"));
  return import(output.href);
}
const { validateAiFiles, validateAiDraft, buildAiDraftText, aiPriorityLabel, aiPriorityValue, normalizeTags, AI_PRIORITY_OPTIONS, pluralize, stepsAndResultsLabel, buildAiStepSequence, applyAiExamplePrompt, AI_EXAMPLE_PROMPTS, flattenAiFolderOptions, resolveAiTargetFolder, AI_DEVICES, MAX_AI_FILE_BYTES } = await load('./aiTestCaseDraft.ts', 'draft.mjs');
const { aiProposalSchema, aiCommitBody, selectAiProposal } = await load('../../services/aiTestProposal.ts', 'proposal.mjs');
const { createAiTestGenerationApi, adaptAiSession, isAiTerminal } = await load('../../services/aiTestGenerationApi.ts', 'api.mjs');

test('requires an image or a valid HTTPS URL inside the prompt', () => {
  assert.ok(validateAiDraft('', 0));
  assert.ok(validateAiDraft('Sign In', 0));
  assert.equal(validateAiDraft('', 1), null);
  assert.equal(validateAiDraft('Sign In without a URL', 1), null);
  assert.equal(validateAiDraft('Test sign in at https://example.com.', 0), null);
  for (const url of ['http://example.com', 'https://', 'https://user:password@example.com', 'not a url']) assert.ok(validateAiDraft(`Test ${url}`, 0));
});

test('uses a valid project URL for text-only generation', () => {
  const projectUrl = 'https://www.example.com';
  assert.equal(validateAiDraft('Sign In', 0, projectUrl), null);
  assert.equal(buildAiDraftText('Sign In', AI_DEVICES[0], projectUrl), 'Go to https://www.example.com. Sign In, Device: Desktop Chrome');
  const error = 'Include a valid https:// URL in your prompt or attach an image.';
  for (const url of ['', 'http://www.example.com', 'https://', 'https://user:password@example.com']) {
    assert.equal(validateAiDraft('Sign In', 0, url), error);
  }
  assert.equal(validateAiDraft('Test https://other.example', 0, ''), null);
  assert.equal(buildAiDraftText('Test https://other.example', AI_DEVICES[0], projectUrl), 'Test https://other.example, Device: Desktop Chrome');
  const files = [{ type: 'image/png' }];
  assert.equal(validateAiDraft('Sign In', files.length, projectUrl), null);
  assert.equal(buildAiDraftText('Sign In', AI_DEVICES[0], files.length ? '' : projectUrl), 'Sign In, Device: Desktop Chrome');
  assert.ok(validateAiDraft('', 0, projectUrl));
});

test('maps numeric and textual priorities to mock badges', () => {
  assert.equal(aiPriorityLabel(1), 'Medium');
  assert.equal(aiPriorityLabel(2), 'Critical');
  assert.equal(aiPriorityLabel('critical'), 'Critical');
  assert.equal(aiPriorityLabel(3), 'High');
  assert.equal(aiPriorityLabel(4), 'Low');
  assert.equal(aiPriorityLabel('HIGH'), 'High');
  assert.equal(aiPriorityLabel('Low'), 'Low');
  assert.equal(aiPriorityLabel('medium'), 'Medium');
  assert.equal(aiPriorityLabel('LOW'), 'Low');
  assert.equal(aiPriorityLabel('CRITICAL'), 'Critical');
  assert.equal(aiPriorityLabel('urgent'), 'Medium');
  assert.equal(aiPriorityLabel(null), 'Medium');
});

test('enforces attachment type, count and size defaults', () => {
  const file = { type: 'image/png', size: MAX_AI_FILE_BYTES };
  assert.equal(validateAiFiles(Array(5).fill(file)), null);
  assert.ok(validateAiFiles(Array(6).fill(file)));
  assert.ok(validateAiFiles([{ ...file, size: MAX_AI_FILE_BYTES + 1 }]));
  assert.ok(validateAiFiles([{ type: 'application/pdf', size: 1 }]));
});

test('builds worker content exactly', () => {
  assert.equal(AI_DEVICES.length, 5);
  assert.equal(buildAiDraftText('Sign In', 'Pixel 5', 'https://example.com'), 'Go to https://example.com. Sign In, Device: Pixel 5');
  assert.equal(buildAiDraftText('Test https://other.example', 'iPad', 'https://example.com'), 'Test https://other.example, Device: iPad');
  assert.equal(buildAiDraftText('', 'Desktop Chrome', ''), 'create test cases from these images, Device: Desktop Chrome');
});

test('screenshots mode requires an attached file', () => {
  const message = 'Please provide a screenshot to generate test cases.';
  assert.equal(validateAiDraft(AI_EXAMPLE_PROMPTS.screenshots, 0, 'https://www.example.com', 'screenshots'), message);
  assert.equal(validateAiDraft(AI_EXAMPLE_PROMPTS.screenshots, 1, '', 'screenshots'), null);
});

test('url mode requires a complete https URL without project fallback', () => {
  const message = 'Please provide a complete URL (e.g., https://gamejoy.vn).';
  const projectUrl = 'https://www.example.com';
  for (const url of ['https://', 'https://gamejoy', 'https://user:pass@gamejoy.vn', 'https://gamejoy.', 'http://gamejoy.vn']) {
    assert.equal(validateAiDraft(`Create test cases from URL ${url}`, 0, projectUrl, 'url'), message, url);
  }
  for (const url of ['https://gamejoy.vn', 'https://gamejoy.vn/', 'https://gamejoy.vn.']) {
    assert.equal(validateAiDraft(`Create test cases from URL ${url}`, 0, '', 'url'), null, url);
  }
  assert.equal(validateAiDraft('Create test cases from URL https://', 1, projectUrl, 'url'), message);
  assert.equal(buildAiDraftText('Check the login page', 'iPad', projectUrl, 'url'), 'Check the login page, Device: iPad');
  assert.equal(buildAiDraftText('Check the login page', 'iPad', projectUrl, null), 'Go to https://www.example.com. Check the login page, Device: iPad');
  assert.equal(validateAiDraft('Sign In', 0, projectUrl, null), null);
});

test('example prompts never discard typed text', () => {
  const screenshots = AI_EXAMPLE_PROMPTS.screenshots;
  const url = AI_EXAMPLE_PROMPTS.url;
  assert.deepEqual(applyAiExamplePrompt('', 'url'), { text: url, caret: url.length });
  assert.deepEqual(applyAiExamplePrompt('   ', 'screenshots'), { text: screenshots, caret: screenshots.length });
  assert.deepEqual(applyAiExamplePrompt(screenshots, 'url'), { text: url, caret: url.length });
  assert.deepEqual(applyAiExamplePrompt(url, 'screenshots'), { text: screenshots, caret: screenshots.length });
  assert.deepEqual(applyAiExamplePrompt('Check checkout', 'url'), { text: `${url}\nCheck checkout`, caret: url.length });
  assert.equal(url.slice(0, applyAiExamplePrompt('Check checkout', 'url').caret).endsWith('https://'), true);
});

test('creates session, uploads attachments, sends keys and polls status', async () => {
  const calls = [];
  const signal = new AbortController().signal;
  const request = async (path, options = {}) => {
    calls.push([path, options.method ?? 'GET', options.body]);
    if (path.endsWith('/sessions')) return { data: { session: { id: 11, status: 'draft' } } };
    if (path.endsWith('/presign')) return { data: { url: 'https://uploads.example/file', key: 'ai/key.png' } };
    if (path.endsWith('/messages')) return { data: { session: { id: 11, status: 'processing' } } };
    return { data: { session: { id: 11, status: 'failed', error_message: 'Worker failed' } } };
  };
  const uploads = [];
  const api = createAiTestGenerationApi(request, async (url, options) => { uploads.push([url, options.method, options.credentials]); return { ok: true }; });
  const file = new File(['png'], 'screen.png', { type: 'image/png' });
  const session = await api.createSession('475', signal);
  assert.equal(await api.uploadAttachment('475', session.id, file, signal), 'ai/key.png');
  await api.sendMessage('475', session.id, 'content', ['ai/key.png'], signal);
  const result = await api.getSession('475', session.id, signal);
  assert.deepEqual(calls.map(([path, method]) => [path, method]), [
    ['/projects/475/ai-test-generation/sessions', 'POST'],
    ['/projects/475/ai-test-generation/sessions/11/attachments/presign', 'POST'],
    ['/projects/475/ai-test-generation/sessions/11/messages', 'POST'],
    ['/projects/475/ai-test-generation/sessions/11', 'GET'],
  ]);
  assert.deepEqual(JSON.parse(calls[0][2]), { title: 'Generate with AI' });
  assert.deepEqual(JSON.parse(calls[1][2]), { filename: 'screen.png', content_type: 'image/png' });
  assert.deepEqual(JSON.parse(calls[2][2]), { content: 'content', attachment_keys: ['ai/key.png'] });
  assert.deepEqual(uploads, [['https://uploads.example/file', 'PUT', 'omit']]);
  assert.deepEqual(result, { id: '11', status: 'failed', errorMessage: 'Worker failed', assistantMessage: null, proposal: null, committedTestCaseTempIds: [] });
  assert.ok(calls.every(([path]) => !path.includes('discover-worker/callback')));
});

test('validates response shapes and terminal statuses', () => {
  assert.throws(() => adaptAiSession({ data: {} }));
  assert.equal(isAiTerminal('processing'), false);
  assert.equal(isAiTerminal('ready'), true);
  assert.equal(isAiTerminal('failed'), true);
});

const proposalFixture = {
  folders: [{ tempId: 'f1', name: 'Login' }],
  sharedSteps: [],
  testCases: ['tc1', 'tc2'].map(tempId => ({ tempId, folderTempId: 'f1', title: tempId, preconditions: 'Signed out', description: 'Check login', tags: ['auth'], priority: 'high', stepResults: [{ step: 'Open page', result: 'Page shown' }, { step: 'Sign in', result: 'Signed in' }] })),
};

test('pluralizes counts and step labels', () => {
  assert.equal(pluralize(1, 'Test Case'), '1 Test Case');
  assert.equal(pluralize(4, 'Test Case'), '4 Test Cases');
  assert.equal(pluralize(0, 'Shared Step'), '0 Shared Steps');
  assert.equal(pluralize(1, 'scenario'), '1 scenario');
  assert.equal(pluralize(2, 'person', 'people'), '2 people');
  assert.equal(stepsAndResultsLabel(1), '1 step and result');
  assert.equal(stepsAndResultsLabel(5), '5 steps and results');
  assert.equal(stepsAndResultsLabel(0), '0 steps and results');
});

test('builds the ordered step sequence with shared steps resolved', () => {
  const sharedSteps = [{ tempId: 'ss1', title: 'App/Website Launch', steps: [{ order: 1, step: 'Open app', result: 'App open' }, { step: 'Accept cookies', result: null }] }];
  const testCase = {
    stepResults: [{ order: 4, step: 'Four', result: 'R4' }, { order: 1, step: 'One', result: 'R1' }, { order: 3, step: 'Three' }],
    sharedStepRefs: [{ sharedStepTempId: 'ss1', order: 2 }, { sharedStepTempId: 'missing', order: 5 }],
  };
  const sequence = buildAiStepSequence(testCase, sharedSteps);
  assert.deepEqual(sequence.map(item => item.kind === 'step' ? item.step : item.title), ['One', 'App/Website Launch', 'Three', 'Four']);
  assert.deepEqual(sequence[1], { kind: 'shared', order: 2, title: 'App/Website Launch', steps: [{ step: 'Open app', result: 'App open' }, { step: 'Accept cookies', result: null }] });
  const unordered = buildAiStepSequence({ stepResults: [{ step: 'A' }, { order: 2, step: 'B' }, { step: 'C' }, { order: 1, step: 'D' }] }, []);
  assert.deepEqual(unordered.map(item => item.step), ['D', 'B', 'A', 'C']);
  assert.deepEqual(buildAiStepSequence({ stepResults: [], sharedStepRefs: [{ sharedStepTempId: 'missing' }] }, sharedSteps), []);
});

test('proposals expose shared steps and references, defaulting to none', () => {
  const withShared = aiProposalSchema.parse({
    ...proposalFixture,
    sharedSteps: [{ tempId: 'ss1', title: 'Log in', steps: [{ order: 1, step: 'Open login', result: null }, { order: 2, step: 'Submit', result: 'Signed in' }] }, { tempId: 'ss2', title: 'Log out' }],
    testCases: [{ ...proposalFixture.testCases[0], sharedStepRefs: [{ sharedStepTempId: 'ss1', order: 1 }] }],
  });
  assert.equal(withShared.sharedSteps.length, 2);
  assert.equal(withShared.sharedSteps[0].steps[1].result, 'Signed in');
  assert.deepEqual(withShared.sharedSteps[1].steps, []);
  assert.deepEqual(withShared.testCases[0].sharedStepRefs, [{ sharedStepTempId: 'ss1', order: 1 }]);
  const { sharedSteps: _omitted, ...withoutShared } = proposalFixture;
  const plain = aiProposalSchema.parse(withoutShared);
  assert.deepEqual(plain.sharedSteps, []);
  assert.deepEqual(plain.testCases[0].sharedStepRefs, []);
  assert.throws(() => aiProposalSchema.parse({ ...proposalFixture, sharedSteps: [{ title: 'Missing id' }] }));
});

test('ready proposals retain recap, details and ordered steps', () => {
  const ready = adaptAiSession({ data: { session: { id: 11, status: 'ready', assistant_message: 'Two login tests', proposal: proposalFixture } } });
  assert.equal(ready.assistantMessage, 'Two login tests');
  assert.equal(ready.proposal.folders[0].name, 'Login');
  assert.equal(ready.proposal.testCases[0].stepResults[1].result, 'Signed in');
  assert.throws(() => aiProposalSchema.parse({ ...proposalFixture, testCases: [{ title: 'Missing id' }] }));
});

test('ready proposals accept null or missing step results', () => {
  const testCases = ['tc1', 'tc2', 'tc3', 'tc4', 'tc5'].map(tempId => ({ tempId, folderTempId: 'f1', title: tempId, stepResults: [{ step: 'Open homepage', order: 1, result: 'Homepage shown' }] }));
  testCases[0].stepResults = [{ step: 'Scroll to the bottom of the homepage.', order: 1, result: null }, { step: 'Observe footer', order: 2 }];
  const proposal = { ...proposalFixture, testCases };
  assert.doesNotThrow(() => aiProposalSchema.parse(proposal));
  const ready = adaptAiSession({ data: { session: { id: 12, status: 'ready', proposal } } });
  assert.equal(ready.status, 'ready');
  assert.equal(ready.proposal.testCases.length, 5);
  assert.equal(ready.proposal.testCases[0].stepResults[0].result, null);
  assert.equal(ready.proposal.testCases[0].stepResults[1].result, undefined);
});

test('acceptance filters exports and creates exact commit bodies', () => {
  const proposal = aiProposalSchema.parse(proposalFixture);
  assert.deepEqual(aiCommitBody(proposal, ['tc1', 'tc2']), { accepted_test_case_temp_ids: ['tc1', 'tc2'] });
  assert.deepEqual(aiCommitBody(proposal, ['tc2']), { accepted_test_case_temp_ids: ['tc2'] });
  assert.throws(() => aiCommitBody(proposal, []));
  const downloaded = selectAiProposal(proposal, ['tc2']);
  assert.deepEqual(downloaded.testCases.map(item => item.tempId), ['tc2']);
  assert.equal(downloaded.folders[0].tempId, 'f1');
  assert.equal(proposal.testCases.length, 2);
});

test('sessions expose committed test case ids, defaulting to none', () => {
  const committed = adaptAiSession({ data: { session: { id: 11, status: 'ready', proposal: proposalFixture, committed_test_case_temp_ids: ['tc1'] } } });
  assert.deepEqual(committed.committedTestCaseTempIds, ['tc1']);
  const fresh = adaptAiSession({ data: { session: { id: 11, status: 'ready', proposal: proposalFixture } } });
  assert.deepEqual(fresh.committedTestCaseTempIds, []);
});

test('commit always sends explicit ids and returns counts with committed ids', async () => {
  const calls = [];
  const responses = [
    { success: true, data: { folders: 1, shared_steps: 0, test_cases: 1, committed_test_case_temp_ids: ['tc1'] } },
    { data: { counts: { folders: 0, shared_steps: 0, test_cases: 1 } } },
    { data: { folders: 0, shared_steps: 0, test_cases: 1 } },
  ];
  const api = createAiTestGenerationApi(async (path, options) => {
    calls.push([path, options]);
    return responses[calls.length - 1];
  });
  const ready = adaptAiSession({ data: { session: { id: 11, status: 'ready', proposal: proposalFixture } } });
  const signal = new AbortController().signal;
  const first = await api.commit('475', ready, ['tc1'], signal);
  assert.deepEqual(first, { counts: { folders: 1, shared_steps: 0, test_cases: 1 }, committedTestCaseTempIds: ['tc1'] });
  assert.equal(calls[0][0], '/projects/475/ai-test-generation/sessions/11/commit');
  assert.equal(calls[0][1].method, 'POST');
  assert.deepEqual(JSON.parse(calls[0][1].body), { accepted_test_case_temp_ids: ['tc1'] });
  const second = await api.commit('475', ready, ['tc1', 'tc2'], signal);
  assert.deepEqual(second.committedTestCaseTempIds, []);
  assert.deepEqual(JSON.parse(calls[1][1].body), { accepted_test_case_temp_ids: ['tc1', 'tc2'] });
  const legacy = await api.commit('475', ready, ['tc2'], signal);
  assert.deepEqual(legacy, { counts: { folders: 0, shared_steps: 0, test_cases: 1 }, committedTestCaseTempIds: [] });
  await assert.rejects(api.commit('475', { ...ready, status: 'processing' }, ['tc1'], signal));
  assert.equal(calls.length, 3);
});

test('commit reads the flat backend shape with committed ids', async () => {
  const api = createAiTestGenerationApi(async () => ({ success: true, data: { folders: 1, shared_steps: 1, test_cases: 1, committed_test_case_temp_ids: ['tc1', 'tc2'] } }));
  const ready = adaptAiSession({ data: { session: { id: 11, status: 'ready', proposal: proposalFixture } } });
  const result = await api.commit('475', ready, ['tc1'], new AbortController().signal);
  assert.deepEqual(result, { counts: { folders: 1, shared_steps: 1, test_cases: 1 }, committedTestCaseTempIds: ['tc1', 'tc2'] });
});

test('commit falls back to nested counts with ids', async () => {
  const api = createAiTestGenerationApi(async () => ({ data: { counts: { folders: 0, shared_steps: 2, test_cases: 3 }, committed_test_case_temp_ids: ['tc2'] } }));
  const ready = adaptAiSession({ data: { session: { id: 11, status: 'ready', proposal: proposalFixture } } });
  const result = await api.commit('475', ready, ['tc2'], new AbortController().signal);
  assert.deepEqual(result, { counts: { folders: 0, shared_steps: 2, test_cases: 3 }, committedTestCaseTempIds: ['tc2'] });
});

test('commit bodies include a target folder only when one is chosen', () => {
  const proposal = aiProposalSchema.parse(proposalFixture);
  const plain = { accepted_test_case_temp_ids: ['tc1'] };
  assert.deepEqual(aiCommitBody(proposal, ['tc1'], {}), plain);
  assert.deepEqual(aiCommitBody(proposal, ['tc1'], { targetFolderId: '' }), plain);
  assert.deepEqual(aiCommitBody(proposal, ['tc1'], { targetFolderId: null }), plain);
  assert.deepEqual(aiCommitBody(proposal, ['tc1'], { targetFolderId: '42' }), { accepted_test_case_temp_ids: ['tc1'], target_folder_id: 42 });
  assert.throws(() => aiCommitBody(proposal, [], { targetFolderId: '42' }));
});

test('commit forwards the chosen target folder', async () => {
  const bodies = [];
  const api = createAiTestGenerationApi(async (_path, options) => {
    bodies.push(JSON.parse(options.body));
    return { data: { folders: 0, shared_steps: 0, test_cases: 1 } };
  });
  const ready = adaptAiSession({ data: { session: { id: 11, status: 'ready', proposal: proposalFixture } } });
  const signal = new AbortController().signal;
  await api.commit('475', ready, ['tc1'], signal, { targetFolderId: '7' });
  await api.commit('475', ready, ['tc2'], signal, { targetFolderId: '' });
  assert.deepEqual(bodies, [{ accepted_test_case_temp_ids: ['tc1'], target_folder_id: 7 }, { accepted_test_case_temp_ids: ['tc2'] }]);
});

test('priority values follow SmartQA numbering and edit order', () => {
  assert.deepEqual(AI_PRIORITY_OPTIONS.map(option => [option.label, option.value]), [['Critical', 2], ['High', 3], ['Medium', 1], ['Low', 4]]);
  assert.equal(aiPriorityValue('critical'), 2);
  assert.equal(aiPriorityValue('High'), 3);
  assert.equal(aiPriorityValue(4), 4);
  assert.equal(aiPriorityValue('3'), 3);
  assert.equal(aiPriorityValue('urgent'), 1);
  assert.equal(aiPriorityValue(null), 1);
  assert.equal(aiPriorityValue(undefined), 1);
});

test('tags are trimmed, deduplicated and stripped of empty values', () => {
  assert.deepEqual(normalizeTags([' home ', 'UI', '', '   ', 'home', 'UI', 'ui']), ['home', 'UI', 'ui']);
  assert.deepEqual(normalizeTags([]), []);
});

test('commit bodies include overrides only for accepted, edited test cases', () => {
  const proposal = aiProposalSchema.parse(proposalFixture);
  const overrides = {
    tc1: { title: 'Home page Unlogged v2', description: '', priority: 3, tags: ['home', 'UI'] },
    tc2: { title: 'Other', description: 'Changed', priority: 2, tags: [] },
    missing: { title: 'Ghost', description: '', priority: 1, tags: [] },
  };
  assert.deepEqual(aiCommitBody(proposal, ['tc1'], { overrides }), {
    accepted_test_case_temp_ids: ['tc1'],
    test_case_overrides: { tc1: { title: 'Home page Unlogged v2', description: '', priority: 3, tags: ['home', 'UI'] } },
  });
  assert.deepEqual(aiCommitBody(proposal, ['tc2'], { overrides: { tc1: overrides.tc1 } }), { accepted_test_case_temp_ids: ['tc2'] });
  assert.deepEqual(aiCommitBody(proposal, ['tc1'], { overrides: {} }), { accepted_test_case_temp_ids: ['tc1'] });
  assert.deepEqual(aiCommitBody(proposal, ['tc1', 'tc2'], { targetFolderId: '9', overrides: { tc2: overrides.tc2 } }), {
    accepted_test_case_temp_ids: ['tc1', 'tc2'],
    target_folder_id: 9,
    test_case_overrides: { tc2: overrides.tc2 },
  });
});

test('commit forwards test case overrides in the request body', async () => {
  const bodies = [];
  const api = createAiTestGenerationApi(async (_path, options) => {
    bodies.push(JSON.parse(options.body));
    return { data: { folders: 0, shared_steps: 0, test_cases: 1 } };
  });
  const ready = adaptAiSession({ data: { session: { id: 11, status: 'ready', proposal: proposalFixture } } });
  const override = { title: 'Renamed', description: '', priority: 3, tags: ['UI'] };
  await api.commit('475', ready, ['tc1'], new AbortController().signal, { overrides: { tc1: override, tc2: override } });
  assert.deepEqual(bodies, [{ accepted_test_case_temp_ids: ['tc1'], test_case_overrides: { tc1: override } }]);
});

test('folder options flatten depth-first with indentation', () => {
  const tree = [
    { id: '1', name: 'Auth', children: [{ id: '2', name: 'Login', children: [{ id: '3', name: 'SSO', children: [] }] }] },
    { id: '4', name: 'erika', children: [] },
  ];
  assert.deepEqual(flattenAiFolderOptions(tree), [
    { id: '1', name: 'Auth', label: 'Auth' },
    { id: '2', name: 'Login', label: '\u00A0\u00A0Login' },
    { id: '3', name: 'SSO', label: '\u00A0\u00A0\u00A0\u00A0SSO' },
    { id: '4', name: 'erika', label: 'erika' },
  ]);
  assert.deepEqual(flattenAiFolderOptions([]), []);
});

test('target folder keeps the user choice and falls back when it disappears', () => {
  const options = flattenAiFolderOptions([{ id: '4', name: 'erika', children: [] }, { id: '5', name: 'Cart' }]);
  assert.equal(resolveAiTargetFolder(undefined, '4', options), '4');
  assert.equal(resolveAiTargetFolder(undefined, '99', options), '');
  assert.equal(resolveAiTargetFolder(undefined, null, options), '');
  assert.equal(resolveAiTargetFolder('5', '4', options), '5');
  assert.equal(resolveAiTargetFolder('', '4', options), '');
  assert.equal(resolveAiTargetFolder('99', '4', options), '4');
  assert.equal(resolveAiTargetFolder('99', null, options), '');
});
