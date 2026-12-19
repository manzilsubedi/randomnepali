import { useEffect, useRef } from 'react'
import Mountains from './Mountains'
import StartForm from './StartForm'
import GenderBadge from './GenderBadge'

// The middle of the screen:
// - before a chat: welcome text with the username / gender form and the Start button
// - while searching: spinner with a Cancel button
// - during a chat: the conversation, starting with who you're talking to
// - after a chat: the conversation plus a "New stranger" button at the end

export default function MessageList({
  status,
  messages,
  strangerTyping,
  profile,
  savedProfile,
  onStart,
  onNewStranger,
  onCancel,
}) {
  const bottomRef = useRef(null)

  // Keep the newest message (or the "New stranger" button) in view.
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [messages, strangerTyping, status])

  const connected = !['connecting', 'reconnecting', 'error'].includes(status)

  if (status === 'error') {
    return (
      <main className="messages messages-center">
        <div className="notice">
          <h2>Can't reach the server</h2>
          <p>Check your internet connection, then refresh the page to try again.</p>
        </div>
        <Mountains />
      </main>
    )
  }

  if (status === 'waiting') {
    return (
      <main className="messages messages-center">
        <div className="notice">
          <div className="spinner" aria-hidden="true" />
          <h2>Looking for a stranger…</h2>
          {profile && (
            <p>
              Searching as <b className="handle">{profile.handle}</b>
            </p>
          )}
          <p className="small">We'll skip people you've already chatted with when someone new is around.</p>
          <button type="button" className="btn-cancel" onClick={onCancel}>
            Cancel
          </button>
        </div>
        <Mountains />
      </main>
    )
  }

  if (messages.length === 0) {
    return (
      <main className="messages messages-center">
        <div className="notice">
          <p className="namaste" lang="ne">नमस्ते 🙏</p>
          <h2>Talk to a random stranger</h2>
          <p>You'll be paired one-to-one with someone online.</p>

          <StartForm savedProfile={savedProfile} disabled={!connected} onStart={onStart} />

          <ul className="rules">
            <li>You must be 18 or older to use this site.</li>
            <li>Be respectful. Don't share personal details like your address or phone number.</li>
            <li>Chats aren't saved: when it ends, it's gone.</li>
          </ul>
        </div>
        <Mountains />
      </main>
    )
  }

  // A chat has ended (or the connection dropped): offer a new one below the old messages.
  const showNewChat = status === 'ended' || status === 'idle'

  return (
    <main className="messages" aria-live="polite">
      {messages.map((m) => {
        if (m.type === 'matched') {
          // First item of every chat: who you're talking to
          return (
            <div key={m.id} className="match-card">
              <p>You're now chatting with</p>
              <p className="match-name">
                <span className="handle">{m.partner.handle}</span>
                <GenderBadge gender={m.partner.gender} />
              </p>
              <p className="small">Say hi! 👋 Press Esc to leave.</p>
            </div>
          )
        }

        if (m.type === 'system') {
          return <p key={m.id} className="msg-system">{m.text}</p>
        }

        return (
          <div key={m.id} className={`msg msg-${m.type}`}>
            <span className="msg-author">{m.author}</span>
            {/* React escapes text automatically, so messages can't inject HTML. */}
            <p>{m.text}</p>
          </div>
        )
      })}

      {strangerTyping && (
        <div className="typing" aria-label="Stranger is typing">
          <span /><span /><span />
        </div>
      )}

      {showNewChat && (
        <div className="new-chat">
          <button type="button" className="btn-primary btn-start" onClick={onNewStranger} disabled={!connected}>
            New stranger
          </button>
        </div>
      )}

      <div ref={bottomRef} />
    </main>
  )
}
