import BestRun from "../components/BestRun";
import Button from "../components/Button";
import FullscreenButton from "../components/FullscreenButton";

const CREDITS = ["Soliday Ek", "Victoria Lee", "Andrei Piliguzov", "Ethan Chao"];

export default function LandingPage() {
  return (
    <main className="relative flex min-h-dvh flex-col items-center justify-center bg-vignette px-6 py-12 [@media(max-height:500px)]:py-4">
      {/* p-2.5 pads the 24px icon out to a 44px tap target */}
      <FullscreenButton className="absolute top-4 right-4 size-11 p-2.5" />
      {/* Shrinks with the window's width or height, so the buttons stay on screen when a phone is sideways */}
      <h1 className="mb-[22px] text-center font-display text-[length:min(172px,17vw,17dvh)] leading-[0.88] uppercase">
        <span className="block">Station 4</span>
      </h1>

      {/* How to Play replays the dashboard tutorial. Continue opens the dashboard until saving exists */}
      <nav className="grid w-[340px] max-w-full grid-cols-2 gap-x-3 gap-y-[13px]">
        <Button href="/dashboard" variant="primary" className="col-span-2">
          Start
        </Button>
        <Button href="/dashboard" className="col-span-2">
          Continue
        </Button>
        <Button href="/dashboard?tutorial" className="px-0">
          How to Play
        </Button>
        <Button href="/settings" className="px-0">
          Settings
        </Button>
      </nav>
      <BestRun />

      <div className="mt-[29px] flex h-[38px] w-[490px] max-w-full items-center gap-2.5 overflow-hidden rounded border border-blood/50 bg-black/45 px-4 text-[13px] whitespace-nowrap text-muted">
        <span className="size-[9px] shrink-0 animate-live-pulse rounded-full bg-blood" />
        <span className="font-mono text-xs tracking-[0.18em] text-blood">LIVE</span>
        <span className="truncate">
          “…if anyone hears this, please come help me. I’m located under Station 4…”
        </span>
      </div>

      <p className="mt-7 text-center font-display text-[15px] tracking-[0.2em] text-muted [font-variant-caps:small-caps]">
        {CREDITS.join(" - ")}
      </p>
    </main>
  );
}
