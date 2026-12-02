/**
 * Provides the application data and all the actions that change it.
 *
 * The data is read from the server when the application starts, and every
 * change made by the user is saved to the server immediately through the API.
 * The local state is updated only after the server has accepted the change,
 * except for settings and the task order, which are updated optimistically
 * so that the user interface reacts without delay.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as api from '../api/api.js';
import { THEMES, TIMESTAMP_TYPE } from '../config.js';
import { buildIntervalsByTask, isOngoing } from '../utils/intervals.js';
import { parseTagIds, serializeTagIds } from '../utils/tags.js';
import { namesEqual } from '../utils/text.js';
import { toServerTimestamp } from '../utils/time.js';
import { DataContext } from './DataContext.js';

const DEFAULT_OPTIONS = Object.freeze({ theme: 'default', alternative: false, ownTextualData: '' });
const NO_INTERVALS = Object.freeze([]);

/* ---------- Conversions between the API format and the application format ---------- */

const toTag = (raw) => ({
  id: Number(raw.id),
  name: String(raw.name ?? ''),
});

const toTask = (raw) => ({
  id: Number(raw.id),
  name: String(raw.name ?? ''),
  tagIds: parseTagIds(raw.tags),
});

function toOptions(raw) {
  if (!raw) {
    return { ...DEFAULT_OPTIONS };
  }
  const knownTheme = THEMES.some((theme) => theme.value === raw.theme);
  return {
    theme: knownTheme ? raw.theme : DEFAULT_OPTIONS.theme,
    alternative: Number(raw.alternative) === 1,
    ownTextualData: raw.own_textual_data == null ? '' : String(raw.own_textual_data),
  };
}

/** Maps application option fields to the field names used by the API. */
const OPTION_FIELDS_FOR_API = {
  theme: (value) => ['theme', value],
  alternative: (value) => ['alternative', value ? 1 : 0],
  ownTextualData: (value) => ['own_textual_data', value],
};

function toApiOptions(options) {
  return Object.fromEntries(
    Object.entries(options)
      .filter(([key]) => key in OPTION_FIELDS_FOR_API)
      .map(([key, value]) => OPTION_FIELDS_FOR_API[key](value)),
  );
}

/** Reads all the data the application needs from the server. */
const fetchAllData = () =>
  Promise.all([api.fetchTags(), api.fetchTasks(), api.fetchTimestamps(), api.fetchOptions()]);

/**
 * The order of the task elements is stored as JSON in the "own_textual_data"
 * field of the options record, e.g. {"taskOrder":[3,1,2]}.
 * Any other content in the field is ignored.
 */
function parseTaskOrder(ownTextualData) {
  try {
    const parsed = JSON.parse(ownTextualData);
    if (Array.isArray(parsed?.taskOrder)) {
      return parsed.taskOrder.map(Number).filter(Number.isInteger);
    }
  } catch {
    // Not JSON written by this application: no saved order.
  }
  return [];
}

export function DataProvider({ children }) {
  const [status, setStatus] = useState('loading'); // 'loading' | 'ready' | 'error'
  const [loadError, setLoadError] = useState('');
  const [actionError, setActionError] = useState('');
  const [tags, setTags] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [timestamps, setTimestamps] = useState([]);
  const [options, setOptions] = useState(DEFAULT_OPTIONS);

  // The latest options are also kept in a ref so that quickly following
  // option changes always build on each other.
  const optionsRef = useRef(DEFAULT_OPTIONS);
  // Tells whether the options record exists on the server (it does not in an empty database).
  const optionsExistRef = useRef(true);

  /* ---------- Loading ---------- */

  /** Stores the data read from the server in the state. */
  const applyLoadedData = useCallback(([rawTags, rawTasks, rawTimestamps, rawOptions]) => {
    const loadedOptions = toOptions(rawOptions);
    optionsExistRef.current = rawOptions !== null;
    optionsRef.current = loadedOptions;
    setTags(rawTags.map(toTag));
    setTasks(rawTasks.map(toTask));
    setTimestamps(rawTimestamps);
    setOptions(loadedOptions);
    setLoadError('');
    setStatus('ready');
  }, []);

  const showLoadError = useCallback((error) => {
    setLoadError(error.message);
    setStatus('error');
  }, []);

  // Read the initial state from the server when the application starts.
  useEffect(() => {
    let cancelled = false;
    fetchAllData().then(
      (data) => !cancelled && applyLoadedData(data),
      (error) => !cancelled && showLoadError(error),
    );
    return () => {
      cancelled = true;
    };
  }, [applyLoadedData, showLoadError]);

  /** Reads all the data again, showing the loading message (used by the "Try again" button). */
  const reload = () => {
    setStatus('loading');
    fetchAllData().then(applyLoadedData, showLoadError);
  };

  /** Reads all the data again in the background, keeping the current view visible. */
  const resynchronize = () => {
    fetchAllData().then(applyLoadedData, (error) => setActionError(error.message));
  };

  // Apply the selected theme to the whole document.
  useEffect(() => {
    document.documentElement.dataset.theme = options.theme;
  }, [options.theme]);

  /* ---------- Derived data ---------- */

  const tagsById = useMemo(() => new Map(tags.map((tag) => [tag.id, tag])), [tags]);

  const intervalsByTask = useMemo(() => buildIntervalsByTask(timestamps), [timestamps]);

  const activeTaskIds = useMemo(() => {
    const ids = new Set();
    for (const [taskId, intervals] of intervalsByTask) {
      if (isOngoing(intervals)) {
        ids.add(taskId);
      }
    }
    return ids;
  }, [intervalsByTask]);

  const taskOrder = useMemo(() => parseTaskOrder(options.ownTextualData), [options.ownTextualData]);

  /** Tasks sorted by the saved order; tasks missing from the order come last by id. */
  const orderedTasks = useMemo(() => {
    const positions = new Map(taskOrder.map((id, index) => [id, index]));
    const positionOf = (task) => positions.get(task.id) ?? Number.MAX_SAFE_INTEGER;
    return [...tasks].sort((a, b) => positionOf(a) - positionOf(b) || a.id - b.id);
  }, [tasks, taskOrder]);

  /* ---------- Helpers for actions ---------- */

  /**
   * Runs an action and reports a possible error to the user.
   * After a failure the data is reloaded so that the view matches the server again.
   * @returns {Promise<boolean>} Whether the action succeeded.
   */
  const runAction = async (action) => {
    try {
      await action();
      setActionError('');
      return true;
    } catch (error) {
      setActionError(error.message);
      resynchronize();
      return false;
    }
  };

  /** Saves changed option fields (optimistically) using the API. */
  const saveOptions = async (changes) => {
    const next = { ...optionsRef.current, ...changes };
    optionsRef.current = next;
    setOptions(next);
    return runAction(async () => {
      if (optionsExistRef.current) {
        await api.updateOptions(toApiOptions(changes));
      } else {
        // The options record does not exist yet, so it is created with all the fields.
        await api.replaceOptions(toApiOptions(next));
        optionsExistRef.current = true;
      }
    });
  };

  const saveTaskOrder = (orderedIds) =>
    saveOptions({ ownTextualData: JSON.stringify({ taskOrder: orderedIds }) });

  const addTimestampToState = (id, timestamp, taskId, type) => {
    setTimestamps((previous) => [...previous, { id, timestamp, task: taskId, type }]);
  };

  /* ---------- Task actions ---------- */

  /** Adds a new task. Resolves with the id of the new task, or null on failure. */
  const addTask = async (name) => {
    let newId = null;
    const succeeded = await runAction(async () => {
      newId = await api.createTask(name, '');
      setTasks((previous) => [...previous, { id: newId, name, tagIds: [] }]);
    });
    if (!succeeded) {
      return null;
    }
    // Keep the order explicit so that the new task is shown last.
    await saveTaskOrder([...orderedTasks.map((task) => task.id).filter((id) => id !== newId), newId]);
    return newId;
  };

  const renameTask = (taskId, name) =>
    runAction(async () => {
      await api.updateTask(taskId, { name });
      setTasks((previous) => previous.map((task) => (task.id === taskId ? { ...task, name } : task)));
    });

  /** Removes a task together with its timestamps (the server does not remove them automatically). */
  const deleteTask = async (taskId) => {
    const succeeded = await runAction(async () => {
      const taskTimestamps = await api.fetchTimestampsForTask(taskId);
      for (const item of taskTimestamps) {
        await api.deleteTimestamp(item.id);
      }
      await api.deleteTask(taskId);
      setTimestamps((previous) => previous.filter((item) => Number(item.task) !== taskId));
      setTasks((previous) => previous.filter((task) => task.id !== taskId));
    });
    if (succeeded && taskOrder.includes(taskId)) {
      await saveTaskOrder(taskOrder.filter((id) => id !== taskId));
    }
    return succeeded;
  };

  /**
   * Leaves out ids of tags that no longer exist (the server does not remove
   * them from the tasks when a tag is deleted elsewhere), so that a stale id
   * cannot later point to an unrelated new tag.
   */
  const withoutUnknownTags = (tagIds) => tagIds.filter((id) => tagsById.has(id));

  const setTaskTags = (taskId, requestedTagIds) =>
    runAction(async () => {
      const tagIds = withoutUnknownTags(requestedTagIds);
      await api.updateTask(taskId, { tags: serializeTagIds(tagIds) });
      setTasks((previous) => previous.map((task) => (task.id === taskId ? { ...task, tagIds } : task)));
    });

  /** Saves a new order for the tasks, given as an array of task ids. */
  const reorderTasks = (orderedIds) => saveTaskOrder(orderedIds);

  /* ---------- Tag actions ---------- */

  const findTagByName = (name) => tags.find((tag) => namesEqual(tag.name, name)) ?? null;

  /**
   * Returns the id of the tag with the given name, creating the tag if it does not exist yet.
   * Throws if the server request fails.
   */
  const ensureTag = async (name) => {
    const existing = findTagByName(name);
    if (existing) {
      return existing.id;
    }
    const id = await api.createTag(name);
    setTags((previous) => [...previous, { id, name }]);
    return id;
  };

  const createTag = (name) => runAction(() => ensureTag(name));

  /** Adds a tag (an existing one or a new one with the given name) to a task. */
  const addTagToTask = (taskId, tagName) =>
    runAction(async () => {
      const tagId = await ensureTag(tagName);
      const task = tasks.find((item) => item.id === taskId);
      if (!task || task.tagIds.includes(tagId)) {
        return;
      }
      // The tag may have been created just now, so it is added after removing unknown ids.
      const tagIds = [...withoutUnknownTags(task.tagIds), tagId];
      await api.updateTask(taskId, { tags: serializeTagIds(tagIds) });
      setTasks((previous) => previous.map((item) => (item.id === taskId ? { ...item, tagIds } : item)));
    });

  const removeTagFromTask = (taskId, tagId) => {
    const task = tasks.find((item) => item.id === taskId);
    return setTaskTags(taskId, task ? task.tagIds.filter((id) => id !== tagId) : []);
  };

  const renameTag = (tagId, name) =>
    runAction(async () => {
      await api.updateTag(tagId, { name });
      setTags((previous) => previous.map((tag) => (tag.id === tagId ? { ...tag, name } : tag)));
    });

  /** Deletes a tag and removes it from all the tasks that have it. */
  const deleteTag = (tagId) =>
    runAction(async () => {
      for (const task of tasks.filter((item) => item.tagIds.includes(tagId))) {
        const tagIds = withoutUnknownTags(task.tagIds).filter((id) => id !== tagId);
        await api.updateTask(task.id, { tags: serializeTagIds(tagIds) });
        setTasks((previous) => previous.map((item) => (item.id === task.id ? { ...item, tagIds } : item)));
      }
      await api.deleteTag(tagId);
      setTags((previous) => previous.filter((tag) => tag.id !== tagId));
    });

  /* ---------- Activation actions ---------- */

  /**
   * Activates a task by saving an activation timestamp.
   * In the alternative mode, all the other active tasks are deactivated at the same moment.
   */
  const activateTask = (taskId) =>
    runAction(async () => {
      if (activeTaskIds.has(taskId)) {
        return;
      }
      const timestamp = toServerTimestamp(Date.now());
      if (options.alternative) {
        for (const otherId of activeTaskIds) {
          const endId = await api.createTimestamp(timestamp, otherId, TIMESTAMP_TYPE.END);
          addTimestampToState(endId, timestamp, otherId, TIMESTAMP_TYPE.END);
        }
      }
      const startId = await api.createTimestamp(timestamp, taskId, TIMESTAMP_TYPE.START);
      addTimestampToState(startId, timestamp, taskId, TIMESTAMP_TYPE.START);
    });

  /** Deactivates a task by saving a deactivation timestamp. */
  const deactivateTask = (taskId) =>
    runAction(async () => {
      if (!activeTaskIds.has(taskId)) {
        return;
      }
      const timestamp = toServerTimestamp(Date.now());
      const endId = await api.createTimestamp(timestamp, taskId, TIMESTAMP_TYPE.END);
      addTimestampToState(endId, timestamp, taskId, TIMESTAMP_TYPE.END);
    });

  /* ---------- Activity interval editing ---------- */

  /**
   * Saves edited activity intervals of a task using the API.
   * @param {number} taskId
   * @param {{
   *   removed: { startId: number, endId: number|null }[],
   *   changed: { startId: number, endId: number|null, start?: number, end?: number }[],
   *   added: { start: number, end: number }[],
   * }} changes Only the fields that actually changed are given in "changed".
   */
  const saveIntervalChanges = (taskId, { removed, changed, added }) =>
    runAction(async () => {
      for (const interval of removed) {
        await api.deleteTimestamp(interval.startId);
        if (interval.endId !== null) {
          await api.deleteTimestamp(interval.endId);
        }
      }
      for (const interval of changed) {
        if (interval.start !== undefined) {
          await api.updateTimestamp(interval.startId, { timestamp: toServerTimestamp(interval.start) });
        }
        if (interval.end !== undefined && interval.endId !== null) {
          await api.updateTimestamp(interval.endId, { timestamp: toServerTimestamp(interval.end) });
        }
      }
      for (const interval of added) {
        await api.createTimestamp(toServerTimestamp(interval.start), taskId, TIMESTAMP_TYPE.START);
        await api.createTimestamp(toServerTimestamp(interval.end), taskId, TIMESTAMP_TYPE.END);
      }
      // Read the timestamps again so that the local state matches the server exactly.
      setTimestamps(await api.fetchTimestamps());
    });

  /* ---------- Settings ---------- */

  const setTheme = (theme) => saveOptions({ theme });

  const setAlternativeMode = (alternative) => saveOptions({ alternative });

  const getIntervals = (taskId) => intervalsByTask.get(taskId) ?? NO_INTERVALS;

  const value = {
    status,
    loadError,
    actionError,
    clearActionError: () => setActionError(''),
    reload,
    tags,
    tagsById,
    tasks: orderedTasks,
    options,
    activeTaskIds,
    getIntervals,
    addTask,
    renameTask,
    deleteTask,
    reorderTasks,
    createTag,
    addTagToTask,
    removeTagFromTask,
    renameTag,
    deleteTag,
    findTagByName,
    activateTask,
    deactivateTask,
    saveIntervalChanges,
    setTheme,
    setAlternativeMode,
  };

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}
