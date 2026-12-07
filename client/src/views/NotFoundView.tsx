/**
 * Shown when the address does not match any view of the application.
 */
import { Link } from 'react-router';
import { useDocumentTitle } from '../hooks/useDocumentTitle.ts';

export function NotFoundView() {
  useDocumentTitle('Page not found');
  return (
    <>
      <h1>Page not found</h1>
      <p>
        There is no view at this address. <Link to="/">Go to the task list</Link>.
      </p>
    </>
  );
}
