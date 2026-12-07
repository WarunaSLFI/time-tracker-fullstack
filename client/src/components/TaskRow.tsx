/**
 * A task element: the visual representation of one task as a row of the task list.
 * Shows the name, activity status, tags, and time information of the task, and
 * lets the user start/stop the task and move it up or down. The edit panel
 * (opened with the Edit button) lets the user rename the task, edit its tags,
 * open its history, or delete it.
 */
import { type DragEventHandler, type FormEvent, useEffect, useId, useRef, useState } from 'react';
import { Link } from 'react-router';
import { MAX_TASK_NAME_LENGTH } from '../config.ts';
import { useAnnouncer } from '../context/AnnouncerContext.ts';
import { useData } from '../context/DataContext.ts';
import type { Tag, Task } from '../types.ts';
import { normalizeName, validateName } from '../utils/text.ts';
import { formatClock, formatDateTime } from '../utils/time.ts';
import { TagEditor } from './TagEditor.tsx';

/** Drag and drop event handlers and state of one task row. */
export interface DragProps {
  isDragged: boolean;
  isDropTarget: boolean;
  onDragStart: DragEventHandler<HTMLElement>;
  onDragOver: DragEventHandler<HTMLElement>;
  onDrop: DragEventHandler<HTMLElement>;
  onDragEnd: DragEventHandler<HTMLElement>;
}

/** Form for renaming a task. */
function RenameTaskForm({ task }: { task: Task }) {
  const { renameTask } = useData();
  const announce = useAnnouncer();
  const [name, setName] = useState(task.name);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const inputId = useId();
  const errorId = useId();

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const newName = normalizeName(name);
    const validationError = validateName(newName, MAX_TASK_NAME_LENGTH, 'Task name');
    if (validationError) {
      setError(validationError);
      return;
    }
    if (newName === task.name) {
      setName(newName);
      return;
    }
    setBusy(true);
    const succeeded = await renameTask(task.id, newName);
    setBusy(false);
    if (succeeded) {
      setName(newName);
      announce(`Task renamed to ${newName}.`);
    }
  };

  return (
    <form className="inline-form" onSubmit={handleSubmit}>
      <label htmlFor={inputId} className="field-label">
        Task name
      </label>
      <div className="inline-form-row">
        <input
          id={inputId}
          type="text"
          className="input"
          value={name}
          maxLength={MAX_TASK_NAME_LENGTH}
          autoComplete="off"
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={error ? errorId : undefined}
          onChange={(event) => {
            setName(event.target.value);
            setError('');
          }}
        />
        <button type="submit" className="button button-secondary" disabled={busy}>
          Rename
        </button>
      </div>
      {error && (
        <p id={errorId} className="field-error">
          {error}
        </p>
      )}
    </form>
  );
}

interface TaskRowProps {
  task: Task;
  /** Current time, used for the running timer. */
  now: number;
  /** Index of the row among the visible rows. */
  position: number;
  /** Whether the row is the first visible one. */
  isFirst: boolean;
  /** Whether the row is the last visible one. */
  isLast: boolean;
  /** Moves the task up (-1) or down (+1). */
  onMove: (step: number) => void;
  /** Asks the user to confirm deleting the task. */
  onRequestDelete: () => void;
  /** When this becomes true, the edit panel is opened. */
  openEditor: boolean;
  dragProps: DragProps;
}

export function TaskRow({
  task,
  now,
  position,
  isFirst,
  isLast,
  onMove,
  onRequestDelete,
  openEditor,
  dragProps,
}: TaskRowProps) {
  const { tagsById, activeTaskIds, getIntervals, activateTask, deactivateTask, removeTagFromTask } = useData();
  const announce = useAnnouncer();
  const [editing, setEditing] = useState(openEditor);
  const [previousOpenEditor, setPreviousOpenEditor] = useState(openEditor);
  const [busy, setBusy] = useState(false);
  const headingId = useId();
  const moveUpRef = useRef<HTMLButtonElement>(null);
  const moveDownRef = useRef<HTMLButtonElement>(null);
  const focusAfterMoveRef = useRef<number>(null);
  const tagInputRef = useRef<HTMLInputElement>(null);

  const isActive = activeTaskIds.has(task.id);
  const intervals = getIntervals(task.id);
  const latestInterval = intervals[intervals.length - 1];
  const taskTags = task.tagIds.map((id) => tagsById.get(id)).filter((tag) => tag !== undefined);

  // Open the edit panel when the parent asks for it (e.g. right after the task has been added).
  if (openEditor !== previousOpenEditor) {
    setPreviousOpenEditor(openEditor);
    if (openEditor) {
      setEditing(true);
    }
  }

  // Moving the row re-renders it in a new position, which may remove the
  // keyboard focus from the move button; give the focus back to it.
  useEffect(() => {
    const direction = focusAfterMoveRef.current;
    if (!direction) {
      return;
    }
    focusAfterMoveRef.current = null;
    const preferred = direction < 0 ? moveUpRef.current : moveDownRef.current;
    const fallback = direction < 0 ? moveDownRef.current : moveUpRef.current;
    (preferred && !preferred.disabled ? preferred : fallback)?.focus();
  }, [position]);

  const handleToggleActivity = async () => {
    setBusy(true);
    const succeeded = isActive ? await deactivateTask(task.id) : await activateTask(task.id);
    setBusy(false);
    if (succeeded) {
      announce(isActive ? `Task ${task.name} stopped.` : `Task ${task.name} started.`);
    }
  };

  const handleMove = (step: number) => {
    focusAfterMoveRef.current = step;
    onMove(step);
  };

  const handleRemoveTag = async (tag: Tag) => {
    const succeeded = await removeTagFromTask(task.id, tag.id);
    if (succeeded) {
      announce(`Tag ${tag.name} removed from task ${task.name}.`);
      // The removed tag's button disappears, so move the focus to the tag field.
      tagInputRef.current?.focus();
    }
  };

  const rowClasses = [
    'task-row',
    isActive && 'is-active',
    dragProps.isDragged && 'is-dragged',
    dragProps.isDropTarget && 'is-drop-target',
  ].filter(Boolean).join(' ');

  return (
    <article
      className={rowClasses}
      aria-labelledby={headingId}
      draggable={!editing}
      onDragStart={dragProps.onDragStart}
      onDragOver={dragProps.onDragOver}
      onDrop={dragProps.onDrop}
      onDragEnd={dragProps.onDragEnd}
    >
      <div className="task-row-main">
        <span className="drag-handle" aria-hidden="true" title="Drag to rearrange">
          ⠿
        </span>

        <div className="task-row-info">
          <div className="task-row-title">
            <h3 id={headingId} className="task-name">
              {task.name}
            </h3>
            <span className={`status-badge ${isActive ? 'status-active' : 'status-inactive'}`}>
              {isActive ? 'Active' : 'Inactive'}
            </span>
          </div>
          {taskTags.length > 0 ? (
            <ul className="tag-list" aria-label={`Tags of ${task.name}`}>
              {taskTags.map((tag) => (
                <li key={tag.id} className="tag">
                  {tag.name}
                  {editing && (
                    <button
                      type="button"
                      className="tag-remove"
                      aria-label={`Remove tag ${tag.name} from task ${task.name}`}
                      onClick={() => handleRemoveTag(tag)}
                    >
                      <span aria-hidden="true">×</span>
                    </button>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <p className="no-tags">No tags</p>
          )}
        </div>

        <p className="task-time-info">
          {isActive ? (
            <>
              Running for <span className="task-timer">{formatClock(now - latestInterval.start)}</span>
            </>
          ) : latestInterval && latestInterval.end !== null ? (
            <>
              Last active <span className="task-last-active">{formatDateTime(latestInterval.end)}</span>
            </>
          ) : (
            <>Not started yet</>
          )}
        </p>

        <button
          type="button"
          className={`button task-toggle ${isActive ? 'button-stop' : 'button-start'}`}
          disabled={busy}
          onClick={handleToggleActivity}
        >
          <span aria-hidden="true">{isActive ? '■' : '▶'}</span>
          {isActive ? 'Stop' : 'Start'}
          <span className="visually-hidden"> task {task.name}</span>
        </button>

        <div className="task-row-actions">
          <button
            type="button"
            className="button button-secondary"
            aria-expanded={editing}
            onClick={() => setEditing((value) => !value)}
          >
            {editing ? 'Done' : 'Edit'}
            <span className="visually-hidden"> task {task.name}</span>
          </button>
          <div className="reorder-buttons" role="group" aria-label={`Reorder task ${task.name}`}>
            <button
              ref={moveUpRef}
              type="button"
              className="button button-secondary button-icon"
              disabled={isFirst}
              aria-label={`Move task ${task.name} up`}
              title="Move up"
              onClick={() => handleMove(-1)}
            >
              <span aria-hidden="true">↑</span>
            </button>
            <button
              ref={moveDownRef}
              type="button"
              className="button button-secondary button-icon"
              disabled={isLast}
              aria-label={`Move task ${task.name} down`}
              title="Move down"
              onClick={() => handleMove(1)}
            >
              <span aria-hidden="true">↓</span>
            </button>
          </div>
        </div>
      </div>

      {editing && (
        <div className="task-edit-panel">
          <RenameTaskForm task={task} />
          <TagEditor task={task} inputRef={tagInputRef} />
          <div className="task-edit-footer">
            <Link to={`/intervals?task=${task.id}`} className="text-link">
              Show the history<span className="visually-hidden"> of task {task.name}</span>
            </Link>
            <button type="button" className="button button-danger" onClick={onRequestDelete}>
              Delete task
            </button>
          </div>
        </div>
      )}
    </article>
  );
}
