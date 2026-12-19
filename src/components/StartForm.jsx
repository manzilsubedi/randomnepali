import { useState } from 'react'

// Welcome-screen form: optional username + gender, then "Start chatting".
// The server adds "rc" and a random number, so "markie" becomes e.g. "rc10_markie".
// That way two people who both pick "markie" can still be told apart.

const MAX_NAME_LENGTH = 16 // keep in sync with UserDirectory.cs

const GENDERS = [
  { value: 'male', label: 'Male' },
  { value: 'female', label: 'Female' },
  { value: 'other', label: 'Other' },
  { value: 'unspecified', label: 'Prefer not to say' },
]

// Same rules as the server: lowercase letters, numbers and _ only.
// (The server checks again: never trust the browser.)
const cleanName = (value) =>
  value
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, '')
    .slice(0, MAX_NAME_LENGTH)

export default function StartForm({ savedProfile, disabled, onStart }) {
  // Pre-fill with what this tab used earlier (sessionStorage), if anything.
  const [name, setName] = useState(savedProfile?.name && savedProfile.name !== 'guest' ? savedProfile.name : '')
  const [gender, setGender] = useState(savedProfile?.gender ?? 'unspecified')

  // The number comes from the server. Until we have one, show ## as a placeholder.
  const preview = `rc${savedProfile?.number ?? '##'}_${name || 'guest'}`

  const handleSubmit = (e) => {
    e.preventDefault() // stop the browser from reloading the page
    onStart(name, gender)
  }

  return (
    <form className="start-form" onSubmit={handleSubmit}>
      <label className="field">
        <span className="field-label">
          Username <span className="optional">(optional)</span>
        </span>
        <input
          value={name}
          onChange={(e) => setName(cleanName(e.target.value))}
          placeholder="e.g. markie"
          maxLength={MAX_NAME_LENGTH}
          autoComplete="off"
          spellCheck={false}
        />
      </label>

      <p className="handle-preview">
        Strangers will see you as <b>{preview}</b>
      </p>

      <fieldset className="field gender-picker">
        <legend className="field-label">I am</legend>
        <div className="gender-options">
          {GENDERS.map((g) => (
            <label key={g.value} className={gender === g.value ? 'selected' : ''}>
              <input
                type="radio"
                name="gender"
                value={g.value}
                checked={gender === g.value}
                onChange={() => setGender(g.value)}
              />
              {g.label}
            </label>
          ))}
        </div>
      </fieldset>

      <button type="submit" className="btn-primary btn-start" disabled={disabled}>
        {disabled ? 'Connecting…' : 'Start chatting'}
      </button>
    </form>
  )
}
