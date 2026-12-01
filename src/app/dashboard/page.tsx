"use client";

import { useState } from "react";
import {
  applyEffects,
  eventForDay,
  oddsFor,
  rollOutcome,
  totalEffects,
  type Choice,
  type DayEvent,
  type OutcomeKind,
} from "../../game/events";
import { needsRationing, resolveNight, type RationPlan, type ReportLine } from "../../game/night";
import { recordRun, type RunRecord } from "../../game/records";
import { TOTAL_DAYS, padDay } from "../../game/rules";
import { STARTING_SUPPLIES, type Supplies } from "../../game/supplies";
import { STARTING_SURVIVORS, isAlive, type Survivor } from "../../game/survivors";
import DashboardPage from "./DashboardPage";
import EndScreen from "./EndScreen";
import EventModal, { type EventResult } from "./EventModal";
import NightModal from "./NightModal";
import RationModal from "./RationModal";
import { useShortcuts } from "./useShortcuts";

// Each day goes dashboard → event (pick a choice, luck decides how it goes) → rations if stores run short
// → night report → the next day, until everyone is dead or the last night is over
type Phase =
  | { kind: "dashboard" }
  | { kind: "event"; event: DayEvent; result: EventResult | null }
  | { kind: "ration" }
  | { kind: "night"; before: Supplies; report: ReportLine[] }
  | { kind: "end"; won: boolean; best: RunRecord; isNewBest: boolean };

const anyoneAlive = (survivors: Survivor[]) => survivors.some(isAlive);

export default function Dashboard() {
  const [day, setDay] = useState(1);
  const [supplies, setSupplies] = useState(STARTING_SUPPLIES);
  const [survivors, setSurvivors] = useState(STARTING_SURVIVORS);
  const [phase, setPhase] = useState<Phase>({ kind: "dashboard" });
  const [seenEvents, setSeenEvents] = useState<string[]>([]);
  const [results, setResults] = useState<OutcomeKind[]>([]);
  // The event and ration cards can be closed to check the dashboard; its main button reopens them
  const [cardClosed, setCardClosed] = useState(false);

  function beginDay() {
    if (cardClosed) return setCardClosed(false);
    if (phase.kind !== "dashboard") return;
    const event = eventForDay(day, survivors, seenEvents);
    // Days without an event go straight to the night
    if (!event) return nightFalls();
    setSeenEvents([...seenEvents, event.title]);
    setPhase({ kind: "event", event, result: null });
  }

  function choose(event: DayEvent, choice: Choice) {
    const outcome = rollOutcome(oddsFor(choice, survivors).outcomes);
    const next = applyEffects(totalEffects(choice, outcome), supplies, survivors);
    setSupplies(next.supplies);
    setSurvivors(next.survivors);
    setResults([...results, outcome.kind]);
    setPhase({ kind: "event", event, result: { choice, outcome } });
  }

  // Records the run here, once, rather than in the end screen, which can render more than once
  function endGame(won: boolean) {
    const { best, isNewBest } = recordRun({
      saved: survivors.filter(isAlive).length,
      total: survivors.length,
      daysSurvived: won ? TOTAL_DAYS : day - 1,
      won,
    });
    setPhase({ kind: "end", won, best, isNewBest });
  }

  function nightFalls() {
    if (!anyoneAlive(survivors)) return endGame(false);
    if (needsRationing(supplies, survivors)) return setPhase({ kind: "ration" });
    resolve();
  }

  function resolve(plan?: RationPlan) {
    const night = resolveNight(day, supplies, survivors, plan);
    setPhase({ kind: "night", before: supplies, report: night.report });
    setSupplies(night.supplies);
    setSurvivors(night.survivors);
  }

  // The game stops after the last night: either everyone is gone or the shelter made it
  function afterNight() {
    if (!anyoneAlive(survivors)) return endGame(false);
    if (day >= TOTAL_DAYS) return endGame(true);
    setDay(day + 1);
    setPhase({ kind: "dashboard" });
  }

  function playAgain() {
    setDay(1);
    setSupplies(STARTING_SUPPLIES);
    setSurvivors(STARTING_SURVIVORS);
    setSeenEvents([]);
    setResults([]);
    setPhase({ kind: "dashboard" });
  }

  // Enter begins the day (or reopens a closed card) from the dashboard; each overlay handles its own keys
  useShortcuts({ enter: beginDay }, phase.kind === "dashboard" || cardClosed);

  const gameOver = !anyoneAlive(survivors) || day >= TOTAL_DAYS;
  const closeCard = () => setCardClosed(true);

  return (
    <DashboardPage
      day={day}
      supplies={supplies}
      survivors={survivors}
      onBeginDay={beginDay}
      beginLabel={cardClosed ? "Continue Day" : "Begin Day"}
      scares={phase.kind === "event" && !phase.result && !cardClosed}
    >
      {phase.kind === "event" && (
        <EventModal
          hidden={cardClosed}
          onClose={closeCard}
          day={day}
          event={phase.event}
          survivors={survivors}
          result={phase.result}
          continueLabel={anyoneAlive(survivors) ? "Night falls" : "See how it ended"}
          onChoose={(choice) => choose(phase.event, choice)}
          onContinue={nightFalls}
        />
      )}
      {phase.kind === "ration" && (
        <RationModal
          day={day}
          supplies={supplies}
          survivors={survivors}
          onConfirm={resolve}
          onClose={closeCard}
          hidden={cardClosed}
        />
      )}
      {phase.kind === "night" && (
        <NightModal
          day={day}
          before={phase.before}
          after={supplies}
          report={phase.report}
          continueLabel={
            !anyoneAlive(survivors)
              ? "See how it ended"
              : gameOver
                ? "Dawn breaks"
                : `On to Day ${padDay(day + 1)}`
          }
          onContinue={afterNight}
        />
      )}
      {phase.kind === "end" && (
        <EndScreen
          won={phase.won}
          day={day}
          survivors={survivors}
          results={results}
          best={phase.best}
          isNewBest={phase.isNewBest}
          onPlayAgain={playAgain}
        />
      )}
    </DashboardPage>
  );
}
