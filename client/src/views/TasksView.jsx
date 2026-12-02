/**
 * Tasks view: shows the task elements and lets the user add, remove, edit,
 * filter, rearrange, start, and stop tasks.
 */
import { useRef, useState } from 'react';
import { AddTaskForm } from '../components/AddTaskForm.jsx';
import { ConfirmDialog } from '../components/ConfirmDialog.jsx';
import { DataGate } from '../components/DataGate.jsx';
import { MATCH_ALL, TagFilter } from '../components/TagFilter.jsx';
import { TaskRow } from '../components/TaskRow.jsx';
import { useAnnouncer } from '../context/AnnouncerContext.js';
import { useData } from '../context/DataContext.js';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';
import { useNow } from '../hooks/useNow.js';

/** Returns a copy of the array with the item at index "from" moved to index "to". */
function moveItem(items, from, to) {
  const result = [...items];
  const [item] = result.splice(from, 1);
  result.splice(to, 0, item);
  return result;
}

function TaskList() {
  const { tasks, tagsById, activeTaskIds, options, reorderTasks, deleteTask } = useData();
  const announce = useAnnouncer();
  const now = useNow(1000);
  const [selectedTagIds, setSelectedTagIds] = useState([]);
  const [matchMode, setMatchMode] = useState(MATCH_ALL);
  const [taskToDelete, setTaskToDelete] = useState(null);
  const [recentlyAddedId, setRecentlyAddedId] = useState(null);
  const [addedMessage, setAddedMessage] = useState('');
  const [draggedId, setDraggedId] = useState(null);
  const [dropTargetId, setDropTargetId] = useState(null);
  const listHeadingRef = useRef(null);

  // Ignore selected tags that no longer exist (e.g. deleted in the Tags view).
  const filterTagIds = selectedTagIds.filter((id) => tagsById.has(id));
  const isFiltered = filterTagIds.length > 0;
  const visibleTasks = !isFiltered
    ? tasks
    : tasks.filter((task) =>
      matchMode === MATCH_ALL
        ? filterTagIds.every((id) => task.tagIds.includes(id))
        : filterTagIds.some((id) => task.tagIds.includes(id)),
    );
  const allTaskIds = tasks.map((task) => task.id);

  const handleTaskAdded = (id, name) => {
    setRecentlyAddedId(id);
    const hiddenByFilter = isFiltered;
    const message = hiddenByFilter
      ? `Task “${name}” added. It is not shown because of the tag filter.`
      : `Task “${name}” added. You can now add tags to it.`;
    setAddedMessage(message);
    announce(message);
  };

  /** Moves a task one step earlier (-1) or later (+1) among the visible tasks. */
  const handleMove = (task, step) => {
    const visibleIndex = visibleTasks.findIndex((item) => item.id === task.id);
    const neighbor = visibleTasks[visibleIndex + step];
    if (!neighbor) {
      return;
    }
    const from = allTaskIds.indexOf(task.id);
    const to = allTaskIds.indexOf(neighbor.id);
    const newOrder = [...allTaskIds];
    [newOrder[from], newOrder[to]] = [newOrder[to], newOrder[from]];
    reorderTasks(newOrder);
    announce(`Task ${task.name} moved to position ${visibleIndex + step + 1} of ${visibleTasks.length}.`);
  };

  /** Moves the dragged task to the position of the task it was dropped on. */
  const handleDropOn = (targetTask) => {
    if (draggedId === null || draggedId === targetTask.id) {
      return;
    }
    const newOrder = moveItem(allTaskIds, allTaskIds.indexOf(draggedId), allTaskIds.indexOf(targetTask.id));
    reorderTasks(newOrder);
    const draggedTask = tasks.find((task) => task.id === draggedId);
    announce(`Task ${draggedTask?.name ?? ''} moved.`);
  };

  /** Creates the drag and drop handlers for one task row. */
  const createDragProps = (task) => ({
    isDragged: draggedId === task.id,
    isDropTarget: dropTargetId === task.id && draggedId !== task.id,
    onDragStart: (event) => {
      event.dataTransfer.effectAllowed = 'move';
      // Firefox only starts dragging if some data is set. A custom type is used so that
      // the data is not dropped as text into input fields or handled by the browser.
      event.dataTransfer.setData('application/x-time-tracker-task', String(task.id));
      setDraggedId(task.id);
    },
    onDragOver: (event) => {
      if (draggedId !== null && draggedId !== task.id) {
        event.preventDefault();
        event.dataTransfer.dropEffect = 'move';
        setDropTargetId(task.id);
      }
    },
    onDrop: (event) => {
      event.preventDefault();
      handleDropOn(task);
      setDraggedId(null);
      setDropTargetId(null);
    },
    onDragEnd: () => {
      setDraggedId(null);
      setDropTargetId(null);
    },
  });

  const confirmDelete = async () => {
    const task = taskToDelete;
    setTaskToDelete(null);
    const succeeded = await deleteTask(task.id);
    if (succeeded) {
      announce(`Task ${task.name} deleted.`);
      listHeadingRef.current?.focus();
    }
  };

  return (
    <>
      <div className="tasks-toolbar">
        <AddTaskForm onAdded={handleTaskAdded} />
        <TagFilter
          selectedTagIds={filterTagIds}
          onSelectedTagIdsChange={setSelectedTagIds}
          matchMode={matchMode}
          onMatchModeChange={setMatchMode}
        />
      </div>

      {addedMessage && <p className="status-message">{addedMessage}</p>}

      {options.alternative && (
        <p className="info-note">
          <strong>Alternative mode is on:</strong> starting a task stops all the other active tasks.
        </p>
      )}

      <section aria-labelledby="task-list-heading">
        <div className="section-heading-row">
          <h2 id="task-list-heading" ref={listHeadingRef} tabIndex={-1}>
            Task list
          </h2>
          <p className="hint" aria-live="polite">
            {isFiltered ? `Showing ${visibleTasks.length} of ${tasks.length} tasks` : `${tasks.length} tasks`}
            {` · ${activeTaskIds.size} active`}
          </p>
        </div>
        {tasks.length > 1 && (
          <p className="hint">
            Tip: rearrange the tasks by dragging the rows or with the ↑ and ↓ buttons on each row.
          </p>
        )}

        {visibleTasks.length === 0 ? (
          <p className="empty-message">
            {tasks.length === 0 ? 'There are no tasks yet. Add one above.' : 'No tasks match the selected tags.'}
          </p>
        ) : (
          <ol className="task-rows">
            {visibleTasks.map((task, index) => (
              <li key={task.id}>
                <TaskRow
                  task={task}
                  now={now}
                  position={index}
                  isFirst={index === 0}
                  isLast={index === visibleTasks.length - 1}
                  onMove={(step) => handleMove(task, step)}
                  onRequestDelete={() => setTaskToDelete(task)}
                  openEditor={task.id === recentlyAddedId}
                  dragProps={createDragProps(task)}
                />
              </li>
            ))}
          </ol>
        )}
      </section>

      {taskToDelete && (
        <ConfirmDialog
          title="Delete task?"
          confirmLabel="Delete task"
          onConfirm={confirmDelete}
          onCancel={() => setTaskToDelete(null)}
        >
          <p>
            The task “{taskToDelete.name}” and all of its recorded activity will be deleted permanently.
          </p>
        </ConfirmDialog>
      )}
    </>
  );
}

export function TasksView() {
  useDocumentTitle('Tasks');
  return (
    <>
      <h1>Tasks</h1>
      <DataGate>
        <TaskList />
      </DataGate>
    </>
  );
}
