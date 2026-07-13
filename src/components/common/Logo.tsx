interface LogoProps {
  readonly size?: number
}

/**
 * The Wayfare mark.
 *
 * Inlined as SVG rather than an <img> so it scales crisply and inherits no
 * network cost. It is the same artwork as public/favicon.svg — the tab icon and
 * the header therefore cannot drift apart.
 *
 * Marked aria-hidden because the brand name sits next to it as real text; a
 * screen reader announcing both would simply repeat itself.
 */
export const Logo = ({ size = 28 }: LogoProps) => (
  <svg
    className="logo"
    width={size}
    height={size}
    viewBox="0 0 64 64"
    role="presentation"
    aria-hidden="true"
    focusable="false"
  >
    <rect width="64" height="64" rx="14" fill="#0E1A14" />
    <path
      d="M14 40v-8l5-11a4 4 0 0 1 3.7-2.5h18.6A4 4 0 0 1 45 21l5 11v8a2 2 0 0 1-2 2h-3a2 2 0 0 1-2-2v-2H22v2a2 2 0 0 1-2 2h-3a2 2 0 0 1-2-2z"
      fill="#3ECF7A"
    />
    <path d="M21 30l3.5-7.5h15L43 30z" fill="#0E1A14" />
    <circle cx="22" cy="35" r="2.5" fill="#0E1A14" />
    <circle cx="42" cy="35" r="2.5" fill="#0E1A14" />
    <rect x="27" y="10" width="10" height="5" rx="1.5" fill="#3ECF7A" />
  </svg>
)
