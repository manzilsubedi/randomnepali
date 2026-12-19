// A string of Tibetan-style prayer flags (lungta) under the header.
// The five colours always come in this order: blue, white, red, green, yellow.
// Purely decorative, so it's hidden from screen readers.

const FLAG_COUNT = 48

export default function PrayerFlags() {
  return (
    <div className="prayer-flags" aria-hidden="true">
      {Array.from({ length: FLAG_COUNT }, (_, i) => (
        <span key={i} style={{ animationDelay: `${(i % 7) * -0.35}s` }} />
      ))}
    </div>
  )
}
