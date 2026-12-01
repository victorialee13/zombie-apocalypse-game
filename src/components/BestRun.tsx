"use client";

import { useEffect, useState } from "react";
import { describeRun, loadBestRun, type RunRecord } from "../game/records";

// The player's best finished run, read after mount since the saved record only exists in the browser
export default function BestRun() {
  const [best, setBest] = useState<RunRecord | null>(null);

  useEffect(() => {
    setBest(loadBestRun());
  }, []);

  if (!best) return null;

  return (
    <p className="mt-4 font-mono text-xs tracking-[0.18em] text-muted">
      BEST RUN · <span className={best.won ? "text-green" : "text-blood"}>{describeRun(best).toUpperCase()}</span>
    </p>
  );
}
