import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { createDataValue, renderWithData } from '../test/renderWithData.tsx';
import type { Tag } from '../types.ts';
import { MATCH_ALL, type MatchMode, TagFilter } from './TagFilter.tsx';

const TAGS: Tag[] = [
  { id: 1, name: 'work' },
  { id: 2, name: 'hobby' },
  { id: 3, name: 'school' },
];

/** Keeps the filter state like the tasks view does. */
function FilterWithState({ onChange }: { onChange?: (ids: number[], mode: MatchMode) => void }) {
  const [selectedTagIds, setSelectedTagIds] = useState<number[]>([]);
  const [matchMode, setMatchMode] = useState<MatchMode>(MATCH_ALL);
  return (
    <TagFilter
      selectedTagIds={selectedTagIds}
      onSelectedTagIdsChange={(ids) => {
        setSelectedTagIds(ids);
        onChange?.(ids, matchMode);
      }}
      matchMode={matchMode}
      onMatchModeChange={(mode) => {
        setMatchMode(mode);
        onChange?.(selectedTagIds, mode);
      }}
    />
  );
}

const status = () => screen.getByText(/filter in use|Showing tasks/);

describe('TagFilter', () => {
  it('tells when there are no tags to filter by', () => {
    renderWithData(<FilterWithState />, createDataValue({ tags: [] }));
    expect(screen.getByText('There are no tags yet.')).toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('lists the tags in alphabetical order as toggle buttons', () => {
    renderWithData(<FilterWithState />, createDataValue({ tags: TAGS }));
    const names = within(screen.getByRole('list'))
      .getAllByRole('button')
      .map((button) => button.textContent);
    expect(names).toEqual(['hobby', 'school', 'work']);
    expect(status()).toHaveTextContent('No filter in use: all tasks are shown.');
    expect(screen.getByRole('button', { name: 'Clear filter' })).toBeDisabled();
  });

  it('selects and deselects tags, describing the filter in words', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn<(ids: number[], mode: MatchMode) => void>();
    renderWithData(<FilterWithState onChange={onChange} />, createDataValue({ tags: TAGS }));

    await user.click(screen.getByRole('button', { name: 'work' }));
    expect(screen.getByRole('button', { name: 'work' })).toHaveAttribute('aria-pressed', 'true');
    expect(status()).toHaveTextContent('Showing tasks that have the tag: work');

    await user.click(screen.getByRole('button', { name: 'hobby' }));
    expect(status()).toHaveTextContent('Showing tasks that have all of: hobby, work');
    expect(onChange).toHaveBeenLastCalledWith([1, 2], 'all');

    await user.click(screen.getByRole('radio', { name: 'any of the selected tags' }));
    expect(status()).toHaveTextContent('Showing tasks that have any of: hobby, work');
    expect(onChange).toHaveBeenLastCalledWith([1, 2], 'any');

    await user.click(screen.getByRole('button', { name: 'work' }));
    expect(screen.getByRole('button', { name: 'work' })).toHaveAttribute('aria-pressed', 'false');
    expect(onChange).toHaveBeenLastCalledWith([2], 'any');
  });

  it('clears the whole selection with one button', async () => {
    const user = userEvent.setup();
    renderWithData(<FilterWithState />, createDataValue({ tags: TAGS }));
    await user.click(screen.getByRole('button', { name: 'school' }));
    await user.click(screen.getByRole('button', { name: 'hobby' }));

    await user.click(screen.getByRole('button', { name: 'Clear filter' }));

    expect(status()).toHaveTextContent('No filter in use: all tasks are shown.');
    for (const button of within(screen.getByRole('list')).getAllByRole('button')) {
      expect(button).toHaveAttribute('aria-pressed', 'false');
    }
  });
});
