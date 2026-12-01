import { TOTAL_DAYS } from "./rules";

// How a finished run went, kept so the best one can be shown on the title screen
export type RunRecord = {
  saved: number;
  total: number;
  daysSurvived: number;
  won: boolean;
};

type RecordStorage = Pick<Storage, "getItem" | "setItem">;

const STORAGE_KEY = "zombie-best-run";

// More survivors saved wins; a tie goes to whoever held out more days
function beats(run: RunRecord, best: RunRecord | null) {
  if (!best) return true;
  if (run.saved !== best.saved) return run.saved > best.saved;
  return run.daysSurvived > best.daysSurvived;
}

// Unreadable or blocked storage counts as no best run yet instead of crashing the page
export function loadBestRun(storage: RecordStorage = localStorage): RunRecord | null {
  try {
    const saved = storage.getItem(STORAGE_KEY);
    return saved ? JSON.parse(saved) : null;
  } catch {
    return null;
  }
}

// "6 / 10 saved" for a shelter that made it, "Lasted 4 / 7 days" for one that fell
export function describeRun(run: RunRecord) {
  return run.saved > 0 ? `${run.saved} / ${run.total} saved` : `Lasted ${run.daysSurvived} / ${TOTAL_DAYS} days`;
}

// Saves the run if it's the new best, and says which run is the best now
export function recordRun(run: RunRecord, storage: RecordStorage = localStorage) {
  const best = loadBestRun(storage);
  if (!beats(run, best)) return { best: best!, isNewBest: false };
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(run));
  } catch {}
  return { best: run, isNewBest: true };
}
