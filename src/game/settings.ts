import { applyMusicVolume } from "./music";

export type Toggle = "On" | "Off";
export type TextSize = "Small" | "Medium" | "Large";
export type TextSpeed = "Slow" | "Normal" | "Instant";

export type Settings = {
  masterVolume: number;
  music: number;
  soundEffects: number;
  brightness: number;
  textSize: TextSize;
  textSpeed: TextSpeed;
  muteAll: Toggle;
  confirmDecisions: Toggle;
  jumpscares: Toggle;
};

export const DEFAULT_SETTINGS: Settings = {
  masterVolume: 80,
  music: 60,
  soundEffects: 90,
  brightness: 55,
  textSize: "Medium",
  textSpeed: "Normal",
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

const TEXT_SCALE: Record<TextSize, number> = { Small: 0.9, Medium: 1, Large: 1.15 };

// Scales everything drawn over the dashboard: events, night reports, the tutorial and the pause menu
export function applyTextSize(size: TextSize) {
  document.documentElement.style.setProperty("--text-scale", String(TEXT_SCALE[size] ?? 1));
}

// Milliseconds per letter when story text is typed out; 0 shows it all at once
const TEXT_DELAY: Record<TextSpeed, number> = { Slow: 40, Normal: 14, Instant: 0 };

export function textDelay(speed: TextSpeed) {
  return TEXT_DELAY[speed] ?? TEXT_DELAY.Normal;
}

export function applyBrightness(value: number) {
  document.documentElement.style.setProperty("--brightness", String(0.5 + value / 110));
}

// Puts every setting that changes the page right now (brightness, text size, music volume) into effect
export function applySettings(settings: Settings) {
  applyBrightness(settings.brightness);
  applyTextSize(settings.textSize);
  applyMusicVolume(settings);
}
