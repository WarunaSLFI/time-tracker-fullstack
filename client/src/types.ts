/**
 * Shared types: the records of the REST API (see docs/API.md) and the
 * application's own representation of them.
 */

/* ---------- API records ---------- */

/** A task as stored by the API. */
export interface ApiTask {
  id: number;
  name: string;
  /** Comma-separated tag ids, e.g. "1,4". */
  tags: string;
  additional_data: string;
}

/** A tag as stored by the API. */
export interface ApiTag {
  id: number;
  name: string;
  additional_data: string;
}

/** Timestamp type: 0 = start (activation), 1 = stop (deactivation). */
export type TimestampType = 0 | 1;

/** One activation or deactivation of a task. */
export interface ApiTimestamp {
  id: number;
  /** Local time in the format "YYYY-MM-DD HH:mm:ss.SSS". */
  timestamp: string;
  /** Id of the task. */
  task: number;
  type: TimestampType;
}

/** Themes supported by the application. */
export type Theme = 'default' | 'dark' | 'contrast';

/** The single options record of the application. */
export interface ApiOptions {
  id: number;
  theme: Theme;
  /** 0 = default mode, 1 = alternative mode. */
  alternative: 0 | 1;
  own_textual_data: string;
}

/** The fields of the options record that can be written. */
export type ApiOptionFields = Omit<ApiOptions, 'id'>;

/** Response of the requests that create or change an item. */
export interface ApiIdResponse {
  id: number;
}

/* ---------- Application data ---------- */

export interface Tag {
  id: number;
  name: string;
}

export interface Task {
  id: number;
  name: string;
  tagIds: number[];
}

export interface Options {
  theme: Theme;
  alternative: boolean;
  ownTextualData: string;
}

/** A time period; start and end are milliseconds since the epoch. */
export interface Period {
  start: number;
  end: number;
}

/**
 * An activity interval of a task. start and end are milliseconds since the
 * epoch, and startId/endId are the ids of the related timestamps on the server.
 * For an ongoing interval (the task is currently active), end and endId are null.
 */
export interface Interval {
  start: number;
  end: number | null;
  startId: number;
  endId: number | null;
}

/** Edited activity intervals of a task. Only the fields that actually changed are given in "changed". */
export interface IntervalChanges {
  removed: { startId: number; endId: number | null }[];
  changed: { startId: number; endId: number | null; start?: number; end?: number }[];
  added: Period[];
}

/* ---------- Data context ---------- */

/** State of the initial loading of the data. */
export type LoadStatus = 'loading' | 'ready' | 'error';

/**
 * The application data and actions. Each action saves the change to the
 * server and resolves with whether it succeeded (addTask: the id of the new
 * task, or null on failure).
 */
export interface DataContextValue {
  status: LoadStatus;
  loadError: string;
  actionError: string;
  clearActionError: () => void;
  reload: () => void;
  tags: Tag[];
  tagsById: Map<number, Tag>;
  /** The tasks in the order chosen by the user. */
  tasks: Task[];
  options: Options;
  activeTaskIds: Set<number>;
  getIntervals: (taskId: number) => readonly Interval[];
  addTask: (name: string) => Promise<number | null>;
  renameTask: (taskId: number, name: string) => Promise<boolean>;
  deleteTask: (taskId: number) => Promise<boolean>;
  reorderTasks: (orderedIds: number[]) => Promise<boolean>;
  createTag: (name: string) => Promise<boolean>;
  addTagToTask: (taskId: number, tagName: string) => Promise<boolean>;
  removeTagFromTask: (taskId: number, tagId: number) => Promise<boolean>;
  renameTag: (tagId: number, name: string) => Promise<boolean>;
  deleteTag: (tagId: number) => Promise<boolean>;
  findTagByName: (name: string) => Tag | null;
  activateTask: (taskId: number) => Promise<boolean>;
  deactivateTask: (taskId: number) => Promise<boolean>;
  saveIntervalChanges: (taskId: number, changes: IntervalChanges) => Promise<boolean>;
  setTheme: (theme: Theme) => Promise<boolean>;
  setAlternativeMode: (alternative: boolean) => Promise<boolean>;
}
