/**
 * Provides the application data and all the actions that change it.
 *
 * The data is read from the server when the application starts, and every
 * change made by the user is saved to the server immediately through the API.
 * The local state is updated only after the server has accepted the change,
 * except for settings and the task order, which are updated optimistically
 * so that the user interface reacts without delay.
 */
import { type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as api from '../api/api.ts';
import { THEMES, TIMESTAMP_TYPE } from '../config.ts';
import type {
  ApiOptionFields,
  ApiOptions,
  ApiTag,
  ApiTask,
  ApiTimestamp,
  DataContextValue,
  Interval,
  IntervalChanges,
  LoadStatus,
  Options,
  Tag,
  Task,
  Theme,
  TimestampType,
} from '../types.ts';
import { buildIntervalsByTask, isOngoing } from '../utils/intervals.ts';
import { parseTagIds, serializeTagIds } from '../utils/tags.ts';
import { namesEqual } from '../utils/text.ts';
import { toServerTimestamp } from '../utils/time.ts';
import { DataContext } from './DataContext.ts';

const DEFAULT_OPTIONS: Readonly<Options> = Object.freeze({ theme: 'default', alternative: false, ownTextualData: '' });
const NO_INTERVALS: readonly Interval[] = Object.freeze([]);

/** Everything read from the server when the data is loaded. */
type LoadedData = [ApiTag[], ApiTask[], ApiTimestamp[], ApiOptions | null];

/** Returns the message of an error caught from a failed request. */
const errorMessage = (error: unknown) => (error instanceof Error ? error.message : String(error));

/* ---------- Conversions between the API format and the application format ---------- */

const toTag = (raw: ApiTag): Tag => ({
  id: Number(raw.id),
  name: String(raw.name ?? ''),
});

const toTask = (raw: ApiTask): Task => ({
  id: Number(raw.id),
  name: String(raw.name ?? ''),
  tagIds: parseTagIds(raw.tags),
});

function toOptions(raw: ApiOptions | null): Options {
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

/** Maps the given application option fields to the field names and values used by the API. */
function toApiOptions(options: Partial<Options>): Partial<ApiOptionFields> {
  const fields: Partial<ApiOptionFields> = {};
  if ('theme' in options) {
    fields.theme = options.theme;
  }
  if ('alternative' in options) {
    fields.alternative = options.alternative ? 1 : 0;
  }
  if ('ownTextualData' in options) {
    fields.own_textual_data = options.ownTextualData;
  }
  return fields;
}

/** Reads all the data the application needs from the server. */
const fetchAllData = (): Promise<LoadedData> =>
  Promise.all([api.fetchTags(), api.fetchTasks(), api.fetchTimestamps(), api.fetchOptions()]);

/**
 * The order of the task elements is stored as JSON in the "own_textual_data"
 * field of the options record, e.g. {"taskOrder":[3,1,2]}.
 * Any other content in the field is ignored.
 */
function parseTaskOrder(ownTextualData: string): number[] {
  try {
    const parsed: unknown = JSON.parse(ownTextualData);
    if (typeof parsed === 'object' && parsed !== null && 'taskOrder' in parsed && Array.isArray(parsed.taskOrder)) {
      return parsed.taskOrder.map(Number).filter(Number.isInteger);
    }
  } catch {
    // Not JSON written by this application: no saved order.
  }
  return [];
}

export function DataProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<LoadStatus>('loading');
  const [loadError, setLoadError] = useState('');
  const [actionError, setActionError] = useState('');
  const [tags, setTags] = useState<Tag[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [timestamps, setTimestamps] = useState<ApiTimestamp[]>([]);
  const [options, setOptions] = useState<Options>(DEFAULT_OPTIONS);

  // The latest options are also kept in a ref so that quickly following
  // option changes always build on each other.
  const optionsRef = useRef<Options>(DEFAULT_OPTIONS);
  // Tells whether the options record exists on the server (it does not in an empty database).
  const optionsExistRef = useRef(true);

  /* ---------- Loading ---------- */

  /** Stores the data read from the server in the state. */
  const applyLoadedData = useCallback(([rawTags, rawTasks, rawTimestamps, rawOptions]: LoadedData) => {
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

  const showLoadError = useCallback((error: unknown) => {
    setLoadError(errorMessage(error));
    setStatus('error');
  }, []);

  // Read the initial state from the server when the application starts.
  useEffect(() => {
    let cancelled = false;
    fetchAllData().then(
      (data) => !cancelled && applyLoadedData(data),
      (error: unknown) => !cancelled && showLoadError(error),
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
    fetchAllData().then(applyLoadedData, (error: unknown) => setActionError(errorMessage(error)));
  };

  // Apply the selected theme to the whole document.
  useEffect(() => {
    document.documentElement.dataset.theme = options.theme;
  }, [options.theme]);

  /* ---------- Derived data ---------- */

  const tagsById = useMemo(() => new Map(tags.map((tag) => [tag.id, tag])), [tags]);

  const intervalsByTask = useMemo(() => buildIntervalsByTask(timestamps), [timestamps]);

  const activeTaskIds = useMemo(() => {
    const ids = new Set<number>();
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
    const positionOf = (task: Task) => positions.get(task.id) ?? Number.MAX_SAFE_INTEGER;
    return [...tasks].sort((a, b) => positionOf(a) - positionOf(b) || a.id - b.id);
  }, [tasks, taskOrder]);

  /* ---------- Helpers for actions ---------- */

  /**
   * Runs an action and reports a possible error to the user.
   * After a failure the data is reloaded so that the view matches the server again.
   * @returns Whether the action succeeded.
   */
  const runAction = async (action: () => Promise<unknown>): Promise<boolean> => {
    try {
      await action();
      setActionError('');
      return true;
    } catch (error) {
      setActionError(errorMessage(error));
      resynchronize();
      return false;
    }
  };

  /** Saves changed option fields (optimistically) using the API. */
  const saveOptions = async (changes: Partial<Options>) => {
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

  const saveTaskOrder = (orderedIds: number[]) =>
    saveOptions({ ownTextualData: JSON.stringify({ taskOrder: orderedIds }) });

  const addTimestampToState = (id: number, timestamp: string, taskId: number, type: TimestampType) => {
    setTimestamps((previous) => [...previous, { id, timestamp, task: taskId, type }]);
  };

  /* ---------- Task actions ---------- */

  /** Adds a new task. Resolves with the id of the new task, or null on failure. */
  const addTask = async (name: string) => {
    // Kept in an object: TypeScript does not see assignments made inside the
    // action callback, so a plain variable would stay typed as null here.
    const created: { id: number | null } = { id: null };
    const succeeded = await runAction(async () => {
      const id = await api.createTask(name, '');
      created.id = id;
      setTasks((previous) => [...previous, { id, name, tagIds: [] }]);
    });
    const newId = created.id;
    if (!succeeded || newId === null) {
      return null;
    }
    // Keep the order explicit so that the new task is shown last.
    await saveTaskOrder([...orderedTasks.map((task) => task.id).filter((id) => id !== newId), newId]);
    return newId;
  };

  const renameTask = (taskId: number, name: string) =>
    runAction(async () => {
      await api.updateTask(taskId, { name });
      setTasks((previous) => previous.map((task) => (task.id === taskId ? { ...task, name } : task)));
    });

  /** Removes a task together with its timestamps (the server does not remove them automatically). */
  const deleteTask = async (taskId: number) => {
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
  const withoutUnknownTags = (tagIds: number[]) => tagIds.filter((id) => tagsById.has(id));

  const setTaskTags = (taskId: number, requestedTagIds: number[]) =>
    runAction(async () => {
      const tagIds = withoutUnknownTags(requestedTagIds);
      await api.updateTask(taskId, { tags: serializeTagIds(tagIds) });
      setTasks((previous) => previous.map((task) => (task.id === taskId ? { ...task, tagIds } : task)));
    });

  /** Saves a new order for the tasks, given as an array of task ids. */
  const reorderTasks = (orderedIds: number[]) => saveTaskOrder(orderedIds);

  /* ---------- Tag actions ---------- */

  const findTagByName = (name: string) => tags.find((tag) => namesEqual(tag.name, name)) ?? null;

  /**
   * Returns the id of the tag with the given name, creating the tag if it does not exist yet.
   * Throws if the server request fails.
   */
  const ensureTag = async (name: string) => {
    const existing = findTagByName(name);
    if (existing) {
      return existing.id;
    }
    const id = await api.createTag(name);
    setTags((previous) => [...previous, { id, name }]);
    return id;
  };

  const createTag = (name: string) => runAction(() => ensureTag(name));

  /** Adds a tag (an existing one or a new one with the given name) to a task. */
  const addTagToTask = (taskId: number, tagName: string) =>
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

  const removeTagFromTask = (taskId: number, tagId: number) => {
    const task = tasks.find((item) => item.id === taskId);
    return setTaskTags(taskId, task ? task.tagIds.filter((id) => id !== tagId) : []);
  };

  const renameTag = (tagId: number, name: string) =>
    runAction(async () => {
      await api.updateTag(tagId, { name });
      setTags((previous) => previous.map((tag) => (tag.id === tagId ? { ...tag, name } : tag)));
    });

  /** Deletes a tag and removes it from all the tasks that have it. */
  const deleteTag = (tagId: number) =>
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
  const activateTask = (taskId: number) =>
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
  const deactivateTask = (taskId: number) =>
    runAction(async () => {
      if (!activeTaskIds.has(taskId)) {
        return;
      }
      const timestamp = toServerTimestamp(Date.now());
      const endId = await api.createTimestamp(timestamp, taskId, TIMESTAMP_TYPE.END);
      addTimestampToState(endId, timestamp, taskId, TIMESTAMP_TYPE.END);
    });

  /* ---------- Activity interval editing ---------- */

  /** Saves edited activity intervals of a task using the API. */
  const saveIntervalChanges = (taskId: number, { removed, changed, added }: IntervalChanges) =>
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

  const setTheme = (theme: Theme) => saveOptions({ theme });

  const setAlternativeMode = (alternative: boolean) => saveOptions({ alternative });

  const getIntervals = (taskId: number) => intervalsByTask.get(taskId) ?? NO_INTERVALS;

  const value: DataContextValue = {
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
