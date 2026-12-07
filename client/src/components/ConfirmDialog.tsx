/**
 * A modal confirmation dialog built on the native <dialog> element,
 * which keeps the keyboard focus inside the dialog while it is open and
 * returns it to the previously focused element when the dialog closes.
 * Render the component only while the dialog should be open.
 */
import { type ReactNode, type SyntheticEvent, useEffect, useId, useRef } from 'react';

interface ConfirmDialogProps {
  title: string;
  children: ReactNode;
  confirmLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({ title, children, confirmLabel, onConfirm, onCancel }: ConfirmDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) {
      return undefined;
    }
    // The dialog is removed from the page when it closes, so the browser cannot
    // return the focus by itself; remember the element to return it to.
    const previouslyFocused = document.activeElement;
    dialog.showModal();
    return () => {
      if (dialog.open) {
        dialog.close();
      }
      if (previouslyFocused instanceof HTMLElement && previouslyFocused.isConnected) {
        previouslyFocused.focus();
      }
    };
  }, []);

  /** Pressing Escape triggers the "cancel" event; let React state close the dialog. */
  const handleCancelEvent = (event: SyntheticEvent<HTMLDialogElement>) => {
    event.preventDefault();
    onCancel();
  };

  return (
    <dialog ref={dialogRef} className="dialog" aria-labelledby={titleId} onCancel={handleCancelEvent}>
      <h2 id={titleId} className="dialog-title">
        {title}
      </h2>
      <div className="dialog-body">{children}</div>
      <div className="dialog-actions">
        <button type="button" className="button button-secondary" onClick={onCancel}>
          Cancel
        </button>
        <button type="button" className="button button-danger" onClick={onConfirm}>
          {confirmLabel}
        </button>
      </div>
    </dialog>
  );
}
