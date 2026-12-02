/**
 * Renders its children only after the data has been loaded from the server.
 * Shows a loading message while loading and an error message (with a retry
 * button) if the server could not be reached.
 */
import { API_BASE_URL } from '../config.js';
import { useData } from '../context/DataContext.js';

export function DataGate({ children }) {
  const { status, loadError, reload } = useData();

  if (status === 'loading') {
    return (
      <p className="status-message" role="status">
        Loading data from the server…
      </p>
    );
  }

  if (status === 'error') {
    return (
      <section className="alert alert-error" role="alert" aria-labelledby="load-error-title">
        <h2 id="load-error-title">Could not load the data</h2>
        <p>{loadError}</p>
        <p>
          Make sure that the provided server is running at <code>{API_BASE_URL}</code> (start it with{' '}
          <code>node server.js</code> in the server directory), then try again.
        </p>
        <button type="button" className="button button-primary" onClick={reload}>
          Try again
        </button>
      </section>
    );
  }

  return children;
}
