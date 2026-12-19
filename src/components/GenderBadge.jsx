// Small coloured label showing someone's gender. Shows nothing for "prefer not to say".

const LABELS = {
  male: '♂ Male',
  female: '♀ Female',
  other: '⚧ Other',
}

export default function GenderBadge({ gender }) {
  if (!LABELS[gender]) return null
  return <span className={`gender-badge gender-${gender}`}>{LABELS[gender]}</span>
}
