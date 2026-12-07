/**
 * Renders its children only after the data has been loaded from the server.
 * Shows a loading message while loading and an error message (with a retry
 * button) if the server could not be reached.
 */
import type { ReactNode } from 'react';
import { API_BASE_URL } from '../config.ts';
import { useData } from '../context/DataContext.ts';

export function DataGate({ children }: { children: ReactNode }) {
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
          Make sure that the server is running at <code>{API_BASE_URL}</code> (start it with{' '}
          <code>npm run dev</code> in the server directory), then try again.
        </p>
        <button type="button" className="button button-primary" onClick={reload}>
          Try again
        </button>
      </section>
    );
  }

  return children;
}
