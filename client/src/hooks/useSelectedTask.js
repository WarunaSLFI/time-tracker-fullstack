import { useSearchParams } from 'react-router';
import { useData } from '../context/DataContext.js';

/**
 * Keeps the selected task in the "task" URL search parameter, so that links
 * (e.g. "History" on a task card) can open a view with a task already selected.
 * @returns {[object|null, (taskId: number) => void]} The selected task (the first
 *          task if none or an unknown one is selected) and a function for selecting a task.
 */
export function useSelectedTask() {
  const { tasks } = useData();
  const [searchParams, setSearchParams] = useSearchParams();
  const requestedId = Number(searchParams.get('task'));
  const selectedTask = tasks.find((task) => task.id === requestedId) ?? tasks[0] ?? null;

  const selectTask = (taskId) => {
    setSearchParams({ task: String(taskId) }, { replace: true });
  };

  return [selectedTask, selectTask];
}
