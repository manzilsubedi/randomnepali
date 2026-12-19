// Himalayan skyline drawn as a simple SVG: two mountain layers with snow caps.
// Colours come from CSS variables, so it adapts to light and dark mode.
// Decorative only, so it's hidden from screen readers.

export default function Mountains() {
  return (
    <svg
      className="mountains"
      viewBox="0 0 800 200"
      preserveAspectRatio="xMidYMax slice"
      aria-hidden="true"
    >
      {/* far range */}
      <path
        d="M0 200 L0 130 L70 95 L130 120 L210 55 L290 115 L360 80 L430 120 L520 40 L600 105 L680 75 L740 110 L800 90 L800 200 Z"
        fill="var(--mountain-far)"
      />
      {/* snow on the far peaks */}
      <path d="M210 55 L232 72 L220 70 L204 78 L192 68 Z" fill="var(--snow)" opacity="0.9" />
      <path d="M520 40 L548 62 L532 60 L516 70 L500 58 Z" fill="var(--snow)" opacity="0.9" />

      {/* near range */}
      <path
        d="M0 200 L0 165 L90 125 L160 150 L250 100 L330 150 L420 115 L500 155 L590 95 L680 145 L760 120 L800 135 L800 200 Z"
        fill="var(--mountain-near)"
      />
      <path d="M250 100 L270 114 L258 113 L246 120 L234 112 Z" fill="var(--snow)" />
      <path d="M590 95 L612 111 L598 110 L586 118 L572 109 Z" fill="var(--snow)" />
    </svg>
  )
}
