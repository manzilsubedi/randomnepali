import { useEffect, useState } from 'react'
import { useChat } from './hooks/useChat'
import Header from './components/Header'
import MessageList from './components/MessageList'
import ChatBox from './components/ChatBox'
import EscapeDialog from './components/EscapeDialog'
import './App.css'

// App wires the pieces together. Connection logic lives in useChat,
// and each component just displays state and calls the functions it's given.
export default function App() {
  const chat = useChat()
  const [confirmEscape, setConfirmEscape] = useState(false)

  const chatting = chat.status === 'chatting'

  // The popup only makes sense during a chat. If the stranger leaves while it's open,
  // `showDialog` turns false and the popup closes by itself.
  const showDialog = confirmEscape && chatting

  const { status, leave } = chat

  // Keyboard shortcut: pressing Esc during a chat opens the "are you sure?" popup,
  // and while searching it cancels the search straight away.
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key !== 'Escape') return

      // Popup already open: let the <dialog> handle Esc (it closes = "No, stay").
      if (showDialog) return

      if (status === 'chatting') {
        // preventDefault stops this same keypress from instantly closing the popup we just opened.
        e.preventDefault()
        setConfirmEscape(true)
      } else if (status === 'waiting') {
        leave()
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown) // clean up on change/unmount
  }, [status, leave, showDialog])

  const handleConfirmEscape = () => {
    setConfirmEscape(false)
    leave()
  }

  return (
    <div className="app">
      <Header
        onlineCount={chat.onlineCount}
        status={chat.status}
        partner={chat.partner}
        onEscape={() => setConfirmEscape(true)}
      />

      <MessageList
        status={chat.status}
        messages={chat.messages}
        strangerTyping={chat.strangerTyping}
        profile={chat.profile}
        savedProfile={chat.savedProfile}
        onStart={chat.start}
        onNewStranger={chat.findStranger}
        onCancel={chat.leave}
      />

      <ChatBox status={chat.status} onSend={chat.sendMessage} onTyping={chat.notifyTyping} />

      <EscapeDialog
        open={showDialog}
        onConfirm={handleConfirmEscape}
        onCancel={() => setConfirmEscape(false)}
      />
    </div>
  )
}
