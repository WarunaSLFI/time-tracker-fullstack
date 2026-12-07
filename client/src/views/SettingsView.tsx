/**
 * Settings view: lets the user change the theme and switch between the
 * default mode and the alternative mode. The settings are saved to the
 * server immediately and read from it when the application starts.
 */
import { DataGate } from '../components/DataGate.tsx';
import { THEMES } from '../config.ts';
import { useAnnouncer } from '../context/AnnouncerContext.ts';
import { useData } from '../context/DataContext.ts';
import { useDocumentTitle } from '../hooks/useDocumentTitle.ts';
import type { Theme } from '../types.ts';

function SettingsForm() {
  const { options, activeTaskIds, setTheme, setAlternativeMode } = useData();
  const announce = useAnnouncer();

  const handleThemeChange = async (theme: Theme) => {
    const label = THEMES.find((item) => item.value === theme)?.label ?? theme;
    if (await setTheme(theme)) {
      announce(`Theme changed to ${label}. Setting saved.`);
    }
  };

  const handleModeChange = async (alternative: boolean) => {
    if (await setAlternativeMode(alternative)) {
      announce(`${alternative ? 'Alternative' : 'Default'} mode selected. Setting saved.`);
    }
  };

  return (
    <>
      <p className="status-message">Changes are saved automatically.</p>
      <div className="settings-grid">
        <fieldset className="panel radio-group">
          <legend className="panel-title">Theme</legend>
          {THEMES.map((theme) => (
            <label key={theme.value} className="radio-option">
              <input
                type="radio"
                name="theme"
                value={theme.value}
                checked={options.theme === theme.value}
                onChange={() => handleThemeChange(theme.value)}
              />
              <span>{theme.label}</span>
            </label>
          ))}
        </fieldset>

        <fieldset className="panel radio-group">
          <legend className="panel-title">Mode</legend>
          <label className="radio-option">
            <input
              type="radio"
              name="mode"
              value="default"
              checked={!options.alternative}
              onChange={() => handleModeChange(false)}
            />
            <span>
              <strong>Default mode</strong>
              <span className="option-description">Several tasks can be active at the same time.</span>
            </span>
          </label>
          <label className="radio-option">
            <input
              type="radio"
              name="mode"
              value="alternative"
              checked={options.alternative}
              onChange={() => handleModeChange(true)}
            />
            <span>
              <strong>Alternative mode</strong>
              <span className="option-description">
                Only one task can be active at a time: starting a task stops the other active tasks.
              </span>
            </span>
          </label>
          {options.alternative && activeTaskIds.size > 1 && (
            <p className="info-note">
              {activeTaskIds.size} tasks are active right now. They keep running until you start another task,
              which then stops all of them.
            </p>
          )}
        </fieldset>
      </div>
    </>
  );
}

export function SettingsView() {
  useDocumentTitle('Settings');
  return (
    <>
      <h1>Settings</h1>
      <DataGate>
        <SettingsForm />
      </DataGate>
    </>
  );
}
