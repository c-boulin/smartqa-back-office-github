import { z } from 'zod';

export const aiProposalSchema = z.object({
  folders: z.array(z.object({ tempId: z.string().min(1), name: z.string() }).passthrough()),
  testCases: z.array(z.object({
    tempId: z.string().min(1),
    folderTempId: z.string().nullable().optional(),
    title: z.string(),
    preconditions: z.string().nullable().optional(),
    description: z.string().nullable().optional(),
    tags: z.array(z.string()).optional(),
    priority: z.union([z.string(), z.number()]).nullable().optional(),
    stepResults: z.array(z.object({ order: z.number().int().optional(), step: z.string(), result: z.string().nullable().optional() }).passthrough()),
    sharedStepRefs: z.array(z.object({ sharedStepTempId: z.string(), order: z.number().int().optional() }).passthrough()).optional().default([]),
  }).passthrough()),
  sharedSteps: z.array(z.object({
    tempId: z.string().min(1),
    title: z.string(),
    steps: z.array(z.object({ order: z.number().int().optional(), step: z.string(), result: z.string().nullable().optional() }).passthrough()).default([]),
  }).passthrough()).optional().default([]),
}).passthrough().refine(proposal => new Set(proposal.testCases.map(item => item.tempId)).size === proposal.testCases.length, 'Duplicate test case identifiers');

export type AiTestProposal = z.infer<typeof aiProposalSchema>;

export function selectAiProposal(proposal: AiTestProposal, acceptedIds: string[]): AiTestProposal {
  const ids = new Set(acceptedIds);
  return { ...proposal, testCases: proposal.testCases.filter(item => ids.has(item.tempId)) };
}

export interface AiTestCaseOverride {
  title: string;
  description: string;
  priority: number;
  tags: string[];
}

export interface AiCommitOptions {
  targetFolderId?: string | null;
  overrides?: Record<string, AiTestCaseOverride>;
}

interface AiCommitBody {
  accepted_test_case_temp_ids: string[];
  target_folder_id?: number;
  test_case_overrides?: Record<string, AiTestCaseOverride>;
}

export function aiCommitBody(proposal: AiTestProposal, acceptedIds: string[], options: AiCommitOptions = {}): AiCommitBody {
  const selected = selectAiProposal(proposal, acceptedIds).testCases;
  if (!selected.length) throw new Error('Accept at least one test case.');
  const body: AiCommitBody = { accepted_test_case_temp_ids: selected.map(item => item.tempId) };
  if (options.targetFolderId) body.target_folder_id = Number(options.targetFolderId);
  const overrides = Object.fromEntries(selected.flatMap(item => {
    const override = options.overrides?.[item.tempId];
    return override ? [[item.tempId, override]] : [];
  }));
  if (Object.keys(overrides).length) body.test_case_overrides = overrides;
  return body;
}

export const aiCommitCountsSchema = z.object({ folders: z.number().int().nonnegative(), shared_steps: z.number().int().nonnegative(), test_cases: z.number().int().nonnegative() });
export type AiCommitCounts = z.infer<typeof aiCommitCountsSchema>;
