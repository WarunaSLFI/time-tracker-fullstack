/** Environment variables read by Vite from the .env file (see vite.config.ts). */
interface ImportMetaEnv {
  /** Base URL of the REST API, e.g. "http://localhost:3010" or "/api". */
  readonly VITE_API_URL?: string;
}
