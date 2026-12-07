import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { createDataValue, renderWithData } from '../test/renderWithData.tsx';
import type { DataContextValue, Tag, Task } from '../types.ts';
import { TagEditor } from './TagEditor.tsx';

const TAGS: Tag[] = [
  { id: 1, name: 'work' },
  { id: 2, name: 'hobby' },
  { id: 3, name: 'school' },
];
const TASK: Task = { id: 10, name: 'Write report', tagIds: [3] };

function setup() {
  const addTagToTask = vi.fn<DataContextValue['addTagToTask']>(async () => true);
  const { announce } = renderWithData(<TagEditor task={TASK} />, createDataValue({ tags: TAGS, addTagToTask }));
  return { user: userEvent.setup(), input: screen.getByLabelText('Add a tag'), addTagToTask, announce };
}

const suggestionNames = () =>
  within(screen.getByRole('list'))
    .queryAllByRole('button')
    .map((button) => button.textContent);

describe('TagEditor', () => {
  it('suggests the existing tags that the task does not have yet, and narrows them while typing', async () => {
    const { user, input } = setup();
    expect(screen.getByText('Reuse an existing tag:')).toBeInTheDocument();
    expect(suggestionNames()).toEqual(['+ Add tag hobby', '+ Add tag work']);

    await user.type(input, 'WOR');
    expect(screen.getByText('Matching existing tags:')).toBeInTheDocument();
    expect(suggestionNames()).toEqual(['+ Add tag work']);

    await user.clear(input);
    await user.type(input, 'gym');
    expect(screen.queryByRole('list')).not.toBeInTheDocument();
    expect(screen.getByText(/is a new tag/)).toHaveTextContent('“gym” is a new tag. Press Add to create it.');
  });

  it('adds a suggested tag with one click and announces it', async () => {
    const { user, input, addTagToTask, announce } = setup();
    await user.click(screen.getByRole('button', { name: /hobby/ }));

    expect(addTagToTask).toHaveBeenCalledWith(10, 'hobby');
    expect(announce).toHaveBeenCalledWith('Tag hobby added to task Write report.');
    expect(input).toHaveFocus();
  });

  it('creates a tag from the typed name and clears the field', async () => {
    const { user, input, addTagToTask } = setup();
    await user.type(input, '  Gym   time {Enter}');

    expect(addTagToTask).toHaveBeenCalledWith(10, 'Gym time');
    expect(input).toHaveValue('');
  });

  it('refuses a blank name and a tag that the task already has', async () => {
    const { user, input, addTagToTask } = setup();
    await user.click(screen.getByRole('button', { name: 'Add' }));
    expect(input).toHaveAccessibleDescription('Tag name cannot be empty.');

    await user.type(input, 'SCHOOL{Enter}');
    expect(input).toHaveAccessibleDescription('The task already has the tag “school”.');
    expect(addTagToTask).not.toHaveBeenCalled();
  });
});
