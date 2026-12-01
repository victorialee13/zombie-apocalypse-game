import { beforeAll, describe, expect, it, vi } from "vitest";
import { playRun, randomPolicy, strategicPolicy, type Policy } from "./simulate";

const RUNS = 2000;

// A small seeded generator, so every test run plays exactly the same games
function seeded(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function playMany(policy: Policy) {
  const spy = vi.spyOn(Math, "random").mockImplementation(seeded(151));
  let wins = 0;
  let alive = 0;
  for (let i = 0; i < RUNS; i++) {
    const result = playRun(policy);
    if (result.won) wins++;
    alive += result.alive;
  }
  spy.mockRestore();
  return { winRate: wins / RUNS, avgAlive: alive / RUNS };
}

describe("balance", () => {
  let random: ReturnType<typeof playMany>;
  let strategic: ReturnType<typeof playMany>;

  beforeAll(() => {
    random = playMany(randomPolicy);
    strategic = playMany(strategicPolicy);
  });

  it("rewards thinking: a thoughtful player wins far more often than random clicking", () => {
    expect(strategic.winRate - random.winRate).toBeGreaterThan(0.5);
  });

  it("lets a thoughtful player usually win", () => {
    expect(strategic.winRate).toBeGreaterThanOrEqual(0.7);
  });

  it("brings most of the shelter through when played well", () => {
    expect(strategic.avgAlive).toBeGreaterThanOrEqual(6);
  });

  it("rarely lets random clicking win", () => {
    expect(random.winRate).toBeLessThanOrEqual(0.22);
  });
});
