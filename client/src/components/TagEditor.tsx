/**
 * Lets the user add tags to a task. Existing tags are suggested while typing
 * (and listed when the field is empty) so that they are easy to reuse with a
 * single click. Typing a name that does not exist yet creates a new tag.
 */
import { type FormEvent, type RefObject, useId, useRef, useState } from 'react';
import { MAX_TAG_NAME_LENGTH } from '../config.ts';
import { useAnnouncer } from '../context/AnnouncerContext.ts';
import { useData } from '../context/DataContext.ts';
import type { Task } from '../types.ts';
import { normalizeName, validateName } from '../utils/text.ts';

/** Maximum number of suggestions shown at once. */
const MAX_SUGGESTIONS = 12;

interface TagEditorProps {
  task: Task;
  /** Optional ref to the text field. */
  inputRef?: RefObject<HTMLInputElement | null>;
}

export function TagEditor({ task, inputRef: externalInputRef }: TagEditorProps) {
  const { tags, addTagToTask, findTagByName } = useData();
  const announce = useAnnouncer();
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const internalInputRef = useRef<HTMLInputElement>(null);
  const inputRef = externalInputRef ?? internalInputRef;
  const inputId = useId();
  const errorId = useId();
  const suggestionsLabelId = useId();

  const normalizedText = normalizeName(text);
  const query = normalizedText.toLocaleLowerCase();
  const matchingTags = tags
    .filter((tag) => !task.tagIds.includes(tag.id))
    .filter((tag) => tag.name.toLocaleLowerCase().includes(query))
    .sort((a, b) => a.name.localeCompare(b.name));
  const suggestions = matchingTags.slice(0, MAX_SUGGESTIONS);
  const hiddenSuggestionCount = matchingTags.length - suggestions.length;
  const willCreateNewTag = normalizedText.length > 0 && !findTagByName(normalizedText);

  /** Adds the tag with the given name to the task, creating the tag if needed. */
  const addTag = async (name: string) => {
    const tagName = normalizeName(name);
    const validationError = validateName(tagName, MAX_TAG_NAME_LENGTH, 'Tag name');
    if (validationError) {
      setError(validationError);
      inputRef.current?.focus();
      return;
    }
    const existingTag = findTagByName(tagName);
    if (existingTag && task.tagIds.includes(existingTag.id)) {
      setError(`The task already has the tag “${existingTag.name}”.`);
      inputRef.current?.focus();
      return;
    }
    setBusy(true);
    const succeeded = await addTagToTask(task.id, tagName);
    setBusy(false);
    if (succeeded) {
      setText('');
      setError('');
      announce(`Tag ${existingTag?.name ?? tagName} added to task ${task.name}.`);
      inputRef.current?.focus();
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    addTag(text);
  };

  return (
    <div className="tag-editor">
      <form className="inline-form" onSubmit={handleSubmit}>
        <label htmlFor={inputId} className="field-label">
          Add a tag
        </label>
        <div className="inline-form-row">
          <input
            ref={inputRef}
            id={inputId}
            type="text"
            className="input"
            value={text}
            maxLength={MAX_TAG_NAME_LENGTH}
            autoComplete="off"
            aria-invalid={error ? 'true' : undefined}
            aria-describedby={error ? errorId : undefined}
            onChange={(event) => {
              setText(event.target.value);
              setError('');
            }}
          />
          <button type="submit" className="button button-secondary" disabled={busy}>
            Add
          </button>
        </div>
      </form>
      {error && (
        <p id={errorId} className="field-error">
          {error}
        </p>
      )}
      {willCreateNewTag && !error && (
        <p className="hint">
          “{normalizedText}” is a new tag. Press <strong>Add</strong> to create it.
        </p>
      )}
      {suggestions.length > 0 && (
        <div className="tag-suggestions">
          <p id={suggestionsLabelId} className="hint">
            {query ? 'Matching existing tags:' : 'Reuse an existing tag:'}
          </p>
          <ul className="tag-list" aria-labelledby={suggestionsLabelId}>
            {suggestions.map((tag) => (
              <li key={tag.id}>
                <button
                  type="button"
                  className="tag tag-suggestion"
                  disabled={busy}
                  onClick={() => addTag(tag.name)}
                >
                  <span aria-hidden="true">+ </span>
                  <span className="visually-hidden">Add tag </span>
                  {tag.name}
                </button>
              </li>
            ))}
          </ul>
          {hiddenSuggestionCount > 0 && (
            <p className="hint">…and {hiddenSuggestionCount} more. Type to narrow down the list.</p>
          )}
        </div>
      )}
    </div>
  );
}
