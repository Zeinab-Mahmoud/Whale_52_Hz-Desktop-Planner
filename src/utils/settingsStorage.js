const SETTINGS_KEY = '52hz-settings';

const DEFAULT_SETTINGS = {
  alarmSoundPath: null,
  theme: 'dark',
  wakeUpTime: '07:00',
  taskMinutes: 30,
};

export function loadSettings() {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch (err) {
    console.warn('Failed to load settings, using defaults:', err);
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(settings) {
  try {
    const current = loadSettings();
    localStorage.setItem(SETTINGS_KEY, JSON.stringify({ ...current, ...settings }));
  } catch (err) {
    console.warn('Failed to save settings:', err);
  }
}
