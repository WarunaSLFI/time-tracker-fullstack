import { useSearchParams } from 'react-router';
import { useData } from '../context/DataContext.ts';
import type { Task } from '../types.ts';

/**
 * Keeps the selected task in the "task" URL search parameter, so that links
 * (e.g. "History" on a task card) can open a view with a task already selected.
 * @returns The selected task (the first task if none or an unknown one is
 *          selected) and a function for selecting a task.
 */
export function useSelectedTask(): [Task | null, (taskId: number) => void] {
  const { tasks } = useData();
  const [searchParams, setSearchParams] = useSearchParams();
  const requestedId = Number(searchParams.get('task'));
  const selectedTask = tasks.find((task) => task.id === requestedId) ?? tasks[0] ?? null;

  const selectTask = (taskId: number) => {
    setSearchParams({ task: String(taskId) }, { replace: true });
  };

  return [selectedTask, selectTask];
}
