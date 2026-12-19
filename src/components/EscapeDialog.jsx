import { useEffect, useRef } from 'react'

// "Are you sure you want to escape?" popup.
// Uses the browser's built-in <dialog> element, which gives us for free:
//   - a dimmed backdrop and focus kept inside the popup
//   - the Esc key closes it (counts as "No, stay")

export default function EscapeDialog({ open, onConfirm, onCancel }) {
  const dialogRef = useRef(null)
  const confirmRef = useRef(null)

  // Open/close the real <dialog> whenever the `open` prop changes.
  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    if (open && !dialog.open) {
      dialog.showModal()
      confirmRef.current?.focus() // so Enter confirms straight away
    } else if (!open && dialog.open) {
      dialog.close()
    }
  }, [open])

  // Clicking the dimmed area outside the box also cancels.
  const handleClick = (e) => {
    if (e.target === dialogRef.current) onCancel()
  }

  return (
    <dialog
      ref={dialogRef}
      className="escape-dialog"
      onClose={onCancel}   // fires on Esc and whenever the dialog closes
      onClick={handleClick}
      aria-labelledby="escape-title"
    >
      <div className="escape-box">
        <h2 id="escape-title">Are you sure you want to escape?</h2>
        <p>The chat will end and the stranger will be disconnected.</p>

        <div className="escape-actions">
          <button type="button" onClick={onCancel}>
            No, stay
          </button>
          <button type="button" ref={confirmRef} className="btn-primary" onClick={onConfirm}>
            Yes, escape
          </button>
        </div>

        <p className="escape-hint">
          <kbd>Enter</kbd> to escape · <kbd>Esc</kbd> to stay
        </p>
      </div>
    </dialog>
  )
}
