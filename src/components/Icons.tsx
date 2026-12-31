/**
 * Our own small line icons, drawn for this site. They are decoration only
 * (hidden from screen readers), because the text beside them says the same thing.
 */
const PATHS = {
  /** Rupees dropping into an account. */
  arrives: "M8 3h8M8 7h8M8 3c6 0 6 8 0 8l5 5M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2",
  /** A ranking: the bars of a podium. */
  ranking: "M4 21v-7h5v7M9 21V6h6v15M15 21V11h5v10M3 21h18",
  /** Independent: a shield with a check. */
  shield: "M12 3l7.5 3v5.5c0 4.6-3.1 8-7.5 9.5-4.4-1.5-7.5-4.9-7.5-9.5V6zM8.5 12l2.5 2.5 4.5-5",
  trophy: "M8 4h8v5a4 4 0 0 1-8 0zM8 5H4.5c0 3 1.2 5 3.8 5M16 5h3.5c0 3-1.2 5-3.8 5M12 13v4M8.5 20.5h7M10 17h4v3.5h-4z",
  gift: "M4 9.5h16v3.5H4zM5.5 13v7.5h13V13M12 9.5v11M12 9.5C9.5 9.5 7 8.5 7 6.3 7 4.8 8 4 9.2 4 11 4 12 6.5 12 9.500c0-3 1-5.5 2.8-5.500C16 4 17 4.8 17 6.300c0 2.2-2.5 3.2-5 3.200z",
  bolt: "M13 3L5 13.500h6L10 21l8.5-11H12.500z",
  clock: "M12 3.500a8.500 8.500 0 1 0 0 17a8.500 8.500 0 1 0 0-17M12 7.500V12l3 2",
  spread: "M4 18l5.5-6 4 3.500L20 8M15 7.500h5.500V13",
};

export function Icon({ name, className = "h-5 w-5" }: { name: keyof typeof PATHS; className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={PATHS[name]} />
    </svg>
  );
}
