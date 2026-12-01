import { describe, expect, it } from "vitest";
import { describeRun, loadBestRun, recordRun, type RunRecord } from "./records";

// An in-memory stand-in for localStorage, so each test starts from a clean slate
function fakeStorage(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial));
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
  };
}

const run = (overrides: Partial<RunRecord> = {}): RunRecord => ({
  saved: 5,
  total: 10,
  daysSurvived: 7,
  won: true,
  ...overrides,
});

describe("loadBestRun", () => {
  it("has no best run before any game has been finished", () => {
    expect(loadBestRun(fakeStorage())).toBeNull();
  });

  it("ignores saved data it can't read instead of crashing", () => {
    expect(loadBestRun(fakeStorage({ "zombie-best-run": "{not json" }))).toBeNull();
  });
});

describe("recordRun", () => {
  it("makes the first finished run the best one", () => {
    const storage = fakeStorage();

    const result = recordRun(run({ saved: 3 }), storage);

    expect(result).toEqual({ best: run({ saved: 3 }), isNewBest: true });
    expect(loadBestRun(storage)).toEqual(run({ saved: 3 }));
  });

  it("replaces the best run when more survivors were saved", () => {
    const storage = fakeStorage();
    recordRun(run({ saved: 3 }), storage);

    const result = recordRun(run({ saved: 6 }), storage);

    expect(result.isNewBest).toBe(true);
    expect(loadBestRun(storage)?.saved).toBe(6);
  });

  it("keeps the best run when fewer survivors were saved", () => {
    const storage = fakeStorage();
    recordRun(run({ saved: 6 }), storage);

    const result = recordRun(run({ saved: 2 }), storage);

    expect(result).toEqual({ best: run({ saved: 6 }), isNewBest: false });
    expect(loadBestRun(storage)?.saved).toBe(6);
  });

  it("breaks a tie on survivors saved by who lasted more days", () => {
    const storage = fakeStorage();
    recordRun(run({ saved: 0, daysSurvived: 4, won: false }), storage);

    const result = recordRun(run({ saved: 0, daysSurvived: 5, won: false }), storage);

    expect(result.isNewBest).toBe(true);
    expect(loadBestRun(storage)?.daysSurvived).toBe(5);
  });

  it("doesn't call an exact repeat of the best run a new best", () => {
    const storage = fakeStorage();
    recordRun(run(), storage);

    expect(recordRun(run(), storage).isNewBest).toBe(false);
  });

  it("still reports the run when storage is blocked, like in a private window", () => {
    const blocked = {
      getItem: () => {
        throw new Error("blocked");
      },
      setItem: () => {
        throw new Error("blocked");
      },
    };

    expect(recordRun(run({ saved: 4 }), blocked)).toEqual({ best: run({ saved: 4 }), isNewBest: true });
  });
});

describe("describeRun", () => {
  it("says how many were saved when the shelter made it through", () => {
    expect(describeRun(run({ saved: 6, total: 10, won: true }))).toBe("6 / 10 saved");
  });

  it("says how long the shelter lasted when everyone was lost", () => {
    expect(describeRun(run({ saved: 0, daysSurvived: 4, won: false }))).toBe("Lasted 4 / 7 days");
  });
});
