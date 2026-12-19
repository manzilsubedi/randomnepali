import { useState } from 'react'

// Bottom bar: just the message input and Send button.
// Starting a chat happens in the middle of the screen, leaving via the Esc button in the header.

const MAX_LENGTH = 500 // keep in sync with MaxMessageLength in ChatHub.cs

export default function ChatBox({ status, onSend, onTyping }) {
  const [text, setText] = useState('')
  const chatting = status === 'chatting'

  const handleChange = (e) => {
    setText(e.target.value)
    if (chatting) onTyping()
  }

  const handleSubmit = (e) => {
    e.preventDefault() // stop the browser from reloading the page
    if (!chatting || !text.trim()) return
    onSend(text)
    setText('')
  }

  return (
    <form className="chatbox" onSubmit={handleSubmit}>
      <input
        value={text}
        onChange={handleChange}
        placeholder={chatting ? 'Type a message…' : 'Start a chat to send messages'}
        disabled={!chatting}
        maxLength={MAX_LENGTH}
        aria-label="Message"
        autoComplete="off"
      />

      <button type="submit" className="btn-primary" disabled={!chatting || !text.trim()}>
        Send
      </button>
    </form>
  )
}
