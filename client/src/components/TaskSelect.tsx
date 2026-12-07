/**
 * A drop-down list for selecting one of the tasks.
 * Use together with the useSelectedTask hook.
 */
import { useId } from 'react';
import { useData } from '../context/DataContext.ts';
import type { Task } from '../types.ts';

interface TaskSelectProps {
  selectedTask: Task | null;
  onSelect: (taskId: number) => void;
  disabled?: boolean;
}

export function TaskSelect({ selectedTask, onSelect, disabled = false }: TaskSelectProps) {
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
