/**
 * About view: information about the application, its author, how to use it,
 * the technologies and third-party software used, and the use of AI tools.
 */
import { API_BASE_URL } from '../config.js';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';

export function AboutView() {
  useDocumentTitle('About');
  return (
    <>
      <h1>About Time Tracker</h1>
      <p className="lead">
        Time Tracker records the time you spend on different activities and helps you analyse how you use your
        time. An activity (a <em>task</em>) can be anything that is started and stopped: work, a school project,
        sleep, a hobby, and so on. Tasks can be grouped and described with <em>tags</em>.
      </p>

      <div className="about-grid">
        <section className="panel" aria-labelledby="about-author">
          <h2 id="about-author" className="panel-title">
            Author and course
          </h2>
          <dl className="info-list">
            <div>
              <dt>Author</dt>
              <dd>Waruna Bandara Rathnamalala</dd>
            </div>
            <div>
              <dt>Student ID</dt>
              <dd>2505569</dd>
            </div>
            <div>
              <dt>Course</dt>
              <dd>5G00DM05-3012 Full Stack Web Development, the frontend part</dd>
            </div>
            <div>
              <dt>School</dt>
              <dd>Tampere University of Applied Sciences (TAMK)</dd>
            </div>
            <div>
              <dt>Version</dt>
              <dd>1.0.0 (October 2026)</dd>
            </div>
          </dl>
        </section>

        <section className="panel" aria-labelledby="about-ai">
          <h2 id="about-ai" className="panel-title">
            Use of AI tools
          </h2>
          <p>
            The details are documented in the <code>implemented.md</code> file.
          </p>
        </section>
      </div>

      <section className="panel" aria-labelledby="about-usage">
        <h2 id="about-usage" className="panel-title">
          How to use the application
        </h2>
        <dl className="info-list usage-list">
          <div>
            <dt>Tasks</dt>
            <dd>
              Add tasks, then start and stop them with the <strong>Start</strong>/<strong>Stop</strong> buttons. Several
              tasks can be active at the same time (unless the alternative mode is on). Press <strong>Edit</strong> on a
              task row to rename the task, add or remove its tags (existing tags are suggested), open its history, or
              delete it. Filter the tasks by tags, and rearrange them by dragging the rows or with the ↑ and ↓
              buttons.
            </dd>
          </div>
          <div>
            <dt>Tags</dt>
            <dd>Create, rename, and delete tags. A deleted tag is also removed from all the tasks.</dd>
          </div>
          <div>
            <dt>Summary</dt>
            <dd>
              See the active time of each task and each tag. The task summary and the tag summary have their own
              periods, which by default cover today until the current moment. For a tag, time during which several
              of its tasks were active simultaneously is counted only once.
            </dd>
          </div>
          <div>
            <dt>Intervals</dt>
            <dd>
              Choose a task and a time period (by default, today until the current moment) to list its activity
              intervals in chronological order. Press{' '}
              <strong>Edit intervals</strong> to change start and end times, add or remove intervals, and save the
              changes. Problems such as overlapping intervals are highlighted and must be fixed before saving.
            </dd>
          </div>
          <div>
            <dt>Chart</dt>
            <dd>
              Choose a task and a range of days to see a bar chart of its daily active time. The value of each day is
              written next to its bar.
            </dd>
          </div>
          <div>
            <dt>Settings</dt>
            <dd>
              Change the theme (light, dark, or high contrast) and the mode. In the alternative mode only one task can
              be active at a time. The settings are saved on the server.
            </dd>
          </div>
        </dl>
        <h3>Keyboard use</h3>
        <p>
          Everything can be used with the keyboard: move with <kbd>Tab</kbd> and <kbd>Shift</kbd>+<kbd>Tab</kbd>,
          press buttons with <kbd>Enter</kbd> or <kbd>Space</kbd>, and close dialogs with <kbd>Esc</kbd>. The first
          <kbd>Tab</kbd> press shows a “Skip to main content” link.
        </p>
      </section>

      <div className="about-grid">
        <section className="panel" aria-labelledby="about-data">
          <h2 id="about-data" className="panel-title">
            Data and time
          </h2>
          <ul>
            <li>
              All data (tasks, tags, activation and deactivation times, and settings) is stored on the provided server
              at <code>{API_BASE_URL}</code>. Every change is saved automatically. Start the server with{' '}
              <code>node server.js</code> before using the application.
            </li>
            <li>All times are shown and stored in the local time of your computer.</li>
            <li>
              Straight apostrophes (') in names are saved as typographic apostrophes (’), because the provided server
              cannot store straight apostrophes.
            </li>
          </ul>
        </section>

        <section className="panel" aria-labelledby="about-tech">
          <h2 id="about-tech" className="panel-title">
            Technologies and licenses
          </h2>
          <p>The application is a React single-page application created with Vite. Third-party software used:</p>
          <ul>
            <li>React and React DOM – MIT License</li>
            <li>React Router – MIT License</li>
            <li>Vite and @vitejs/plugin-react – MIT License (development)</li>
            <li>Oxlint – MIT License (development)</li>
          </ul>
          <p>
            No external images, fonts, or icon sets are used. The icons are Unicode characters, and the bar chart is
            drawn with SVG by the application itself.
          </p>
        </section>
      </div>
    </>
  );
}
