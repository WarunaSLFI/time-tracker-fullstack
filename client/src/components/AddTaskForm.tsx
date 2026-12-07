/**
 * Form for adding a new task.
 */
import { type FormEvent, useId, useState } from 'react';
import { MAX_TASK_NAME_LENGTH } from '../config.ts';
import { useData } from '../context/DataContext.ts';
import { normalizeName, validateName } from '../utils/text.ts';

interface AddTaskFormProps {
  /** Called after the task has been saved. */
  onAdded: (id: number, name: string) => void;
}

export function AddTaskForm({ onAdded }: AddTaskFormProps) {
  const { addTask } = useData();
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const inputId = useId();
  const errorId = useId();

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const taskName = normalizeName(name);
    const validationError = validateName(taskName, MAX_TASK_NAME_LENGTH, 'Task name');
    if (validationError) {
      setError(validationError);
      return;
    }
    setBusy(true);
    const newId = await addTask(taskName);
    setBusy(false);
    if (newId !== null) {
      setName('');
      onAdded(newId, taskName);
    }
  };

  return (
    <form className="panel add-task-bar inline-form" onSubmit={handleSubmit}>
      <h2 className="panel-title">
        <label htmlFor={inputId}>Add a new task</label>
      </h2>
      <div className="inline-form-row">
        <input
          id={inputId}
          type="text"
          className="input"
          placeholder="e.g. Write the report"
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
        <button type="submit" className="button button-primary" disabled={busy}>
          Add task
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
