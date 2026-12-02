/**
 * Thin wrapper around the REST API provided by the course server.
 * Every function returns a promise that resolves with the parsed JSON
 * response, or rejects with an Error describing what went wrong.
 */
import { API_BASE_URL, OPTIONS_ID } from '../config.js';

/**
 * Sends a request to the API and parses the JSON response.
 * @param {string} path Path relative to the API base URL, e.g. "/tasks".
 * @param {{ method?: string, body?: object }} [options]
 * @returns {Promise<any>} The parsed response body (or null if it was empty).
 */
async function request(path, { method = 'GET', body } = {}) {
  const fetchOptions = { method, headers: {} };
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
  let data = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = null;
    }
  }

  // The server reports some errors with an "error" property even when the status is 200.
  if (!response.ok || (data && typeof data === 'object' && 'error' in data)) {
    const reason = data?.error ?? `HTTP status ${response.status}`;
    throw new Error(`The server could not handle the request (${method} ${path}): ${reason}`);
  }
  return data;
}

/* ---------- Tags ---------- */

export const fetchTags = () => request('/tags');

/** Creates a tag and resolves with the id of the new tag. */
export const createTag = async (name) => {
  const result = await request('/tags', { method: 'POST', body: { name, additional_data: '' } });
  return Number(result.id);
};

export const updateTag = (id, changes) => request(`/tags/${id}`, { method: 'PATCH', body: changes });

export const deleteTag = (id) => request(`/tags/${id}`, { method: 'DELETE' });

/* ---------- Tasks ---------- */

export const fetchTasks = () => request('/tasks');

/**
 * Creates a task and resolves with the id of the new task.
 * @param {string} name Task name.
 * @param {string} tags Comma-separated tag ids, e.g. "1,4".
 */
export const createTask = async (name, tags) => {
  const result = await request('/tasks', { method: 'POST', body: { name, tags, additional_data: '' } });
  return Number(result.id);
};

export const updateTask = (id, changes) => request(`/tasks/${id}`, { method: 'PATCH', body: changes });

export const deleteTask = (id) => request(`/tasks/${id}`, { method: 'DELETE' });

/* ---------- Timestamps ---------- */

export const fetchTimestamps = () => request('/timestamps');

/** Fetches all the timestamps (activations and deactivations) of one task. */
export const fetchTimestampsForTask = (taskId) => request(`/timesfortask/${taskId}`);

/**
 * Creates a timestamp and resolves with the id of the new timestamp.
 * @param {string} timestamp Local time in the format "YYYY-MM-DD HH:mm:ss.SSS".
 * @param {number} task Id of the related task.
 * @param {number} type 0 = activation, 1 = deactivation.
 */
export const createTimestamp = async (timestamp, task, type) => {
  const result = await request('/timestamps', { method: 'POST', body: { timestamp, task, type } });
  return Number(result.id);
};

export const updateTimestamp = (id, changes) =>
  request(`/timestamps/${id}`, { method: 'PATCH', body: changes });

export const deleteTimestamp = (id) => request(`/timestamps/${id}`, { method: 'DELETE' });

/* ---------- Options ---------- */

/** Resolves with the options record, or null if it does not exist yet. */
export const fetchOptions = async () => {
  try {
    return await request(`/options/${OPTIONS_ID}`);
  } catch (error) {
    // A missing options record is not fatal: defaults are used and the record is created on save.
    if (error.message.includes('Item not found')) {
      return null;
    }
    throw error;
  }
};

/** Updates some fields of the existing options record. */
export const updateOptions = (changes) =>
  request(`/options/${OPTIONS_ID}`, { method: 'PATCH', body: changes });

/** Creates (or fully replaces) the options record. */
export const replaceOptions = (options) =>
  request(`/options/${OPTIONS_ID}`, { method: 'PUT', body: options });
