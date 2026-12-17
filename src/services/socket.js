import { io } from 'socket.io-client'
import { getSocketIoOrigin } from '../lib/apiBase'
import { addNativeAppStateChangeListener } from '../lib/mobile-runtime'
import { getAccessToken, setAccessToken } from './session-store'
import { ensureIdpAccessToken } from './idp-auth'

/** Native app only: FCM covers notifications while the socket is paused. */
const BACKGROUND_PAUSE_GRACE_MS = 3000

let socket = null
let backgroundHolds = 0
let backgroundTimer = null
let pausedForBackground = false
let appStateListenerInstalled = false

function clearBackgroundTimer() {
  if (backgroundTimer != null) {
    clearTimeout(backgroundTimer)
    backgroundTimer = null
  }
}

function onNativeAppStateChange(isActive) {
  clearBackgroundTimer()
  if (isActive) {
    if (pausedForBackground && socket && !socket.connected) socket.connect()
    pausedForBackground = false
    return
  }
  backgroundTimer = setTimeout(() => {
    backgroundTimer = null
    if (!socket?.connected || backgroundHolds > 0) return
    pausedForBackground = true
    socket.disconnect()
  }, BACKGROUND_PAUSE_GRACE_MS)
}

function ensureAppStateListener() {
  if (appStateListenerInstalled) return
  appStateListenerInstalled = true
  void addNativeAppStateChangeListener(onNativeAppStateChange)
}

export function connectAkoeNet(token) {
  if (socket?.connected) {
    socket.disconnect()
  }
  if (typeof token === 'string' && token) {
    setAccessToken(token)
  }
  pausedForBackground = false
  socket = io(getSocketIoOrigin(), {
    path: '/socket.io/',
    auth: (cb) => {
      Promise.resolve()
        .then(() => ensureIdpAccessToken())
        .then((actor) => cb({ token: getAccessToken() || '', actor: actor || '' }))
        .catch(() => cb({ token: getAccessToken() || '' }))
    },
    autoConnect: true,
    transports: ['websocket', 'polling'],
    reconnection: true,
    reconnectionAttempts: Infinity,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 10_000,
  })
  socket.on('session:revoked', () => {
    pausedForBackground = false
    socket.io.reconnection(false)
    socket.disconnect()
    window.dispatchEvent(new CustomEvent('akoenet:session-revoked'))
  })
  ensureAppStateListener()
  return socket
}

export function getSocket() {
  return socket
}

/**
 * Keeps the socket connected while the native app is in background (e.g. during a voice call).
 * @returns {() => void} release
 */
export function holdSocketInBackground() {
  backgroundHolds += 1
  let released = false
  return () => {
    if (released) return
    released = true
    backgroundHolds = Math.max(0, backgroundHolds - 1)
  }
}

/**
 * Subscribes to every (re)connection after the current one: use it to rejoin rooms and refetch
 * state missed while disconnected. Socket.IO v4 emits `reconnect` only on the Manager, not here.
 * @returns {() => void} unsubscribe
 */
export function onSocketReconnected(s, handler) {
  if (!s) return () => {}
  let seenConnect = s.connected
  const onConnect = () => {
    if (!seenConnect) {
      seenConnect = true
      return
    }
    handler()
  }
  s.on('connect', onConnect)
  return () => s.off('connect', onConnect)
}

export function disconnectAkoeNet() {
  clearBackgroundTimer()
  pausedForBackground = false
  if (socket) {
    socket.disconnect()
    socket = null
  }
}
