/**
 * A modal confirmation dialog built on the native <dialog> element,
 * which keeps the keyboard focus inside the dialog while it is open and
 * returns it to the previously focused element when the dialog closes.
 * Render the component only while the dialog should be open.
 */
import { useEffect, useId, useRef } from 'react';

export function ConfirmDialog({ title, children, confirmLabel, onConfirm, onCancel }) {
  const dialogRef = useRef(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    // The dialog is removed from the page when it closes, so the browser cannot
    // return the focus by itself; remember the element to return it to.
    const previouslyFocused = document.activeElement;
    dialog.showModal();
    return () => {
      if (dialog.open) {
        dialog.close();
      }
      if (previouslyFocused?.isConnected) {
        previouslyFocused.focus();
      }
    };
  }, []);

  /** Pressing Escape triggers the "cancel" event; let React state close the dialog. */
  const handleCancelEvent = (event) => {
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
