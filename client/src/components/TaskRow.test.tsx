import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { describe, expect, it, vi } from 'vitest';
import { createDataValue, renderWithData } from '../test/renderWithData.tsx';
import type { DataContextValue, Interval, Tag, Task } from '../types.ts';
import { MS_PER_MINUTE, MS_PER_SECOND } from '../utils/time.ts';
import type { DragProps } from './TaskRow.tsx';
import { TaskRow } from './TaskRow.tsx';

const NOW = new Date(2026, 9, 29, 12, 0, 0).getTime();
const TAGS: Tag[] = [{ id: 1, name: 'work' }];
const TASK: Task = { id: 5, name: 'Write report', tagIds: [1] };

const dragProps: DragProps = {
  isDragged: false,
  isDropTarget: false,
  onDragStart: () => {},
  onDragOver: () => {},
  onDrop: () => {},
  onDragEnd: () => {},
};

// jsdom leaves out the space before visually hidden text when it computes
// accessible names ("Start task …" becomes "Starttask …"), so the buttons
// with such text are found by the start of their name.

function renderRow(data: Partial<DataContextValue>, row: { isFirst?: boolean; isLast?: boolean } = {}) {
  const onMove = vi.fn<(step: number) => void>();
  const value = createDataValue({ tags: TAGS, ...data });
  const result = renderWithData(
    <MemoryRouter>
      <TaskRow
        task={TASK}
        now={NOW}
        position={0}
        isFirst={row.isFirst ?? false}
        isLast={row.isLast ?? false}
        onMove={onMove}
        onRequestDelete={() => {}}
        openEditor={false}
        dragProps={dragProps}
      />
    </MemoryRouter>,
    value,
  );
  return { ...result, user: userEvent.setup(), onMove, data: value };
}

describe('TaskRow', () => {
  it('starts an inactive task that has no history yet', async () => {
    const activateTask = vi.fn<DataContextValue['activateTask']>(async () => true);
    const { user, announce } = renderRow({ activateTask });
    expect(screen.getByText('Inactive')).toBeInTheDocument();
    expect(screen.getByText('Not started yet')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /^Start/ }));

    expect(activateTask).toHaveBeenCalledWith(5);
    expect(announce).toHaveBeenCalledWith('Task Write report started.');
  });

  it('shows the running time of an active task and stops it', async () => {
    const ongoing: Interval = { start: NOW - 65 * MS_PER_SECOND, end: null, startId: 1, endId: null };
    const deactivateTask = vi.fn<DataContextValue['deactivateTask']>(async () => true);
    const { user } = renderRow({ activeTaskIds: new Set([5]), getIntervals: () => [ongoing], deactivateTask });
    expect(screen.getByText('Active')).toBeInTheDocument();
    expect(screen.getByText('0:01:05')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /^Stop/ }));
    expect(deactivateTask).toHaveBeenCalledWith(5);
  });

  it('shows when a stopped task was last active', () => {
    const finished: Interval = { start: NOW - 30 * MS_PER_MINUTE, end: NOW - 10 * MS_PER_MINUTE, startId: 1, endId: 2 };
    renderRow({ getIntervals: () => [finished] });
    expect(screen.getByText('2026-10-29 11:50:00')).toBeInTheDocument();
  });

  it('moves the task and edits its tags', async () => {
    const removeTagFromTask = vi.fn<DataContextValue['removeTagFromTask']>(async () => true);
    const { user, onMove } = renderRow({ removeTagFromTask }, { isFirst: true });
    expect(screen.getByRole('button', { name: 'Move task Write report up' })).toBeDisabled();
    await user.click(screen.getByRole('button', { name: 'Move task Write report down' }));
    expect(onMove).toHaveBeenCalledWith(1);

    expect(screen.queryByRole('button', { name: 'Remove tag work from task Write report' })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /^Edit/ }));
    expect(screen.getByLabelText('Task name')).toHaveValue('Write report');

    await user.click(screen.getByRole('button', { name: 'Remove tag work from task Write report' }));
    expect(removeTagFromTask).toHaveBeenCalledWith(5, 1);
    expect(screen.getByLabelText('Add a tag')).toHaveFocus();
  });
});
