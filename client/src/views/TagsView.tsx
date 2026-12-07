/**
 * Tags view: lists all the tags and lets the user create, rename, and delete them.
 * (Tags are attached to and removed from tasks in the Tasks view.)
 */
import { type FormEvent, useId, useRef, useState } from 'react';
import { ConfirmDialog } from '../components/ConfirmDialog.tsx';
import { DataGate } from '../components/DataGate.tsx';
import { MAX_TAG_NAME_LENGTH } from '../config.ts';
import { useAnnouncer } from '../context/AnnouncerContext.ts';
import { useData } from '../context/DataContext.ts';
import { useDocumentTitle } from '../hooks/useDocumentTitle.ts';
import type { Tag } from '../types.ts';
import { namesEqual, normalizeName, validateName } from '../utils/text.ts';

/**
 * Validates a tag name, also checking that no other tag has the same name.
 * @returns An error message, or null when the name is valid.
 */
function validateTagName(name: string, tags: Tag[], ignoredTagId: number | null = null): string | null {
  const error = validateName(name, MAX_TAG_NAME_LENGTH, 'Tag name');
  if (error) {
    return error;
  }
  const duplicate = tags.find((tag) => tag.id !== ignoredTagId && namesEqual(tag.name, name));
  return duplicate ? `A tag called “${duplicate.name}” already exists.` : null;
}

/** Form for creating a new tag. */
function CreateTagForm() {
  const { tags, createTag } = useData();
  const announce = useAnnouncer();
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const inputId = useId();
  const errorId = useId();

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const tagName = normalizeName(name);
    const validationError = validateTagName(tagName, tags);
    if (validationError) {
      setError(validationError);
      return;
    }
    setBusy(true);
    const succeeded = await createTag(tagName);
    setBusy(false);
    if (succeeded) {
      setName('');
      announce(`Tag ${tagName} created.`);
    }
  };

  return (
    <form className="panel inline-form" onSubmit={handleSubmit}>
      <h2 className="panel-title">
        <label htmlFor={inputId}>Create a new tag</label>
      </h2>
      <div className="inline-form-row">
        <input
          id={inputId}
          type="text"
          className="input"
          value={name}
          maxLength={MAX_TAG_NAME_LENGTH}
          autoComplete="off"
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={error ? errorId : undefined}
          onChange={(event) => {
            setName(event.target.value);
            setError('');
          }}
        />
        <button type="submit" className="button button-primary" disabled={busy}>
          Create tag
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

interface TagRowProps {
  tag: Tag;
  usageCount: number;
  onRequestDelete: () => void;
}

/** One row of the tag table, with an inline rename form. */
function TagRow({ tag, usageCount, onRequestDelete }: TagRowProps) {
  const { tags, renameTag } = useData();
  const announce = useAnnouncer();
  const [renaming, setRenaming] = useState(false);
  const [name, setName] = useState(tag.name);
  const [error, setError] = useState('');
  const renameButtonRef = useRef<HTMLButtonElement>(null);
  const inputId = useId();
  const errorId = useId();

  const stopRenaming = () => {
    setRenaming(false);
    setError('');
    // Return the focus to the button that opened the form (after it has been rendered again).
    setTimeout(() => renameButtonRef.current?.focus(), 0);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const newName = normalizeName(name);
    const validationError = validateTagName(newName, tags, tag.id);
    if (validationError) {
      setError(validationError);
      return;
    }
    if (newName !== tag.name) {
      const succeeded = await renameTag(tag.id, newName);
      if (!succeeded) {
        return;
      }
      announce(`Tag renamed to ${newName}.`);
    }
    stopRenaming();
  };

  return (
    <tr>
      <td data-label="Tag">
        {renaming ? (
          <form className="inline-form" onSubmit={handleSubmit}>
            <label htmlFor={inputId} className="visually-hidden">
              New name for tag {tag.name}
            </label>
            <div className="inline-form-row">
              <input
                id={inputId}
                type="text"
                className="input"
                value={name}
                maxLength={MAX_TAG_NAME_LENGTH}
                autoComplete="off"
                autoFocus
                aria-invalid={error ? 'true' : undefined}
                aria-describedby={error ? errorId : undefined}
                onChange={(event) => {
                  setName(event.target.value);
                  setError('');
                }}
                onKeyDown={(event) => {
                  if (event.key === 'Escape') {
                    stopRenaming();
                  }
                }}
              />
              <button type="submit" className="button button-primary">
                Save
              </button>
              <button type="button" className="button button-secondary" onClick={stopRenaming}>
                Cancel
              </button>
            </div>
            {error && (
              <p id={errorId} className="field-error">
                {error}
              </p>
            )}
          </form>
        ) : (
          <span className="tag">{tag.name}</span>
        )}
      </td>
      <td data-label="Used by">
        {usageCount === 1 ? '1 task' : `${usageCount} tasks`}
      </td>
      <td data-label="Actions">
        {!renaming && (
          <div className="button-row">
            <button
              ref={renameButtonRef}
              type="button"
              className="button button-secondary"
              onClick={() => {
                setName(tag.name);
                setRenaming(true);
              }}
            >
              Rename<span className="visually-hidden"> tag {tag.name}</span>
            </button>
            <button type="button" className="button button-danger" onClick={onRequestDelete}>
              Delete<span className="visually-hidden"> tag {tag.name}</span>
            </button>
          </div>
        )}
      </td>
    </tr>
  );
}

function TagManager() {
  const { tags, tasks, deleteTag } = useData();
  const announce = useAnnouncer();
  const [tagToDelete, setTagToDelete] = useState<Tag | null>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);

  const usageCounts = new Map(tags.map((tag) => [tag.id, 0]));
  for (const task of tasks) {
    for (const tagId of task.tagIds) {
      const count = usageCounts.get(tagId);
      if (count !== undefined) {
        usageCounts.set(tagId, count + 1);
      }
    }
  }
  const usageCountOf = (tagId: number) => usageCounts.get(tagId) ?? 0;
  const sortedTags = [...tags].sort((a, b) => a.name.localeCompare(b.name));

  const confirmDelete = async (tag: Tag) => {
    setTagToDelete(null);
    const succeeded = await deleteTag(tag.id);
    if (succeeded) {
      announce(`Tag ${tag.name} deleted.`);
      headingRef.current?.focus();
    }
  };

  return (
    <>
      <CreateTagForm />
      <section aria-labelledby="all-tags-heading">
        <h2 id="all-tags-heading" ref={headingRef} tabIndex={-1}>
          All tags ({tags.length})
        </h2>
        {sortedTags.length === 0 ? (
          <p className="empty-message">There are no tags yet.</p>
        ) : (
          <table className="data-table responsive-table">
            <thead>
              <tr>
                <th scope="col">Tag</th>
                <th scope="col">Used by</th>
                <th scope="col">Actions</th>
              </tr>
            </thead>
            <tbody>
              {sortedTags.map((tag) => (
                <TagRow
                  key={tag.id}
                  tag={tag}
                  usageCount={usageCountOf(tag.id)}
                  onRequestDelete={() => setTagToDelete(tag)}
                />
              ))}
            </tbody>
          </table>
        )}
      </section>

      {tagToDelete && (
        <ConfirmDialog
          title="Delete tag?"
          confirmLabel="Delete tag"
          onConfirm={() => confirmDelete(tagToDelete)}
          onCancel={() => setTagToDelete(null)}
        >
          <p>
            The tag “{tagToDelete.name}” will be deleted permanently
            {usageCountOf(tagToDelete.id) > 0
              ? ` and removed from ${usageCountOf(tagToDelete.id)} task(s).`
              : '.'}
          </p>
        </ConfirmDialog>
      )}
    </>
  );
}

export function TagsView() {
  useDocumentTitle('Tags');
  return (
    <>
      <h1>Tags</h1>
      <p className="lead">
        Create, rename, and delete tags here. Add tags to tasks and remove them in the Tasks view (Edit button on a task).
      </p>
      <DataGate>
        <TagManager />
      </DataGate>
    </>
  );
}
