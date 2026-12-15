/** TEMP(bolt-overview) — categories whose project_ids are resolved at runtime from the projects API. */
export type OverviewProjectScope = 'sb' | 'bolt';

export interface OverviewCategoryMeta {
  id: string;
  label: string;
  repoNames: string[];
  /** TEMP(bolt-overview) — set for SB/Bolt, which are sent as project_ids only. */
  projectScope?: OverviewProjectScope;
  enabled: boolean;
}

/** TEMP(bolt-overview) — SB scope is QATESmartbuilder minus the Bolt projects. */
export const TEMP_SB_OVERVIEW_REPO_NAME = 'QATESmartbuilder';

/**
 * TEMP(bolt-overview) — Bolt projects are identified by title, never by id: ids differ per environment.
 * TODO(remove): replace with real Bolt gitlab repoNames when the QATE Bolt repo exists
 */
const TEMP_BOLT_OVERVIEW_PROJECT_TITLES = [
  'Bravigo',
  'WinInfinity',
  'Condorito',
  // Prod uses the same display title for each market (country on the project row).
  'Busuu',
  'Busuu ES',
  'Busuu AZ',
  'Busuu GE',
  'Busuu KW',
  'Blacknut',
  'Youscribe',
  'YouScribe',
];

const normalizeTitle = (title: string) => title.trim().toLowerCase();
const BOLT_TITLES = new Set(TEMP_BOLT_OVERVIEW_PROJECT_TITLES.map(normalizeTitle));

/** Matches Busuu market projects (title variants: `Busuu`, `Busuu ES`, `Busuu - ES`, etc.). */
const BOLT_BUSUU_TITLE = /^busuu(?:[\s\-–—]*(es|az|ge|kw))?$/;

/** Bolt DV Content suites on QATESmartbuilder (title alone is not always distinctive). */
const TEMP_BOLT_OVERVIEW_TEST_SUITE_NAMES = [
  'TBusuuSuite.robot',
  'TBlacknutSuite.robot',
  'TYouscribeSuite.robot',
];

const BOLT_TEST_SUITE_NAMES = new Set(
  TEMP_BOLT_OVERVIEW_TEST_SUITE_NAMES.map(name => name.trim().toLowerCase()),
);

export function isTempBoltProjectTitle(title: unknown): boolean {
  if (typeof title !== 'string') {
    return false;
  }
  const normalized = normalizeTitle(title);

  return BOLT_TITLES.has(normalized) || BOLT_BUSUU_TITLE.test(normalized);
}

export function isTempBoltOverviewProject(
  attributes: { title?: unknown; testSuiteName?: unknown } | undefined,
): boolean {
  if (attributes === undefined) {
    return false;
  }
  if (isTempBoltProjectTitle(attributes.title)) {
    return true;
  }
  if (typeof attributes.testSuiteName !== 'string') {
    return false;
  }
  return BOLT_TEST_SUITE_NAMES.has(attributes.testSuiteName.trim().toLowerCase());
}

export const OVERVIEW_CATEGORIES: OverviewCategoryMeta[] = [
  { id: 'sb', label: 'DV Content by SB', repoNames: [], projectScope: 'sb', enabled: true },
  { id: 'dvs', label: 'DV Content by DVS', repoNames: ['QATEconf', 'QATEgraph'], enabled: true },
  // TEMP(bolt-overview) — TODO(remove): replace with real Bolt gitlab repoNames when the QATE Bolt repo exists
  { id: 'bolt', label: 'DV Content by Bolt', repoNames: [], projectScope: 'bolt', enabled: true },
  // The API matches gitlab_project_name exactly, so both known spellings are sent.
  { id: 'games', label: 'Games Hub', repoNames: ['QATEgamestest', 'qategamestest'], enabled: true },
  // The API matches gitlab_project_name by trailing slug (case-insensitive); both spellings are listed like Games.
  { id: 'ai-agent', label: 'AI Agent', repoNames: ['QATEAiMcp', 'qateaimcp'], enabled: true },
  { id: 'landing', label: 'Landing Page', repoNames: [], enabled: false },
];

export function findOverviewCategory(id: string | null): OverviewCategoryMeta | null {
  if (id === null) return null;
  return OVERVIEW_CATEGORIES.find(category => category.id === id && category.enabled) ?? null;
}

const toRepoKeySet = (names: string[]) => new Set(names.map(name => name.trim().toLowerCase()));

export function overviewCategoryLabelForRepos(repoNames: string[]): string | null {
  if (repoNames.length === 0) return null;
  const target = toRepoKeySet(repoNames);
  for (const category of OVERVIEW_CATEGORIES) {
    const candidate = toRepoKeySet(category.repoNames);
    if (candidate.size !== target.size) continue;
    if ([...candidate].every(name => target.has(name))) return category.label;
  }
  return null;
}
