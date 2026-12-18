import type { AiExecuteDevice } from '../../services/aiExecuteApi';

export const PROMPT_MAX = 500;
export const URL_PREFIX = 'https://';

export const DEVICE_OPTIONS: ReadonlyArray<{ value: AiExecuteDevice; label: string }> = [
  { value: 'Desktop Chrome', label: 'Desktop - Chrome' },
  { value: 'iPhone 12', label: 'iPhone 12' },
  { value: 'iPad', label: 'iPad' },
  { value: 'Samsung Galaxy S21', label: 'Samsung Galaxy S21' },
];

export interface PromptTemplate {
  id: string;
  label: string;
  text: string;
}

export const PROMPT_TEMPLATES: ReadonlyArray<PromptTemplate> = [
  {
    id: 'login-flow',
    label: 'Login flow',
    text: 'Open the home page, accept cookies, and check that clicking Sign in opens the sign-in form.',
  },
  {
    id: 'home-page-unlogged',
    label: 'Home page unlogged',
    text: 'Open the home page without signing in. Accept cookies if a banner is shown. Verify the main header, the navigation and the main content are visible.',
  },
  {
    id: 'search-filter',
    label: 'Search + filter',
    text: 'Open the home page. Search for a keyword. Apply a filter. Verify the result list updates.',
  },
];

export function deviceLabel(value: string | null | undefined): string {
  return DEVICE_OPTIONS.find(option => option.value === value)?.label ?? value ?? '—';
}
