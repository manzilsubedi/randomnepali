// Top bar: app name, live online count, connection status and (while chatting) the Esc button.
// While chatting, the status pill shows who you're talking to instead of "Chatting".

const STATUS_LABELS = {
  connecting: 'Connecting…',
  idle: 'Ready',
  waiting: 'Searching…',
  chatting: 'Chatting',
  ended: 'Chat ended',
  reconnecting: 'Reconnecting…',
  error: 'Offline',
}

export default function Header({ onlineCount, status, partner, onEscape }) {
  const statusText = status === 'chatting' && partner ? partner.handle : STATUS_LABELS[status]

  return (
    <div className="header-wrap">
      <header className="header">
        <h1 className="logo">
          Random<span>Chat</span>
        </h1>

        <div className="header-right">
          <span className="online" title="People connected right now">
            <span className="online-dot" aria-hidden="true" />
            {onlineCount.toLocaleString()} online
          </span>
          <span className={`status status-${status}`}>{statusText}</span>

          {/* Only while chatting: leave the chat (asks for confirmation first) */}
          {status === 'chatting' && (
            <button type="button" className="btn-esc" onClick={onEscape} title="Leave this chat (Esc key)">
              Esc
            </button>
          )}
        </div>
      </header>
    </div>
  )
}
