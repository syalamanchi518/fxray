/**
 * The FXray mark: an X with a bar of light through its middle. The bar is both
 * the scan line of an X-ray and the stroke that crosses $, ¥ and ₹.
 * The gap around the bar is cut out, so the beam looks like it splits the X.
 */
export function LogoMark({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 32 32" className={className}>
      <defs>
        <linearGradient id="logo-tile" x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="#a855f7" />
          <stop offset="0.55" stopColor="#6d28d9" />
          <stop offset="1" stopColor="#3730a3" />
        </linearGradient>
        <clipPath id="logo-gap">
          <path d="M0 0H32V12.700H0zM0 19.300H32V32H0z" />
        </clipPath>
      </defs>
      <rect width="32" height="32" rx="9" fill="url(#logo-tile)" />
      <path d="M9.500 7 22.500 25M22.500 7 9.500 25" clipPath="url(#logo-gap)" stroke="#fff" strokeWidth="4.200" strokeLinecap="round" />
      <path className="logo-beam" d="M5.500 16H26.500" stroke="#e9d5ff" strokeWidth="2.400" strokeLinecap="round" />
    </svg>
  );
}
