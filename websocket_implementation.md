# SyncHub Frontend — WebSocket Architecture & Implementation Guidelines (No Redis)

This document defines the client-side WebSocket architecture, Redux Toolkit integration, security practices, and low-latency patterns for **SyncHub-Frontend** (React 19 + Vite + Redux Toolkit).

---

## 1. Core Design Principles

1. **Single Persistent Socket Connection (Singleton):**
   - Never create a WebSocket connection inside a page component (`TaskPage`, `FriendsPage`, `SharedTasksPage`). Navigating between routes would tear down and re-handshake the socket, causing huge latency spikes and missed events.
   - Manage one singleton `socket.io-client` instance inside `src/services/socket.js` and bind its lifecycle to Redux `auth.isAuthenticated`.
2. **REST for Writes, WebSocket for Real-Time Push:**
   - Keep all existing Axios thunks (`createTask`, `updateTask`, `shareTask`, `updateSharedTaskStatus`, `acceptFriendRequest`, etc.) intact.
   - WebSockets push changes made by **collaborators**, **friends**, **the cron scheduler**, and **your own other open browser tabs** directly into the Redux store.
3. **Zero Duplicate State / Zero Refetch Storms:**
   - When the server pushes an event (e.g., `shared-task:status-updated`), update the Redux slice directly via synchronous reducers (`upsertSharedTask`, `syncSharedTaskStatus`, etc.) instead of firing a full `fetchAllSharedTasks()` HTTP request on every event.

---

## 2. Client Setup & Transport Configuration

Use **`socket.io-client`** (matching the backend's `socket.io` v4 major version).

### Recommended Connection Options (`src/services/socket.js`)
```js
import { io } from 'socket.io-client'

// Derive base origin from your API URL (e.g., strip '/api' if VITE_API_URL includes it)
const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000'

export const createSocket = (token) =>
  io(SOCKET_URL, {
    withCredentials: true, // Sends httpOnly 'token' cookie automatically
    auth: token ? { token } : undefined, // Fallback if cross-site cookie is blocked
    transports: ['websocket', 'polling'], // Fast WebSocket upgrade; polling fallback if proxy blocks WS
    autoConnect: false, // Controlled explicitly by auth state
    reconnection: true,
    reconnectionAttempts: Infinity,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 15000,
    randomizationFactor: 0.5, // Jitter prevents thundering-herd reconnects on server restart
  })
```

### Low-Latency Transport Tip
- If your production environment (e.g., Railway/Cloudflare/Vercel → Railway) supports WebSockets reliably, you can set `transports: ['websocket']` to skip the initial HTTP polling round-trip (~100–200ms saved on first connect). Keep `['websocket', 'polling']` if users connect from restrictive corporate networks.

---

## 3. Authentication & Security on the Client

1. **Dual Auth Support (`withCredentials` + `auth.token`):**
   - SyncHub's backend sets an `httpOnly` cookie (`token`) **and** returns `token` in the JSON login response (stored in `localStorage` by `src/store/authSlice.js`).
   - Passing `withCredentials: true` sends the `httpOnly` cookie automatically on the handshake.
   - Also reading `localStorage.getItem('token')` into `auth: { token }` acts as a clean fallback when third-party cookies are restricted in browsers (e.g., cross-domain frontend/backend deployments).
2. **Never Pass Token in URL Query:**
   - Always use `auth: { token }` or cookies—never `io(url + '?token=...')`.
3. **Connect Only When Authenticated:**
   - Connect inside a global auth-aware hook (e.g., mounted in `DashboardLayout.jsx` or `App.jsx` watching `state.auth.isAuthenticated`).
   - On `logout` / `logoutUser.fulfilled` / 401 interceptor logout: immediately call `socket.disconnect()` and clear all listeners so a subsequent user login on the same browser never receives stale events.
4. **Token Refresh / Auth Error Handling:**
   - Listen to `socket.on('connect_error', (err) => ...)`: if `err.message === 'UNAUTHORIZED'`, do **not** infinitely retry with an expired token—dispatch `logout()` and redirect to `/login`.

---

## 4. Namespaces, Rooms & Lifecycle in SyncHub

### Single Namespace (`/`)
Connect only to the default `/` namespace. All domain events are routed server-side into your `user:<userId>` room automatically upon connection.

### On-Demand Task Room (`ViewTask.jsx`)
- When opening `/tasks/:id` (`src/pages/task/ViewTask.jsx`), emit:
  - On mount: `socket.emit('task:join', taskId, (res) => { ... })`
  - On unmount (cleanup): `socket.emit('task:leave', taskId)`
- **Why:** Users only receive fine-grained task-detail updates (or active collaborator viewing indicators) for the task currently open, keeping memory and bandwidth near zero.

---

## 5. Redux Toolkit Integration Map

Add **synchronous reducer actions** (not thunks) to your existing slices so incoming WebSocket events mutate Redux state instantaneously without network round-trips.

### A. `src/store/friendSlice.js`
| Incoming Socket Event | New Reducer Action | State Update |
| :--- | :--- | :--- |
| `friend:request:received` | `socketRequestReceived` | Prepend to `state.requests` (deduplicate by `_id`) + trigger toast/badge |
| `friend:request:accepted` | `socketRequestAccepted` | Remove from `state.sentRequests`; add friend to `state.list` (deduplicate by `_id`) |
| `friend:request:rejected` | `socketRequestRejected` | Remove from `state.sentRequests` |
| `friend:request:cancelled` | `socketRequestCancelled` | Remove from `state.requests` |
| `friend:removed` | `socketFriendRemoved` | Remove `friendId` from `state.list` |
| `presence:update` | `socketPresenceUpdated` | Update `state.onlineMap[userId]` (`online` / `offline` / `lastSeen`) |

### B. `src/store/sharedTaskSlice.js`
| Incoming Socket Event | New Reducer Action | State Update |
| :--- | :--- | :--- |
| `shared-task:created` | `socketSharedTasksReceived` | Prepend new shared tasks to `state.received` (or `state.sent` if from another tab), deduplicate by `_id`, show `toast` |
| `shared-task:status-updated` | `socketSharedTaskStatusUpdated` | Update `status` in `state.received` and `state.sent` matching `sharedTaskId` |
| `shared-task:removed` | `socketSharedTaskRemoved` | Filter out `sharedTaskId` from `state.received` and `state.sent` |

### C. `src/store/taskSlice.js`
| Incoming Socket Event | New Reducer Action | State Update |
| :--- | :--- | :--- |
| `task:created` | `socketTaskCreated` | Prepend to `state.tasks` if not already present (multi-tab sync) |
| `task:updated` | `socketTaskUpdated` | Merge updates into matching `_id` in `state.tasks` (and also sync `task_id` details inside `sharedTaskSlice` if a shared task's parent title/priority/dueDate changed!) |
| `task:deleted` | `socketTaskDeleted` | Remove `taskId` from `state.tasks` (and clean up any `sharedTasks` referencing `taskId`) |

### D. Notifications State (`Header.jsx` Bell Icon)
Notice `src/components/layout/DashboardLayout.jsx` currently has `onNotifications={() => console.log('Notifications')}` wired to `<Header />`.
- Create a lightweight `notificationSlice.js` (or keep notifications in a dedicated slice):
  - Store `{ id, type, title, message, read, createdAt, link }` capped at e.g. latest 30 items.
  - Populate from `friend:request:received`, `shared-task:created`, `shared-task:status-updated`, and `notification:due-alert` (from the backend cron job).
  - Show an unread badge count on the `<Bell />` icon in `Header.jsx`.

---

## 6. Preventing Duplicate Updates (Echo Prevention)

When Tab A creates a task or updates a shared task status via REST:
1. Tab A's Redux thunk **already** updates Tab A's Redux state via `.fulfilled` (or optimistic `.pending`).
2. If the backend broadcasts to `user:<userId>`, Tab A would receive the same update twice unless prevented.

### Clean Solution (`x-socket-id` Header + Deduplication)
1. In `src/services/api.js` (Axios request interceptor):
   ```js
   const socketId = getSocketId()
   if (socketId) {
     config.headers['x-socket-id'] = socketId
   }
   ```
   The backend uses `.except(req.headers['x-socket-id'])`, so Tab A never gets echoed back—while **Tab B** and **collaborators** receive the push immediately!
2. **Defense-in-depth:** Always deduplicate by `_id` inside `socketTaskCreated`, `socketSharedTasksReceived`, and `socketRequestReceived` reducers (`const exists = state.items.some(i => i._id === payload._id)`).

---

## 7. Reconnection, Offline Recovery & React 19 StrictMode

### 1. Handling `React.StrictMode` (`src/main.jsx`)
Your `src/main.jsx` wraps `<App />` in `<React.StrictMode>`. In development, effects mount → unmount → remount:
- Keep listener registration inside a `useSocketSync()` hook with proper cleanup (`socket.off(event, handler)` for every `socket.on(event, handler)`).
- Never use `socket.removeAllListeners()` inside a component cleanup if other hooks attach listeners—always remove the exact named handler references.

### 2. Re-sync After Prolonged Disconnect
When `socket.on('connect')` fires:
- Check `socket.recovered` (available when backend enables `connectionStateRecovery`):
  - If `socket.recovered === true`: Missed events were automatically replayed by the server. **Do nothing** (zero wasted HTTP calls!).
  - If `socket.recovered === false` on a **reconnection** (not initial connect): Dispatch background refreshes (`fetchTasks()`, `fetchAllSharedTasks()`, `fetchFriends()`, `fetchFriendRequests()`) so the UI never stays stale after long sleep/offline periods.

### 3. Browser Tab Visibility Optimization (Optional)
- On mobile or background tabs, browsers throttle timers, which can drop connections. Listening to `document.visibilitychange` (`visible`) and calling `if (!socket.connected) socket.connect()` ensures instant recovery when the user switches back to SyncHub.

---

## 8. Recommended Frontend Folder Structure

```text
src/
├── services/
│   ├── api.js               # Injects 'x-socket-id' header in request interceptor
│   └── socket.js            # Singleton Socket.IO client, connectSocket(), disconnectSocket(), getSocketId()
├── hooks/
│   └── useSocketSync.js     # Subscribes to socket events, dispatches Redux actions, handles recovery
└── store/
    ├── store.js             # Add notificationSlice (optional)
    ├── taskSlice.js         # Add socketTaskCreated / Updated / Deleted reducers
    ├── friendSlice.js       # Add socketRequest* / FriendRemoved / Presence reducers
    ├── sharedTaskSlice.js   # Add socketSharedTask* reducers
    └── notificationSlice.js # Real-time unread bell notifications + due-date alerts
```

---

## 9. Implementation Checklist (Step-by-Step)

1. Install `socket.io-client` (`npm install socket.io-client`).
2. Create `src/services/socket.js` with `withCredentials: true`, `auth: { token }`, and `autoConnect: false`.
3. Add `x-socket-id` header injection in your Axios request interceptor (`src/services/api.js`).
4. Add synchronous socket reducer actions to `taskSlice.js`, `friendSlice.js`, and `sharedTaskSlice.js` (with `_id` deduplication).
5. Create `src/hooks/useSocketSync.js` and mount it once inside `DashboardLayout.jsx` (which only renders inside `<ProtectedRoute />`).
6. Disconnect socket cleanly on `logout` (`authSlice` / `Logout.jsx`).
7. In `ViewTask.jsx`, emit `task:join` on mount and `task:leave` on unmount for task-specific live collaboration.
8. Wire the `<Bell />` button in `Header.jsx` to display real-time notifications (friend requests, newly shared tasks, status updates, and due-date alerts).
