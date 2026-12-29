/**
 * The soft emerald, teal and blue light behind the top of a page.
 * Each shape is a plain gradient moved with `transform`, not a blur filter, so
 * phones can draw it cheaply. It holds still for people who ask for less motion.
 */
export function Backdrop({ className = "" }: { className?: string }) {
  return (
    <div aria-hidden="true" className={`backdrop ${className}`}>
      <span className="backdrop-shape backdrop-emerald" />
      <span className="backdrop-shape backdrop-blue" />
      <span className="backdrop-shape backdrop-teal" />
    </div>
  );
}
