import { applyMusicVolume } from "./music";

export type Toggle = "On" | "Off";

export type Settings = {
  masterVolume: number;
  music: number;
  soundEffects: number;
  brightness: number;
  muteAll: Toggle;
  confirmDecisions: Toggle;
  jumpscares: Toggle;
};

export const DEFAULT_SETTINGS: Settings = {
  masterVolume: 80,
  music: 60,
  soundEffects: 90,
  brightness: 55,
  muteAll: "Off",
  confirmDecisions: "On",
  jumpscares: "On",
};

const STORAGE_KEY = "zombie-settings";

// Unreadable or blocked storage falls back to the defaults instead of crashing the page
export function loadSettings(): Settings {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? { ...DEFAULT_SETTINGS, ...JSON.parse(saved) } : DEFAULT_SETTINGS;
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: Settings) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {}
}

export function applyBrightness(value: number) {
  document.documentElement.style.setProperty("--brightness", String(0.5 + value / 110));
}

// Puts every setting that changes the page right now (brightness, music volume) into effect
export function applySettings(settings: Settings) {
  applyBrightness(settings.brightness);
  applyMusicVolume(settings);
}
