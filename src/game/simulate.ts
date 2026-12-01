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
import { hordeFor, rationNeeds, resolveNight, rosterOrderPlan, type RationPlan } from "./night";
import { TOTAL_DAYS } from "./rules";
import { STARTING_SUPPLIES, type Supplies } from "./supplies";
import { STARTING_SURVIVORS, isAlive, type Survivor } from "./survivors";

/*
 * Plays whole runs with the same rules the dashboard uses, so balance can be measured instead of guessed.
 * A policy stands in for the player: it picks each day's choice and decides who gets rationed supplies.
 */
export type GameState = { day: number; supplies: Supplies; survivors: Survivor[] };

export type Policy = {
  choose: (event: DayEvent, state: GameState) => Choice;
  ration: (state: GameState) => RationPlan;
};

export type RunResult = { won: boolean; daysSurvived: number; alive: number };

export function playRun(policy: Policy): RunResult {
  let state: GameState = { day: 1, supplies: STARTING_SUPPLIES, survivors: STARTING_SURVIVORS };
  const seen: string[] = [];

  for (; state.day <= TOTAL_DAYS; state = { ...state, day: state.day + 1 }) {
    const event = eventForDay(state.day, state.survivors, seen);
    if (event) {
      seen.push(event.title);
      const choice = policy.choose(event, state);
      const outcome = rollOutcome(oddsFor(choice, state.survivors).outcomes);
      state = { ...state, ...applyEffects(totalEffects(choice, outcome), state.supplies, state.survivors) };
    }
    if (!state.survivors.some(isAlive)) return { won: false, daysSurvived: state.day - 1, alive: 0 };

    const night = resolveNight(state.day, state.supplies, state.survivors, policy.ration(state));
    state = { ...state, supplies: night.supplies, survivors: night.survivors };
    const alive = state.survivors.filter(isAlive).length;
    if (alive === 0) return { won: false, daysSurvived: state.day - 1, alive: 0 };
  }
  return { won: true, daysSurvived: TOTAL_DAYS, alive: state.survivors.filter(isAlive).length };
}

const available = (event: DayEvent, state: GameState) => event.choices.filter((c) => isAvailable(c, state.survivors));

// Clicks any choice and confirms the ration screen as it opens
export const randomPolicy: Policy = {
  choose: (event, state) => {
    const options = available(event, state);
    return options[Math.floor(Math.random() * options.length)];
  },
  ration: (state) => rosterOrderPlan(state.supplies, state.survivors),
};

/*
 * A thoughtful player: weighs each choice's odds against what the shelter will need for the rest of the run,
 * and hands out scarce supplies to whoever would otherwise be closest to dying.
 */
export const strategicPolicy: Policy = {
  choose: (event, state) => {
    let best: Choice | null = null;
    let bestValue = -Infinity;
    for (const choice of available(event, state)) {
      const value = oddsFor(choice, state.survivors).outcomes.reduce((sum, outcome) => {
        const next = applyEffects(totalEffects(choice, outcome), state.supplies, state.survivors);
        return sum + (outcome.chance / 100) * stateValue({ ...state, ...next });
      }, 0);
      if (value > bestValue) {
        bestValue = value;
        best = choice;
      }
    }
    return best!;
  },
  ration: (state) => {
    const needs = rationNeeds(state.supplies, state.survivors);
    const neediest = (list: Survivor[], slots: number) =>
      [...list].sort((a, b) => a.health - b.health).slice(0, slots).map((s) => s.id);
    return {
      food: neediest(needs.food.candidates, needs.food.slots),
      water: neediest(needs.water.candidates, needs.water.slots),
      medicine: neediest(needs.medicine.candidates, needs.medicine.slots),
    };
  },
};

// How good a position is: people alive and healthy, plus the supplies still needed for the nights ahead
function stateValue({ day, supplies, survivors }: GameState) {
  const alive = survivors.filter(isAlive);
  const nightsLeft = TOTAL_DAYS - day + 1;
  let ammoNeeded = 0;
  for (let night = day; night <= TOTAL_DAYS; night++) ammoNeeded += hordeFor(night).ammo;
  const patients = alive.filter((s) => s.status === "Sick" || s.status === "Injured").length;

  return (
    alive.length * 120 +
    alive.reduce((sum, s) => sum + s.health, 0) +
    Math.min(supplies.food, alive.length * nightsLeft) * 15 +
    Math.min(supplies.water, alive.length * nightsLeft) * 20 +
    Math.min(supplies.medicine, patients + 2) * 10 +
    (Math.min(supplies.ammo, ammoNeeded) / Math.max(1, ammoNeeded)) * alive.length * nightsLeft * 20
  );
}
