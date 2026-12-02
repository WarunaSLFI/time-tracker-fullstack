/**
 * Controls for filtering the task elements by tags.
 * Each tag is a toggle button; the user can choose whether a task must have
 * all the selected tags or just any of them. A status line always tells
 * which filter is currently in use.
 */
import { useId } from 'react';
import { useData } from '../context/DataContext.js';

export const MATCH_ALL = 'all';
export const MATCH_ANY = 'any';

/** Describes the current filter in words, e.g. "Showing tasks that have all of: school, hobby". */
function describeFilter(selectedTags, matchMode) {
  if (selectedTags.length === 0) {
    return 'No filter in use: all tasks are shown.';
  }
  const names = selectedTags.map((tag) => tag.name).join(', ');
  if (selectedTags.length === 1) {
    return `Showing tasks that have the tag: ${names}`;
  }
  return `Showing tasks that have ${matchMode === MATCH_ALL ? 'all' : 'any'} of: ${names}`;
}

/**
 * @param {object} props
 * @param {number[]} props.selectedTagIds
 * @param {(ids: number[]) => void} props.onSelectedTagIdsChange
 * @param {string} props.matchMode MATCH_ALL or MATCH_ANY.
 * @param {(mode: string) => void} props.onMatchModeChange
 */
export function TagFilter({ selectedTagIds, onSelectedTagIdsChange, matchMode, onMatchModeChange }) {
  const { tags } = useData();
  const titleId = useId();
  const sortedTags = [...tags].sort((a, b) => a.name.localeCompare(b.name));
  const selectedTags = sortedTags.filter((tag) => selectedTagIds.includes(tag.id));

  const toggleTag = (tagId) => {
    onSelectedTagIdsChange(
      selectedTagIds.includes(tagId)
        ? selectedTagIds.filter((id) => id !== tagId)
        : [...selectedTagIds, tagId],
    );
  };

  return (
    <section className="panel filter-bar" aria-labelledby={titleId}>
      <h2 id={titleId} className="panel-title">
        Filter by tags
      </h2>
      {sortedTags.length === 0 ? (
        <p className="hint">There are no tags yet.</p>
      ) : (
        <>
          <p className="filter-status" aria-live="polite">
            {describeFilter(selectedTags, matchMode)}
          </p>
          <ul className="tag-list">
            {sortedTags.map((tag) => {
              const selected = selectedTagIds.includes(tag.id);
              return (
                <li key={tag.id}>
                  <button
                    type="button"
                    className={`tag tag-toggle${selected ? ' is-selected' : ''}`}
                    aria-pressed={selected}
                    onClick={() => toggleTag(tag.id)}
                  >
                    {selected && <span aria-hidden="true">✓ </span>}
                    {tag.name}
                  </button>
                </li>
              );
            })}
          </ul>
          <div className="filter-bar-options">
            <fieldset className="radio-group compact inline">
              <legend>Show tasks that have</legend>
              <label>
                <input
                  type="radio"
                  name="tag-match-mode"
                  value={MATCH_ALL}
                  checked={matchMode === MATCH_ALL}
                  onChange={() => onMatchModeChange(MATCH_ALL)}
                />
                all the selected tags
              </label>
              <label>
                <input
                  type="radio"
                  name="tag-match-mode"
                  value={MATCH_ANY}
                  checked={matchMode === MATCH_ANY}
                  onChange={() => onMatchModeChange(MATCH_ANY)}
                />
                any of the selected tags
              </label>
            </fieldset>
            <button
              type="button"
              className="button button-secondary button-small"
              disabled={selectedTagIds.length === 0}
              onClick={() => onSelectedTagIdsChange([])}
            >
              Clear filter
            </button>
          </div>
        </>
      )}
    </section>
  );
}
