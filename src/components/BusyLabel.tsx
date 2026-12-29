/**
 * Button text that swaps while something is loading ("Compare" / "Comparing...").
 * Both labels share one grid cell, so the button is always as wide as the longer
 * one and nothing beside it moves when the text changes.
 */
export function BusyLabel({ busy, idleText, busyText }: { busy: boolean; idleText: string; busyText: string }) {
  return (
    <span className="grid justify-items-center">
      <span className={`col-start-1 row-start-1 ${busy ? "invisible" : ""}`}>{idleText}</span>
      <span className={`col-start-1 row-start-1 ${busy ? "" : "invisible"}`}>{busyText}</span>
    </span>
  );
}
