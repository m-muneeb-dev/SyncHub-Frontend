import { io } from 'socket.io-client'

/**
 * Derive the Socket.IO server origin from BACKEND_API_BASE_URL.
 * Falls back to http://localhost:5000 if unset or relative.
 */
const getSocketUrl = () => {
    const raw = import.meta.env.BACKEND_API_BASE_URL
    if (!raw) return 'http://localhost:5000'
    try {
        return new URL(raw).origin
    } catch {
        return raw
    }
}

const getSocketAuth = () => {
    try {
        const token = localStorage.getItem('token')
        return token ? { token } : {}
    } catch {
        return {}
    }
}

export const socket = io(getSocketUrl(), {
    withCredentials: true,
    autoConnect: false,
    auth: (cb) => cb(getSocketAuth()),
    reconnection: true,
    reconnectionAttempts: Infinity,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 5000,
})

/**
 * Connect the authenticated user's socket.
 * Dynamic `auth` reads the latest localStorage token on every connect/reconnect,
 * while also relying on httpOnly cookies via `withCredentials: true`.
 */
export const connectSocket = () => {
    if (!socket.connected) {
        socket.connect()
    }
}

/**
 * Disconnect the socket cleanly (e.g. on logout or 401 session expiry).
 */
export const disconnectSocket = () => {
    if (socket.connected || socket.active) {
        socket.disconnect()
    }
}

/**
 * Join a specific task room (`task:<taskId>`) with server acknowledgement.
 */
export const joinTaskRoom = (taskId) => {
    if (!taskId || !socket.connected) return
    socket.emit('task:join', { taskId }, (res) => {
        if (res && !res.ok) {
            console.warn('task:join rejected:', res.message)
        }
    })
}

/**
 * Leave a specific task room (`task:<taskId>`).
 */
export const leaveTaskRoom = (taskId) => {
    if (!taskId || !socket.connected) return
    socket.emit('task:leave', { taskId })
}
