export const AI_DEVICES = ['Desktop Chrome', 'Desktop Firefox', 'iPhone 13', 'Pixel 5', 'iPad'] as const;
export const MAX_AI_FILES = 5;
export const MAX_AI_FILE_BYTES = 10 * 1024 * 1024;

export function validateAiFiles(files: ReadonlyArray<Pick<File, 'type' | 'size'>>): string | null {
  if (files.length > MAX_AI_FILES) return 'Select up to 5 files.';
  if (files.some(file => !['image/png', 'image/jpeg', 'image/webp'].includes(file.type))) return 'Only PNG, JPEG and WebP images are supported.';
  if (files.some(file => file.size > MAX_AI_FILE_BYTES)) return 'Each file must be 10 MB or smaller.';
  return null;
}

export type AiPromptMode = 'screenshots' | 'url';

export const AI_EXAMPLE_PROMPTS: Record<AiPromptMode, string> = {
  screenshots: 'Create test cases from screenshots. ',
  url: 'Create test cases from URL https://',
};

export function applyAiExamplePrompt(current: string, mode: AiPromptMode): { text: string; caret: number } {
  const example = AI_EXAMPLE_PROMPTS[mode];
  const untouched = !current.trim() || Object.values(AI_EXAMPLE_PROMPTS).includes(current);
  return { text: untouched ? example : `${example}\n${current}`, caret: example.length };
}

function hasCompleteHttpsUrl(prompt: string): boolean {
  return (prompt.match(/https:\/\/[^\s<>"']+/g) ?? []).some(value => {
    try {
      const url = new URL(value.replace(/[.,;!?)]*$/, ''));
      const labels = url.hostname.split('.');
      return url.protocol === 'https:' && labels.length > 1 && labels.every(Boolean) && !url.username && !url.password;
    } catch { return false; }
  });
}

export function validateAiDraft(prompt: string, fileCount: number, projectUrl?: string, mode?: AiPromptMode | null): string | null {
  if (mode === 'screenshots') return fileCount ? null : 'Please provide a screenshot to generate test cases.';
  if (mode === 'url') return hasCompleteHttpsUrl(prompt) ? null : 'Please provide a complete URL (e.g., https://gamejoy.vn).';
  if (!prompt.trim() && !fileCount) return 'Describe the test cases you want to create.';
  if (fileCount) return null;
  const urls = prompt.match(/https:\/\/[^\s<>"']+/g) ?? [];
  const valid = urls.some(value => {
    try {
      const url = new URL(value.replace(/[.,;!?)]*$/, ''));
      return url.protocol === 'https:' && Boolean(url.hostname) && !url.username && !url.password;
    } catch { return false; }
  });
  if (valid) return null;
  try {
    const value = projectUrl?.trim() ?? '';
    const url = new URL(value);
    if (value.startsWith('https://') && url.protocol === 'https:' && url.hostname && !url.username && !url.password) return null;
  } catch {
    return 'Include a valid https:// URL in your prompt or attach an image.';
  }
  return 'Include a valid https:// URL in your prompt or attach an image.';
}

export type AiPriorityLabel = 'Critical' | 'High' | 'Medium' | 'Low';
export type AiPriorityValue = 1 | 2 | 3 | 4;

export const AI_PRIORITY_OPTIONS: { value: AiPriorityValue; label: AiPriorityLabel }[] = [
  { value: 2, label: 'Critical' },
  { value: 3, label: 'High' },
  { value: 1, label: 'Medium' },
  { value: 4, label: 'Low' },
];

export function aiPriorityValue(priority: string | number | null | undefined): AiPriorityValue {
  const text = String(priority ?? '').trim().toLowerCase();
  const match = AI_PRIORITY_OPTIONS.find(option => option.value === Number(text) || option.label.toLowerCase() === text);
  return match?.value ?? 1;
}

export function aiPriorityLabel(priority: string | number | null | undefined): AiPriorityLabel {
  const value = aiPriorityValue(priority);
  return AI_PRIORITY_OPTIONS.find(option => option.value === value)?.label ?? 'Medium';
}

export function normalizeTags(tags: string[]): string[] {
  const result: string[] = [];
  for (const tag of tags) {
    const trimmed = tag.trim();
    if (trimmed && !result.includes(trimmed)) result.push(trimmed);
  }
  return result;
}

export function buildAiDraftText(prompt: string, device: string, baseUrl: string, mode?: AiPromptMode | null): string {
  const text = prompt.trim() || 'create test cases from these images';
  const prefix = mode !== 'url' && baseUrl.trim() && !text.includes('https://') ? `Go to ${baseUrl.trim()}. ` : '';
  return `${prefix}${text}, Device: ${device}`;
}

export function pluralize(count: number, singular: string, plural = `${singular}s`): string {
  return `${count} ${count === 1 ? singular : plural}`;
}

export function stepsAndResultsLabel(count: number): string {
  return pluralize(count, 'step and result', 'steps and results');
}

interface AiStepInput { order?: number; step: string; result?: string | null }
interface AiSharedStepInput { tempId: string; title: string; steps: AiStepInput[] }
interface AiTestCaseStepsInput { stepResults: AiStepInput[]; sharedStepRefs?: { sharedStepTempId: string; order?: number }[] }

export type AiStepSequenceItem =
  | { kind: 'step'; order?: number; step: string; result?: string | null }
  | { kind: 'shared'; order?: number; title: string; steps: { step: string; result?: string | null }[] };

export function buildAiStepSequence(testCase: AiTestCaseStepsInput, sharedSteps: AiSharedStepInput[]): AiStepSequenceItem[] {
  const items: AiStepSequenceItem[] = testCase.stepResults.map(({ order, step, result }) => ({ kind: 'step', order, step, result }));
  for (const ref of testCase.sharedStepRefs ?? []) {
    const shared = sharedSteps.find(item => item.tempId === ref.sharedStepTempId);
    if (shared) items.push({ kind: 'shared', order: ref.order, title: shared.title, steps: shared.steps.map(({ step, result }) => ({ step, result })) });
  }
  const ordered = items.filter(item => item.order !== undefined).sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  return [...ordered, ...items.filter(item => item.order === undefined)];
}

interface AiFolderNode { id: string; name: string; children?: AiFolderNode[] }
export interface AiFolderOption { id: string; name: string; label: string }

export function flattenAiFolderOptions(folders: AiFolderNode[], depth = 0): AiFolderOption[] {
  return folders.flatMap(folder => [
    { id: folder.id, name: folder.name, label: `${'\u00A0\u00A0'.repeat(depth)}${folder.name}` },
    ...flattenAiFolderOptions(folder.children ?? [], depth + 1),
  ]);
}

export function resolveAiTargetFolder(chosen: string | undefined, defaultFolderId: string | null | undefined, options: AiFolderOption[]): string {
  const exists = (id: string) => options.some(option => option.id === id);
  if (chosen !== undefined && (chosen === '' || exists(chosen))) return chosen;
  return defaultFolderId && exists(defaultFolderId) ? defaultFolderId : '';
}
