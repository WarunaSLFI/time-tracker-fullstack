/**
 * Application-wide configuration values.
 */
import type { Theme } from './types.ts';

/** Base URL of the REST API. Set VITE_API_URL in .env; defaults to the local server. */
export const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3010';

/** ID of the single options record used by the application. */
export const OPTIONS_ID = 1;

/** Maximum lengths for user-entered names. */
export const MAX_TASK_NAME_LENGTH = 100;
export const MAX_TAG_NAME_LENGTH = 40;

/** Maximum number of days that can be shown in the bar chart at once. */
export const MAX_CHART_DAYS = 93;

/** Timestamp types used by the API: 0 = activation (start), 1 = deactivation (end). */
export const TIMESTAMP_TYPE = Object.freeze({
  START: 0,
  END: 1,
});

/** Themes supported by the application. The value is what is stored via the API. */
export const THEMES: readonly { value: Theme; label: string }[] = Object.freeze([
  { value: 'default', label: 'Light (default)' },
  { value: 'dark', label: 'Dark' },
  { value: 'contrast', label: 'High contrast' },
]);
