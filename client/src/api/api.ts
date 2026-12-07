/**
 * Thin wrapper around the Time Tracker REST API.
 * Every function returns a promise that resolves with the parsed JSON
 * response, or rejects with an Error describing what went wrong.
 */
import { API_BASE_URL, OPTIONS_ID } from '../config.ts';
import type { ApiIdResponse, ApiOptionFields, ApiOptions, ApiTag, ApiTask, ApiTimestamp, TimestampType } from '../types.ts';

/**
 * Sends a request to the API and parses the JSON response.
 * @param path Path relative to the API base URL, e.g. "/tasks".
 * @returns The parsed response body (or null if it was empty), in the format
 *          given by the type parameter (unknown when the caller does not use it).
 */
async function request<T = unknown>(path: string, { method = 'GET', body }: { method?: string, body?: object } = {}) {
  const fetchOptions: RequestInit & { headers: Record<string, string> } = { method, headers: {} };
  if (body !== undefined) {
    fetchOptions.headers['Content-Type'] = 'application/json';
    fetchOptions.body = JSON.stringify(body);
  }

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, fetchOptions);
  } catch {
    // fetch() only rejects on network level problems (e.g. server not running).
    throw new Error(`Could not connect to the server at ${API_BASE_URL}. Is the server running?`);
  }

  const text = await response.text();
  let data: unknown = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = null;
    }
  }

  // The server reports some errors with an "error" property even when the status is 200.
  const errorData = data && typeof data === 'object' && 'error' in data ? data : null;
  if (!response.ok || errorData) {
    const reason = errorData?.error ?? `HTTP status ${response.status}`;
    throw new Error(`The server could not handle the request (${method} ${path}): ${reason}`);
  }
  // The response is trusted to follow the API contract (docs/API.md).
  return data as T;
}

/* ---------- Tags ---------- */

export const fetchTags = () => request<ApiTag[]>('/tags');

/** Creates a tag and resolves with the id of the new tag. */
export const createTag = async (name: string) => {
  const result = await request<ApiIdResponse>('/tags', { method: 'POST', body: { name, additional_data: '' } });
  return Number(result.id);
};

export const updateTag = (id: number, changes: Partial<ApiTag>) => request(`/tags/${id}`, { method: 'PATCH', body: changes });

export const deleteTag = (id: number) => request(`/tags/${id}`, { method: 'DELETE' });

/* ---------- Tasks ---------- */

export const fetchTasks = () => request<ApiTask[]>('/tasks');

/**
 * Creates a task and resolves with the id of the new task.
 * @param name Task name.
 * @param tags Comma-separated tag ids, e.g. "1,4".
 */
export const createTask = async (name: string, tags: string) => {
  const result = await request<ApiIdResponse>('/tasks', { method: 'POST', body: { name, tags, additional_data: '' } });
  return Number(result.id);
};

export const updateTask = (id: number, changes: Partial<ApiTask>) => request(`/tasks/${id}`, { method: 'PATCH', body: changes });

export const deleteTask = (id: number) => request(`/tasks/${id}`, { method: 'DELETE' });

/* ---------- Timestamps ---------- */

export const fetchTimestamps = () => request<ApiTimestamp[]>('/timestamps');

/** Fetches all the timestamps (activations and deactivations) of one task. */
export const fetchTimestampsForTask = (taskId: number) => request<ApiTimestamp[]>(`/timesfortask/${taskId}`);

/**
 * Creates a timestamp and resolves with the id of the new timestamp.
 * @param timestamp Local time in the format "YYYY-MM-DD HH:mm:ss.SSS".
 * @param task Id of the related task.
 * @param type 0 = activation, 1 = deactivation.
 */
export const createTimestamp = async (timestamp: string, task: number, type: TimestampType) => {
  const result = await request<ApiIdResponse>('/timestamps', { method: 'POST', body: { timestamp, task, type } });
  return Number(result.id);
};

export const updateTimestamp = (id: number, changes: Partial<ApiTimestamp>) =>
  request(`/timestamps/${id}`, { method: 'PATCH', body: changes });

export const deleteTimestamp = (id: number) => request(`/timestamps/${id}`, { method: 'DELETE' });

/* ---------- Options ---------- */

/** Resolves with the options record, or null if it does not exist yet. */
export const fetchOptions = async () => {
  try {
    return await request<ApiOptions>(`/options/${OPTIONS_ID}`);
  } catch (error) {
    // A missing options record is not fatal: defaults are used and the record is created on save.
    if (error instanceof Error && error.message.includes('Item not found')) {
      return null;
    }
    throw error;
  }
};

/** Updates some fields of the existing options record. */
export const updateOptions = (changes: Partial<ApiOptionFields>) =>
  request(`/options/${OPTIONS_ID}`, { method: 'PATCH', body: changes });

/** Creates (or fully replaces) the options record. Missing fields get their default values. */
export const replaceOptions = (options: Partial<ApiOptionFields>) =>
  request(`/options/${OPTIONS_ID}`, { method: 'PUT', body: options });
