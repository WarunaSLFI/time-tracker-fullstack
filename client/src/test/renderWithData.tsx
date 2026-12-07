/**
 * Helpers for rendering components that read the application data and the
 * screen reader announcer from context, without a server.
 */
import { render } from '@testing-library/react';
import type { ReactElement } from 'react';
import { vi } from 'vitest';
import { AnnouncerContext } from '../context/AnnouncerContext.ts';
import { DataContext } from '../context/DataContext.ts';
import type { DataContextValue, Interval } from '../types.ts';
import { namesEqual } from '../utils/text.ts';

const NO_INTERVALS: readonly Interval[] = [];

/**
 * Creates the value of the data context: loaded data with no tasks or tags
 * and actions that succeed. The given fields replace the defaults.
 */
export function createDataValue(overrides: Partial<DataContextValue> = {}): DataContextValue {
  const tags = overrides.tags ?? [];
  return {
    status: 'ready',
    loadError: '',
    actionError: '',
    clearActionError: vi.fn(),
    reload: vi.fn(),
    tags,
    tagsById: new Map(tags.map((tag) => [tag.id, tag])),
    tasks: [],
    options: { theme: 'default', alternative: false, ownTextualData: '' },
    activeTaskIds: new Set(),
    getIntervals: () => NO_INTERVALS,
    addTask: vi.fn(async () => 1),
    renameTask: vi.fn(async () => true),
    deleteTask: vi.fn(async () => true),
    reorderTasks: vi.fn(async () => true),
    createTag: vi.fn(async () => true),
    addTagToTask: vi.fn(async () => true),
    removeTagFromTask: vi.fn(async () => true),
    renameTag: vi.fn(async () => true),
    deleteTag: vi.fn(async () => true),
    findTagByName: (name) => tags.find((tag) => namesEqual(tag.name, name)) ?? null,
    activateTask: vi.fn(async () => true),
    deactivateTask: vi.fn(async () => true),
    saveIntervalChanges: vi.fn(async () => true),
    setTheme: vi.fn(async () => true),
    setAlternativeMode: vi.fn(async () => true),
    ...overrides,
  };
}

/** Renders a component inside the data context and the announcer context. */
export function renderWithData(ui: ReactElement, data: DataContextValue = createDataValue()) {
  const announce = vi.fn<(message: string) => void>();
  const result = render(
    <AnnouncerContext.Provider value={announce}>
      <DataContext.Provider value={data}>{ui}</DataContext.Provider>
    </AnnouncerContext.Provider>,
  );
  return { ...result, announce };
}
