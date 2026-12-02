/**
 * A drop-down list for selecting one of the tasks.
 * Use together with the useSelectedTask hook.
 */
import { useId } from 'react';
import { useData } from '../context/DataContext.js';

/**
 * @param {object} props
 * @param {{ id: number }|null} props.selectedTask
 * @param {(taskId: number) => void} props.onSelect
 * @param {boolean} [props.disabled]
 */
export function TaskSelect({ selectedTask, onSelect, disabled = false }) {
  const { tasks } = useData();
  const selectId = useId();

  return (
    <div className="field">
      <label htmlFor={selectId} className="field-label">
        Task
      </label>
      <select
        id={selectId}
        className="input"
        value={selectedTask ? String(selectedTask.id) : ''}
        disabled={disabled}
        onChange={(event) => onSelect(Number(event.target.value))}
      >
        {tasks.map((task) => (
          <option key={task.id} value={String(task.id)}>
            {task.name}
          </option>
        ))}
      </select>
    </div>
  );
}
