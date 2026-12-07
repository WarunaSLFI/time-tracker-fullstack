import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { createDataValue, renderWithData } from '../test/renderWithData.tsx';
import type { DataContextValue } from '../types.ts';
import { AddTaskForm } from './AddTaskForm.tsx';

function setup(addTask = vi.fn<DataContextValue['addTask']>(async () => 7)) {
  const onAdded = vi.fn<(id: number, name: string) => void>();
  renderWithData(<AddTaskForm onAdded={onAdded} />, createDataValue({ addTask }));
  return {
    user: userEvent.setup(),
    input: screen.getByLabelText('Add a new task'),
    button: screen.getByRole('button', { name: 'Add task' }),
    addTask,
    onAdded,
  };
}

describe('AddTaskForm', () => {
  it('shows an error and saves nothing when the name is blank', async () => {
    const { user, input, button, addTask, onAdded } = setup();
    await user.type(input, '   ');
    await user.click(button);

    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAccessibleDescription('Task name cannot be empty.');
    expect(addTask).not.toHaveBeenCalled();
    expect(onAdded).not.toHaveBeenCalled();

    // Typing again removes the error.
    await user.type(input, 'R');
    expect(screen.queryByText('Task name cannot be empty.')).not.toBeInTheDocument();
    expect(input).not.toHaveAttribute('aria-invalid');
  });

  it('saves the normalized name on Enter, then clears the field and reports the new task', async () => {
    const { user, input, addTask, onAdded } = setup();
    await user.type(input, '  Write   the report {Enter}');

    expect(addTask).toHaveBeenCalledWith('Write the report');
    expect(onAdded).toHaveBeenCalledWith(7, 'Write the report');
    expect(input).toHaveValue('');
  });

  it('keeps the text when saving fails', async () => {
    const { user, input, button, onAdded } = setup(vi.fn<DataContextValue['addTask']>(async () => null));
    await user.type(input, 'Read a book');
    await user.click(button);

    expect(onAdded).not.toHaveBeenCalled();
    expect(input).toHaveValue('Read a book');
    expect(button).toBeEnabled();
  });
});
