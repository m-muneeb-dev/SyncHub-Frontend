# SyncHub Frontend Real-Time Socket.IO Implementation Guide

This document explains **every file created and modified** in `SyncHub-Frontend` to connect your React + Redux Toolkit app to your backend's Socket.IO server—so tasks, shared tasks, friend requests, and status updates appear **instantly without refreshing the page**.

---

## 1. How It Works (Big Picture)

Previously, your frontend only fetched data from REST APIs (`GET /api/tasks`, `GET /api/shared-tasks`, `GET /api/friends`) when a page mounted or when you refreshed the browser.

Now, the flow is:
1. When a user logs in (`isAuthenticated === true`), `SocketManager` automatically opens a persistent Socket.IO connection to the backend (`http://localhost:5000` or `BACKEND_API_BASE_URL` origin).
2. Both authentication methods work automatically:
   - **`withCredentials: true`** sends the browser's `httpOnly` `token` cookie.
   - **`socket.auth = { token }`** sends the `localStorage` JWT if present.
3. Whenever the backend emits a real-time event (for example `shared-task:assigned` when User A shares a task with User B), `SocketManager` catches it and dispatches a **Redux Toolkit synchronous reducer** (`sharedTaskAssignedRealtime`).
4. Redux updates the store immediately, and every React component subscribed to that slice (`SharedTasksPage`, `TaskPage`, `FriendsPage`, `FriendRequestsPage`, `ViewTask`) re-renders automatically—**no page refresh needed**.

```text
User A (Tab/Browser 1)                 Backend (Express + Socket.IO)               User B (Tab/Browser 2)
-----------------------                -----------------------------               -----------------------
Clicks "Share Task"
  |
  +--> POST /api/shared-tasks -------> Saves SharedTask in MongoDB
                                         |
                                         +--> emit("shared-task:assigned") ------> SocketManager.jsx
                                                                                     |
                                                                                     +--> dispatch(sharedTaskAssignedRealtime)
                                                                                     |
                                                                                     +--> SharedTasksPage re-renders!
```

---

## 2. New Files Created

### 2.1 `src/services/socket.js`
- **What was implemented:**
  - Creates a single shared `socket` instance using `socket.io-client`.
  - `getSocketUrl()`: derives the root server origin from `import.meta.env.BACKEND_API_BASE_URL` (falling back to `http://localhost:5000`).
  - `connectSocket()`: attaches `localStorage.getItem('token')` to `socket.auth` and calls `socket.connect()`.
  - `disconnectSocket()`: cleanly closes the socket on logout or session expiry.
  - `joinTaskRoom(taskId)` / `leaveTaskRoom(taskId)`: emits `task:join` (with acknowledgement) and `task:leave` when opening/closing task details.
- **Why it was required:** Having one singleton `socket` instance prevents opening duplicate WebSocket connections when navigating between pages, and `autoConnect: false` ensures unauthenticated visitors on `/login` or `/signup` don't trigger rejected socket connections.

### 2.2 `src/components/common/SocketManager.jsx`
- **What was implemented:** A headless (`return null`) React component mounted at the app root that manages the Socket.IO connection lifecycle and maps incoming server events to Redux actions.
- **Why it was required:** If socket listeners were placed inside a single page (like `SharedTasksPage`), User B would miss updates while on `/dashboard` or `/tasks`. Mounting `SocketManager` inside `App.jsx` keeps listeners active across the entire app while logged in.
- **Reconnection sync:** On `"connect"`, if `hasConnectedOnce.current && !socket.recovered` (meaning the user was offline longer than the backend's 2-minute state recovery window), it automatically dispatches `fetchTasks`, `fetchReceivedSharedTasks`, `fetchSentSharedTasks`, `fetchFriends`, `fetchFriendRequests`, and `fetchSentFriendRequests` so nothing is ever out of sync.
- **Cleanup:** When `isAuthenticated` becomes `false` (logout or `401` response in `api.jsx`), all `socket.off(...)` listeners are removed and `disconnectSocket()` is called.

---

## 3. Existing Files Modified

### 3.1 `package.json`
- **Change:** Added `"socket.io-client"` via `npm install socket.io-client`.
- **Why:** Required on the React frontend to connect to the Socket.IO backend.

### 3.2 `src/App.jsx`
- **Change:** Imported `SocketManager` and rendered `<SocketManager />` alongside `<AppRoutes />`.
- **Why:** Ensures Socket.IO connects as soon as the user is authenticated and stays connected across all routes.

### 3.3 `src/store/taskSlice.js`
- **What changed:** Added three synchronous reducers and exported their actions:
  - `taskCreatedRealtime`: prepends a newly created task if its `_id` is not already in `state.tasks` (prevents duplicates on the tab that created it).
  - `taskUpdatedRealtime`: merges updated task fields into `state.tasks`.
  - `taskDeletedRealtime`: removes the deleted task from `state.tasks`.
- **Why:** Keeps `My Tasks` and `ViewTask` synced across tabs and collaborators without re-fetching.

### 3.4 `src/store/sharedTaskSlice.js`
- **What changed:** Added five synchronous reducers and exported their actions:
  - `sharedTaskAssignedRealtime`: checks whether the current user is the `collaborator` (adds to `state.received` and shows an info toast `"New task shared with you."`) or `shared_by` (adds to `state.sent`), avoiding duplicates.
  - `sharedTaskStatusUpdatedRealtime`: updates `status` and metadata in both `state.received` and `state.sent` immediately when either user changes status (`pending`, `in-progress`, `completed`).
  - `sharedTaskRemovedRealtime`: removes the unshared item from `state.received` and `state.sent`.
  - `sharedTaskParentUpdatedRealtime` & `sharedTaskParentDeletedRealtime`: updates or removes nested `item.task_id` data in `received` and `sent` if the owner edits or deletes the original task.
- **Why:** Solves the exact issue where User B had to refresh after User A shared a task or changed its status.

### 3.5 `src/store/friendSlice.js`
- **What changed:**
  - Added real-time reducers: `friendRequestReceivedRealtime`, `friendRequestSentRealtime`, `friendRequestAcceptedRealtime`, `friendRequestRejectedRealtime`, `friendRequestCancelledRealtime`, and `friendRemovedRealtime`.
- **Why:** Friend requests, acceptances, cancellations, and removals update immediately in Redux without refreshing. (When `friend:request:accepted` arrives, `SocketManager` also dispatches `fetchFriends()` so the full friend profile is added to `state.list`.)

### 3.6 `src/pages/task/ViewTask.jsx`
- **What changed:** Imported `joinTaskRoom` and `leaveTaskRoom` from `../../services/socket` and added a `useEffect` that joins `task:<taskId>` while viewing a task and leaves it on unmount.
- **Why:** Connects the detail view to the backend's task-specific room (`task:<taskId>`) for live updates on that task.

---

## 4. How to Test Live (User A & User B)

1. Start your backend (`SyncHub-Backend`): `npm run dev`
2. Start your frontend (`SyncHub-Frontend`): `npm run dev`
3. Open **two separate browser contexts** (e.g., normal Chrome window as **User A** and Incognito window as **User B**).
4. In Chrome DevTools (`F12 → Network → WS`), verify `socket.io/?EIO=4&transport=websocket` shows **Status `101`**.
5. Share a task from **User A** to **User B** → it appears immediately in **User B's** `Shared Tasks` page with a toast notification, with **zero refresh**.
6. Change the shared task status in **User B** → **User A's** `Shared Tasks` (Sent tab) updates immediately.
