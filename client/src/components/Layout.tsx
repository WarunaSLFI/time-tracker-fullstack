/**
 * The common page layout: skip link, a sidebar with the application name and
 * the navigation (shown as a top bar on narrow screens), a banner for failed
 * save operations, and the main content area.
 */
import { type ReactNode, useEffect, useRef } from 'react';
import { Link, useLocation } from 'react-router';
import { useData } from '../context/DataContext.ts';
import { Navigation } from './Navigation.tsx';

/** Shows an error message when saving a change to the server has failed. */
function ActionErrorBanner() {
  const { actionError, clearActionError } = useData();
  if (!actionError) {
    return null;
  }
  return (
    <div className="content-inner">
      <div className="alert alert-error" role="alert">
        <p>
          <strong>The change could not be saved.</strong> {actionError}
        </p>
        <button type="button" className="button button-secondary" onClick={clearActionError}>
          Dismiss
        </button>
      </div>
    </div>
  );
}

export function Layout({ children }: { children: ReactNode }) {
  const location = useLocation();
  const mainRef = useRef<HTMLElement>(null);
  const previousPathRef = useRef(location.pathname);

  // After navigating to another view, move the keyboard focus to the main
  // content so that keyboard and screen reader users start from the new view.
  useEffect(() => {
    if (previousPathRef.current !== location.pathname) {
      previousPathRef.current = location.pathname;
      mainRef.current?.focus();
    }
  }, [location.pathname]);

  return (
    <>
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>
      <div className="app-shell">
        <header className="app-sidebar">
          <div className="app-brand">
            <p className="app-title">
              <Link to="/">
                <span aria-hidden="true">⏱ </span>Time Tracker
              </Link>
            </p>
            <p className="app-tagline">See where your time goes</p>
          </div>
          <Navigation />
          <p className="app-sidebar-footer">Full Stack Web Development course assignment · TAMK 2026</p>
        </header>
        <div className="app-content">
          <ActionErrorBanner />
          <main id="main-content" ref={mainRef} tabIndex={-1} className="content-inner app-main">
            {children}
          </main>
        </div>
      </div>
    </>
  );
}
