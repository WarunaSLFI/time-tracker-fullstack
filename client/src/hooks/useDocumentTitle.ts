import { useEffect } from 'react';

const APP_NAME = 'Time Tracker';

/** Sets the browser tab title for the current view, e.g. "Tasks – Time Tracker". */
export function useDocumentTitle(viewTitle: string): void {
  useEffect(() => {
    document.title = viewTitle ? `${viewTitle} – ${APP_NAME}` : APP_NAME;
  }, [viewTitle]);
}
