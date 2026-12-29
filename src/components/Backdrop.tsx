/**
 * The slow violet light and thin measuring grid behind the top of a page.
 * Each light is a plain gradient moved with `transform`, not a blur filter, so
 * phones can draw it cheaply. It holds still for people who ask for less motion.
 */
export function Backdrop({ className = "" }: { className?: string }) {
  return (
    <div aria-hidden="true" className={`backdrop ${className}`}>
      <span className="backdrop-orb orb-violet" />
      <span className="backdrop-orb orb-indigo" />
      <span className="backdrop-orb orb-orchid" />
      <span className="grid-lines absolute inset-0" />
      <span className="grain absolute inset-0" />
    </div>
  );
}
