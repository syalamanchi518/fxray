import type { PausedView } from "@/lib/resultsView";
import { Icon } from "@/components/Icons";

/** Takes the place of the top picks when the prices are too old to name a best provider today. */
export function PausedPicks({ paused }: { paused: PausedView }) {
  return (
    <section aria-labelledby="paused-heading" className="card mb-5 p-5 sm:p-7">
      <h3 id="paused-heading" className="flex items-center gap-2.5 text-lg font-bold text-ink-950 sm:text-xl">
        <Icon name="clock" className="h-5 w-5 shrink-0 text-accent" />
        {paused.title}
      </h3>
      <p className="mt-2 max-w-3xl text-sm text-ink-700 sm:text-base">{paused.body}</p>
    </section>
  );
}
