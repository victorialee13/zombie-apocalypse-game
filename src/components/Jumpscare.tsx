"use client";

import { createElement, useCallback, useEffect, useId, useState, type ReactNode } from "react";
import { DURATION, PEEK_DURATION, SCARE_CHANCE, nextDelay, playScream } from "../game/jumpscare";
import { loadSettings, type Toggle } from "../game/settings";
import { buildFace, randomFace, type FacePart, type FaceSettings } from "../game/zombieFace";

// Draws one zombie from its settings; each scare picks a new random one
function ZombieFace({ face, className }: { face: FaceSettings; className: string }) {
  // Unique gradient ids, so two faces on screen never borrow each other's colors
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  const render = (part: FacePart, key: number): ReactNode =>
    createElement(part.tag, { key, ...part.attrs }, part.children.map(render));

  return (
    <svg viewBox="0 0 200 240" className={className} aria-hidden="true">
      {buildFace(face, { skin: `skin${id}`, eye: `eye${id}` }).map(render)}
    </svg>
  );
}

export type ScareMode = "full" | "corner";

export function scareMode(jumpscares: Toggle): ScareMode {
  return jumpscares === "On" ? "full" : "corner";
}

// One scare: a full-screen lunge with a scream, or (jumpscares off) a quiet peek from the bottom corner
export function ZombieScare({ mode, onDone }: { mode: ScareMode; onDone: () => void }) {
  const [face] = useState(() => randomFace());

  useEffect(() => {
    const timer = setTimeout(onDone, mode === "full" ? DURATION : PEEK_DURATION);
    return () => clearTimeout(timer);
  }, [mode, onDone]);

  if (mode === "corner") {
    // Doesn't block clicks, so it never interrupts a decision
    return (
      <div className="pointer-events-none fixed right-[2vw] bottom-0 z-100 animate-zombie-peek">
        <ZombieFace face={face} className="h-[22dvh] min-h-[110px]" />
      </div>
    );
  }

  return (
    <div
      className="fixed inset-0 z-100 flex cursor-pointer items-center justify-center bg-black/90"
      onClick={onDone}
    >
      <div className="animate-jumpscare">
        <ZombieFace face={face} className="h-[85dvh] max-w-[90vw]" />
      </div>
    </div>
  );
}

type JumpscareProps = {
  active: boolean; // true while the player is picking an option
};

// Each time it becomes active, maybe schedules one scare, in whichever form the settings ask for
export default function Jumpscare({ active }: JumpscareProps) {
  const [mode, setMode] = useState<ScareMode | null>(null);
  const done = useCallback(() => setMode(null), []);

  useEffect(() => {
    if (!active || Math.random() >= SCARE_CHANCE) return;
    const timer = setTimeout(() => {
      const settings = loadSettings();
      const next = scareMode(settings.jumpscares);
      if (next === "full") playScream(settings);
      setMode(next);
    }, nextDelay());
    return () => clearTimeout(timer);
  }, [active]);

  return mode ? <ZombieScare mode={mode} onDone={done} /> : null;
}
