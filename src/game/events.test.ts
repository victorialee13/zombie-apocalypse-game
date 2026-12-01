import { afterEach, describe, expect, it, vi } from "vitest";
import { RANDOM_EVENTS } from "./eventPool";
import {
  applyEffects,
  eventForDay,
  isAvailable,
  oddsFor,
  rollOutcome,
  totalEffects,
  type Choice,
  type DayEvent,
} from "./events";
import { STARTING_SUPPLIES } from "./supplies";
import { EVERYONE, STARTING_SURVIVORS, type Survivor } from "./survivors";

const name = (role: string) => role;
const allEvents: DayEvent[] = [eventForDay(1, STARTING_SURVIVORS, [])!, ...RANDOM_EVENTS.map((build) => build(name))];
const allChoices = allEvents.flatMap((event) => event.choices.map((choice) => ({ event: event.title, choice })));
const roles = new Set([...STARTING_SURVIVORS.map((s) => s.role), EVERYONE]);

const withRole = (role: string, overrides: Partial<Survivor>) =>
  STARTING_SURVIVORS.map((s) => (s.role === role ? { ...s, ...overrides } : s));

afterEach(() => {
  vi.restoreAllMocks();
});

describe("event data", () => {
  it("gives every event a unique title, so the no-repeat rule works", () => {
    const titles = allEvents.map((event) => event.title);
    expect(new Set(titles).size).toBe(titles.length);
  });

  it.each(allChoices)("$event › $choice.title: outcome chances add up to 100", ({ choice }) => {
    expect(choice.outcomes.reduce((sum, o) => sum + o.chance, 0)).toBe(100);
  });

  it.each(allChoices)("$event › $choice.title: only names roles that are in the shelter", ({ choice }) => {
    const named = [choice.lead, ...choice.outcomes.flatMap((o) => o.survivors?.map((e) => e.role) ?? [])];
    for (const role of named) {
      if (role) expect(roles).toContain(role);
    }
  });

  it.each(allChoices)("$event › $choice.title: costs are never gains", ({ choice }) => {
    for (const amount of Object.values(choice.cost ?? {})) {
      expect(amount).toBeLessThan(0);
    }
  });
});

describe("eventForDay", () => {
  it("uses the written event on day 1", () => {
    expect(eventForDay(1, STARTING_SURVIVORS, [])?.title).toBe("The Voice Under Station 4");
  });

  it("never repeats an event the run has already seen", () => {
    const seen = RANDOM_EVENTS.slice(1).map((build) => build(name).title);

    expect(eventForDay(2, STARTING_SURVIVORS, seen)?.title).toBe(RANDOM_EVENTS[0](name).title);
  });

  it("returns no event once every event has been seen", () => {
    const seen = RANDOM_EVENTS.map((build) => build(name).title);

    expect(eventForDay(2, STARTING_SURVIVORS, seen)).toBeNull();
  });
});

describe("choices and leads", () => {
  const scouting: Choice = {
    title: "Scout",
    description: "",
    lead: "Scout",
    outcomes: [
      { kind: "success", chance: 40, text: "" },
      { kind: "mixed", chance: 40, text: "" },
      { kind: "failure", chance: 20, text: "" },
    ],
  };

  it("is unavailable once its lead is dead", () => {
    expect(isAvailable(scouting, withRole("Scout", { health: 0 }))).toBe(false);
  });

  it("moves 10% from disaster to success when the lead is healthy", () => {
    const { outcomes } = oddsFor(scouting, withRole("Scout", { health: 90, status: "Healthy" }));

    expect(outcomes.map((o) => o.chance)).toEqual([50, 40, 10]);
  });

  it("moves 10% from success to disaster when the lead is injured", () => {
    const { outcomes } = oddsFor(scouting, withRole("Scout", { health: 90, status: "Injured" }));

    expect(outcomes.map((o) => o.chance)).toEqual([30, 40, 30]);
  });

  it.each(allChoices)("$event › $choice.title: odds still add up to 100 with any lead", ({ choice }) => {
    for (const lead of [{ health: 90, status: "Healthy" as const }, { health: 10, status: "Injured" as const }]) {
      const survivors = choice.lead ? withRole(choice.lead, lead) : STARTING_SURVIVORS;
      const { outcomes } = oddsFor(choice, survivors);
      expect(outcomes.reduce((sum, o) => sum + o.chance, 0)).toBe(100);
      expect(outcomes.every((o) => o.chance >= 0)).toBe(true);
    }
  });

  it("picks outcomes in proportion to their chances", () => {
    vi.spyOn(Math, "random").mockReturnValue(0.39);
    expect(rollOutcome(scouting.outcomes).kind).toBe("success");

    vi.spyOn(Math, "random").mockReturnValue(0.41);
    expect(rollOutcome(scouting.outcomes).kind).toBe("mixed");

    vi.spyOn(Math, "random").mockReturnValue(0.99);
    expect(rollOutcome(scouting.outcomes).kind).toBe("failure");
  });
});

describe("applying a choice", () => {
  it("adds the upfront cost to what the outcome gives", () => {
    const choice: Choice = { title: "", description: "", cost: { ammo: -12 }, outcomes: [] };

    const effects = totalEffects(choice, { kind: "success", chance: 100, text: "", supplies: { ammo: 4, food: 9 } });

    expect(effects.supplies).toEqual({ ammo: -8, food: 9 });
  });

  it("never lets supplies drop below zero", () => {
    const { supplies } = applyEffects({ supplies: { ammo: -999 } }, STARTING_SUPPLIES, STARTING_SURVIVORS);

    expect(supplies.ammo).toBe(0);
  });

  it("leaves the dead alone, even for effects on everyone", () => {
    const survivors = withRole("Scout", { health: 0 });

    const next = applyEffects({ survivors: [{ role: EVERYONE, health: 20 }] }, STARTING_SUPPLIES, survivors);

    expect(next.survivors.find((s) => s.role === "Scout")?.health).toBe(0);
  });

  it("caps health at 100", () => {
    const next = applyEffects({ survivors: [{ role: "Guard", health: 50 }] }, STARTING_SUPPLIES, STARTING_SURVIVORS);

    expect(next.survivors.find((s) => s.role === "Guard")?.health).toBe(100);
  });
});
