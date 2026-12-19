import { useCallback, useEffect, useRef, useState } from 'react'
import * as signalR from '@microsoft/signalr'

// Where the SignalR hub lives.
// - Development: '/hubs/chat', which Vite proxies to the local .NET server (see vite.config.js).
// - Production (Netlify): set VITE_HUB_URL to your Oracle server, e.g.
//   https://chat-api.example.com/hubs/chat (see .env.example). Vite bakes it in at build time.
const HUB_URL = import.meta.env.VITE_HUB_URL || '/hubs/chat'

// After this long without a keystroke, tell the stranger we stopped typing.
const TYPING_IDLE_MS = 2000

// Your profile is remembered for this browser tab (sessionStorage), so a refresh keeps
// the same handle number, e.g. rc10_markie stays rc10_markie.
const PROFILE_KEY = 'randomchat.profile'

function loadSavedProfile() {
  try {
    return JSON.parse(sessionStorage.getItem(PROFILE_KEY))
  } catch {
    return null // storage blocked or empty: just start fresh
  }
}

function saveProfile(profile) {
  try {
    sessionStorage.setItem(PROFILE_KEY, JSON.stringify(profile))
  } catch {
    // storage blocked (e.g. strict privacy mode): the app still works, it just won't remember
  }
}

const systemMessage = (text) => ({ id: crypto.randomUUID(), type: 'system', text })

/**
 * All the SignalR logic for the chat lives here, so components only deal with state.
 *
 * status is one of:
 *   'connecting'   – first connection to the server
 *   'idle'         – connected, not chatting yet
 *   'waiting'      – in the queue, looking for a stranger
 *   'chatting'     – paired with a stranger
 *   'ended'        – the chat finished (either side left)
 *   'reconnecting' – connection dropped, SignalR is retrying
 *   'error'        – could not connect at all
 */
export function useChat() {
  const connectionRef = useRef(null)
  const typingTimerRef = useRef(null)
  const isTypingRef = useRef(false)

  // The SignalR handlers are created once, so they read the latest profile/partner from refs, not state.
  const profileRef = useRef(null)
  const partnerRef = useRef(null)

  // Saved profile from earlier in this tab session, used to pre-fill the start form.
  const [savedProfile] = useState(loadSavedProfile)
  const [profile, setProfile] = useState(null) // you, e.g. { handle: 'rc10_markie', gender: 'male', ... }
  const [partner, setPartner] = useState(null) // the stranger you're chatting with

  const [status, setStatus] = useState('connecting')
  const [onlineCount, setOnlineCount] = useState(0)
  const [messages, setMessages] = useState([])
  const [strangerTyping, setStrangerTyping] = useState(false)

  useEffect(() => {
    // In development React StrictMode runs effects twice (mount → unmount → mount).
    // `disposed` lets the first, cancelled connection ignore its own late events.
    let disposed = false

    const connection = new signalR.HubConnectionBuilder()
      .withUrl(HUB_URL)
      .withAutomaticReconnect() // retries after 0s, 2s, 10s and 30s by default
      .configureLogging(signalR.LogLevel.Warning)
      .build()

    // ---------- Events from the server (names must match SendAsync in ChatHub.cs) ----------

    connection.on('UserCount', (count) => setOnlineCount(count))

    connection.on('Waiting', () => {
      setStatus('waiting')
      setMessages([]) // clear the previous chat while we look for someone new
      setStrangerTyping(false)
    })

    // `stranger` is the other person's profile: { handle, name, number, gender }
    connection.on('Matched', (stranger) => {
      partnerRef.current = stranger
      setPartner(stranger)
      setStatus('chatting')
      setStrangerTyping(false)
      setMessages([{ id: crypto.randomUUID(), type: 'matched', partner: stranger }])
    })

    connection.on('ReceiveMessage', (senderId, text) => {
      // Read the id straight from the connection, not from state, so it's never stale.
      const type = senderId === connection.connectionId ? 'me' : 'stranger'
      if (type === 'stranger') setStrangerTyping(false)

      // Save the author's name with the message, so old messages keep it after the chat ends.
      const author = type === 'me' ? 'You' : (partnerRef.current?.handle ?? 'Stranger')

      // Updater form: this handler is created once, so `messages` here would be stale.
      setMessages((prev) => [...prev, { id: crypto.randomUUID(), type, author, text }])
    })

    connection.on('StrangerTyping', (isTyping) => setStrangerTyping(isTyping))

    connection.on('StrangerLeft', () => {
      const name = partnerRef.current?.handle ?? 'Stranger'
      setStatus('ended')
      setStrangerTyping(false)
      setMessages((prev) => [...prev, systemMessage(`${name} has left the chat.`)])
    })

    connection.on('RateLimited', () => {
      setMessages((prev) => [...prev, systemMessage("You're sending messages too fast. Slow down a little.")])
    })

    // ---------- Connection lifetime ----------

    connection.onreconnecting(() => {
      if (disposed) return
      setStatus('reconnecting')
      setStrangerTyping(false)
    })

    connection.onreconnected(() => {
      if (disposed) return

      // A reconnect gets a brand-new connection id, so the server has forgotten us:
      // send our profile again (asking for the same number) ...
      const p = profileRef.current
      if (p) {
        connection
          .invoke('SetProfile', p.name, p.gender, p.number)
          .then((updated) => {
            profileRef.current = updated
            setProfile(updated)
            saveProfile(updated)
          })
          .catch((err) => console.error('SetProfile failed:', err))
      }

      // ... and our chat has already ended.
      setStatus('idle')
      setMessages((prev) => [
        ...prev,
        systemMessage('Your connection dropped, so the chat ended. Press Start to meet someone new.'),
      ])
    })

    connection.onclose(() => {
      // Fires when all reconnect attempts failed (or when we stop it ourselves on unmount).
      if (!disposed) setStatus('error')
    })

    connection
      .start()
      .then(() => {
        if (!disposed) setStatus('idle')
      })
      .catch((err) => {
        if (disposed) return
        console.error('SignalR connection failed:', err)
        setStatus('error')
      })

    connectionRef.current = connection

    return () => {
      disposed = true
      clearTimeout(typingTimerRef.current)
      connection.stop()
    }
  }, [])

  // Call a hub method, but only when connected. Errors are logged instead of crashing the UI.
  const invoke = useCallback((method, ...args) => {
    const connection = connectionRef.current
    if (connection?.state !== signalR.HubConnectionState.Connected) return Promise.resolve()
    return connection.invoke(method, ...args).catch((err) => console.error(`${method} failed:`, err))
  }, [])

  // ---------- Typing indicator ----------

  const stopTyping = useCallback(() => {
    clearTimeout(typingTimerRef.current)
    if (isTypingRef.current) {
      isTypingRef.current = false
      invoke('Typing', false)
    }
  }, [invoke])

  /** Call on every keystroke. Sends "typing" once, then "stopped" after a pause. */
  const notifyTyping = useCallback(() => {
    if (!isTypingRef.current) {
      isTypingRef.current = true
      invoke('Typing', true)
    }
    clearTimeout(typingTimerRef.current)
    typingTimerRef.current = setTimeout(stopTyping, TYPING_IDLE_MS)
  }, [invoke, stopTyping])

  // ---------- Actions for the UI ----------

  /** "New stranger": search again with the same profile. */
  const findStranger = useCallback(() => {
    stopTyping()
    invoke('FindStranger')
  }, [invoke, stopTyping])

  /**
   * "Start chatting" on the welcome screen: save the username + gender, then search.
   * The server turns "markie" into a unique handle such as "rc10_markie".
   */
  const start = useCallback(
    async (name, gender) => {
      // Ask for the same number as before (if any), so the handle stays the same this session.
      const preferredNumber = profileRef.current?.number ?? savedProfile?.number ?? null
      const updated = await invoke('SetProfile', name, gender, preferredNumber)
      if (updated) {
        profileRef.current = updated
        setProfile(updated)
        saveProfile(updated)
      }
      findStranger()
    },
    [invoke, findStranger, savedProfile],
  )

  /** Stop chatting (or stop waiting) without looking for someone new. */
  const leave = useCallback(() => {
    stopTyping()
    invoke('Leave')
    setStrangerTyping(false)

    if (status === 'chatting') {
      setStatus('ended')
      setMessages((prev) => [...prev, systemMessage('You have disconnected.')])
    } else {
      setStatus('idle')
    }
  }, [invoke, status, stopTyping])

  const sendMessage = useCallback(
    (text) => {
      const trimmed = text.trim()
      if (!trimmed) return
      stopTyping()
      // No local "optimistic" add: the message appears when the server echoes it back,
      // so you only see messages the stranger actually received.
      invoke('SendMessage', trimmed)
    },
    [invoke, stopTyping],
  )

  return {
    status,
    onlineCount,
    messages,
    strangerTyping,
    profile,
    savedProfile,
    partner,
    start,
    findStranger,
    leave,
    sendMessage,
    notifyTyping,
  }
}
