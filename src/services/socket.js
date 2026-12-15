import { io } from 'socket.io-client'
import { getSocketIoOrigin } from '../lib/apiBase'
import { getAccessToken, setAccessToken } from './session-store'
import { ensureIdpAccessToken } from './idp-auth'

let socket = null

export function connectAkoeNet(token) {
  if (socket?.connected) {
    socket.disconnect()
  }
  if (typeof token === 'string' && token) {
    setAccessToken(token)
  }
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
    socket.io.reconnection(false)
    socket.disconnect()
    window.dispatchEvent(new CustomEvent('akoenet:session-revoked'))
  })
  return socket
}

export function getSocket() {
  return socket
}

export function disconnectAkoeNet() {
  if (socket) {
    socket.disconnect()
    socket = null
  }
}
