"use client";

import { useEffect, useRef, useState } from "react";
import Button from "../../components/Button";
import TypedText from "../../components/TypedText";
import type { ColorStatus } from "../../game/colors";
import { padDay } from "../../game/rules";
import {
  OUTCOME_KIND,
  isAvailable,
  oddsFor,
  totalEffects,
  type Choice,
  type DayEvent,
  type Effects,
  type Outcome,
} from "../../game/events";
import { loadSettings } from "../../game/settings";
import { SUPPLY_IDS, formatAmount } from "../../game/supplies";
import { EVERYONE, STATUS_COLOR, firstNameByRole, type Survivor } from "../../game/survivors";
import Modal, { BODY, BUTTON, NOTE_TEXT } from "./Modal";
import { CHIP_TONE, FILL_TONE, TEXT_TONE } from "./tones";
import { useShortcuts } from "./useShortcuts";

const LETTERS = ["A", "B", "C", "D"];
const SMALL_LABEL = "font-label text-[length:calc(11*var(--t))] tracking-[0.1em] text-muted";
const KBD = "rounded-[3px] border border-line px-5 py-1 font-label text-[length:calc(11*var(--t))]";

type Effect = { tone: ColorStatus; text: string };

// Spells out everything a set of effects changes, so costs and rewards are visible before committing
function describeEffects(effects: Effects, survivors: Survivor[]): Effect[] {
  const list: Effect[] = [];

  for (const id of SUPPLY_IDS) {
    const change = effects.supplies?.[id];
    if (!change) continue;
    list.push({
      tone: change > 0 ? "green" : "red",
      text: `${change > 0 ? "+" : "−"}${formatAmount(id, Math.abs(change))}`,
    });
  }

  for (const effect of effects.survivors ?? []) {
    const parts: string[] = [];
    if (effect.health) parts.push(`${effect.health > 0 ? "+" : "−"}${Math.abs(effect.health)} health`);
    if (effect.status) parts.push(effect.status);
    const who = effect.role === EVERYONE ? "Everyone" : firstNameByRole(survivors, effect.role);
    const hurt = (effect.health ?? 0) < 0;
    list.push({
      tone: hurt ? "red" : effect.status ? STATUS_COLOR[effect.status] : "green",
      text: `${who} ${parts.join(" · ")}`,
    });
  }

  return list;
}

function Chips({ effects }: { effects: Effect[] }) {
  return (
    <div className="flex flex-wrap gap-6">
      {effects.map((effect) => (
        <span
          key={effect.text}
          className={`rounded-[3px] border px-[0.7em] py-[0.3em] font-label text-[length:calc(11.5*var(--t))] tracking-[0.04em] ${CHIP_TONE[effect.tone]}`}
        >
          {effect.text}
        </span>
      ))}
    </div>
  );
}

// A bar split into the chance of each outcome, with the percentages underneath
function Odds({ outcomes: all }: { outcomes: Outcome[] }) {
  // The lead's bonus can take an outcome's chance down to zero; leave those out
  const outcomes = all.filter((o) => o.chance > 0);
  if (outcomes.length === 1) {
    return <span className={`${NOTE_TEXT} text-[length:calc(12*var(--t))]`}>Certain outcome</span>;
  }
  return (
    <div className="flex flex-col gap-5">
      <div className="flex h-6 w-full gap-2 overflow-hidden rounded-full">
        {outcomes.map((o) => (
          <div key={o.kind} className={FILL_TONE[OUTCOME_KIND[o.kind].tone]} style={{ width: `${o.chance}%` }} />
        ))}
      </div>
      <div className="flex flex-wrap gap-x-10 font-label text-[length:calc(11.5*var(--t))]">
        {outcomes.map((o) => (
          <span key={o.kind} className={TEXT_TONE[OUTCOME_KIND[o.kind].tone]}>
            {o.chance}% {OUTCOME_KIND[o.kind].label.toLowerCase()}
          </span>
        ))}
      </div>
    </div>
  );
}

export type EventResult = { choice: Choice; outcome: Outcome };

type EventModalProps = {
  day: number;
  event: DayEvent;
  survivors: Survivor[];
  result: EventResult | null;
  continueLabel: string;
  onChoose: (choice: Choice) => void;
  onContinue: () => void;
  onClose: () => void;
  hidden: boolean;
};

export default function EventModal({
  day,
  event,
  survivors,
  result,
  continueLabel,
  onChoose,
  onContinue,
  onClose,
  hidden,
}: EventModalProps) {
  const [confirmFirst] = useState(() => loadSettings().confirmDecisions === "On");
  const [selected, setSelected] = useState<number | null>(null);
  const confirmRef = useRef<HTMLButtonElement>(null);
  const dayLabel = `DAY ${padDay(day)}`;

  function pick(i: number) {
    if (!isAvailable(event.choices[i], survivors)) return;
    if (!confirmFirst) return onChoose(event.choices[i]);
    setSelected(i);
  }

  // Picking a choice moves focus to Confirm (once it's enabled), so Enter or Space commits to it
  useEffect(() => {
    if (selected !== null) confirmRef.current?.focus();
  }, [selected]);

  // 1–4 or A–D pick a choice, matching the letters on the cards
  const keys: Record<string, () => void> = {};
  event.choices.forEach((_, i) => {
    keys[String(i + 1)] = () => pick(i);
    keys[LETTERS[i].toLowerCase()] = () => pick(i);
  });
  useShortcuts(keys, !result && !hidden);

  if (result) {
    const kind = OUTCOME_KIND[result.outcome.kind];
    return (
      <Modal onClose={onClose} hidden={hidden} width={640} label={`${dayLabel} · OUTCOME`} title={result.choice.title}>
        <span
          className={`self-start rounded-[3px] border px-[0.8em] py-[0.3em] font-label text-[length:calc(13*var(--t))] tracking-[0.14em] ${CHIP_TONE[kind.tone]}`}
        >
          {kind.label.toUpperCase()}
        </span>
        <TypedText className={BODY} text={result.outcome.text} />
        <Chips effects={describeEffects(totalEffects(result.choice, result.outcome), survivors)} />
        <div className="flex justify-end border-t border-line pt-18">
          <Button variant="primary" className={BUTTON} autoFocus onClick={onContinue}>
            {continueLabel}&nbsp;&nbsp;→
          </Button>
        </div>
      </Modal>
    );
  }

  return (
    <Modal onClose={onClose} hidden={hidden} width={1000} label={`${dayLabel} · EVENT`} title={event.title}>
      <TypedText className={`${BODY} max-w-[60em]`} text={event.story} />

      <div className="grid auto-cols-fr grid-flow-col gap-12 narrow:grid-flow-row">
        {event.choices.map((choice, i) => {
          const available = isAvailable(choice, survivors);
          const { outcomes, note } = oddsFor(choice, survivors);
          const best = outcomes.find((o) => o.kind === "success") ?? outcomes[0];
          // A choice with one outcome always ends the same way, whatever that outcome is called
          const certainEffects = outcomes.length === 1 ? describeEffects(outcomes[0], survivors) : [];
          // The worst way it can go, so the risk is as visible as the reward
          const worst = outcomes.find((o) => o.kind === "failure") ?? outcomes.find((o) => o.kind === "mixed");
          const worstEffects = worst && worst !== best ? describeEffects(worst, survivors) : [];
          const cost = describeEffects({ supplies: choice.cost }, survivors);
          const changesNothing =
            cost.length === 0 && outcomes.every((o) => describeEffects(o, survivors).length === 0);
          return (
            <button
              key={choice.title}
              aria-pressed={selected === i}
              disabled={!available}
              className={`flex flex-col gap-10 rounded border bg-panel-2 p-16 text-left transition-colors ${
                !available
                  ? "cursor-not-allowed border-line opacity-45 grayscale"
                  : selected === i
                    ? "cursor-pointer border-blood bg-blood/10"
                    : "cursor-pointer border-line hover:border-muted"
              }`}
              aria-keyshortcuts={`${i + 1} ${LETTERS[i]}`}
              onClick={() => pick(i)}
            >
              <div className="flex items-center gap-10">
                <span
                  className={`flex size-26 shrink-0 items-center justify-center rounded-full border font-label text-[length:calc(13*var(--t))] ${
                    selected === i ? "border-blood bg-blood" : "border-muted text-muted"
                  }`}
                >
                  {LETTERS[i]}
                </span>
                <span className="text-[length:calc(19*var(--t))]">{choice.title}</span>
              </div>
              <p className={NOTE_TEXT}>{choice.description}</p>

              {available ? (
                <div className="mt-auto flex flex-col gap-10 pt-4">
                  {cost.length > 0 && (
                    <div className="flex flex-col gap-4">
                      <span className={SMALL_LABEL}>COSTS</span>
                      <Chips effects={cost} />
                    </div>
                  )}
                  {certainEffects.length > 0 ? (
                    <div className="flex flex-col gap-4">
                      <span className={SMALL_LABEL}>RESULT</span>
                      <Chips effects={certainEffects} />
                    </div>
                  ) : (
                    outcomes.length > 1 &&
                    best.kind === "success" && (
                      <div className="flex flex-col gap-4">
                        <span className={SMALL_LABEL}>IF IT GOES WELL</span>
                        <Chips effects={describeEffects(best, survivors)} />
                      </div>
                    )
                  )}
                  {worstEffects.length > 0 && (
                    <div className="flex flex-col gap-4">
                      <span className={SMALL_LABEL}>IF IT GOES BADLY</span>
                      <Chips effects={worstEffects} />
                    </div>
                  )}
                  {changesNothing && <span className={NOTE_TEXT}>Nothing gained, nothing lost.</span>}
                  <Odds outcomes={outcomes} />
                  {note && <span className={`${NOTE_TEXT} text-[length:calc(12*var(--t))]`}>{note}</span>}
                </div>
              ) : (
                <span className="mt-auto pt-4 text-[length:calc(13*var(--t))] text-blood">
                  {firstNameByRole(survivors, choice.lead ?? "")} is dead.
                </span>
              )}
            </button>
          );
        })}
      </div>

      <div className="flex items-center justify-between gap-16 border-t border-line pt-18">
        <div className="flex flex-col gap-4">
          <span className="text-[length:calc(14*var(--t))] text-amber">Choices can’t be undone. Luck decides the rest.</span>
          {/* Touch screens have no keyboard, so the hint only shows with a mouse */}
          <span className="flex items-center gap-6 text-[length:calc(13*var(--t))] text-muted pointer-coarse:hidden">
            Press <kbd className={KBD}>1</kbd>–<kbd className={KBD}>{event.choices.length}</kbd> to pick
            {confirmFirst && (
              <>
                , <kbd className={KBD}>Enter</kbd> to confirm
              </>
            )}
          </span>
        </div>
        {confirmFirst && (
          <Button
            ref={confirmRef}
            variant="primary"
            className={`${BUTTON} disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:brightness-100`}
            disabled={selected === null}
            onClick={() => selected !== null && onChoose(event.choices[selected])}
          >
            Confirm choice&nbsp;&nbsp;→
          </Button>
        )}
      </div>
    </Modal>
  );
}
