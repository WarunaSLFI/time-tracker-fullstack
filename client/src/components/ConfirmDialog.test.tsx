import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ConfirmDialog } from './ConfirmDialog.tsx';

function renderDialog() {
  const onConfirm = vi.fn<() => void>();
  const onCancel = vi.fn<() => void>();
  const result = render(
    <ConfirmDialog title="Delete task?" confirmLabel="Delete task" onConfirm={onConfirm} onCancel={onCancel}>
      <p>The task will be deleted permanently.</p>
    </ConfirmDialog>,
  );
  return { ...result, onConfirm, onCancel };
}

describe('ConfirmDialog', () => {
  it('opens as a dialog named by its title, and its buttons call the handlers', async () => {
    const user = userEvent.setup();
    const { onConfirm, onCancel } = renderDialog();

    const dialog = screen.getByRole('dialog', { name: 'Delete task?' });
    expect(dialog).toHaveAttribute('open');
    expect(dialog).toHaveTextContent('The task will be deleted permanently.');

    await user.click(screen.getByRole('button', { name: 'Delete task' }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it('turns the Escape key (the cancel event) into onCancel instead of closing by itself', () => {
    const { onCancel } = renderDialog();
    const dialog = screen.getByRole('dialog');

    const notPrevented = fireEvent(dialog, new Event('cancel', { cancelable: true }));

    expect(notPrevented).toBe(false);
    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(dialog).toHaveAttribute('open');
  });

  it('returns the focus to the element that opened it', () => {
    render(<button type="button">Delete</button>);
    const opener = screen.getByRole('button', { name: 'Delete' });
    opener.focus();

    const { unmount } = renderDialog();
    screen.getByRole('button', { name: 'Cancel' }).focus();
    unmount();

    expect(opener).toHaveFocus();
  });
});
