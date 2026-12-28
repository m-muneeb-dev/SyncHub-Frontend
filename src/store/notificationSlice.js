import { createSlice } from '@reduxjs/toolkit'

const MAX_NOTIFICATIONS = 50
const STORAGE_KEY = 'synchub_notifications'

const loadNotifications = () => {
    try {
        const raw = localStorage.getItem(STORAGE_KEY)
        if (!raw) return []
        const parsed = JSON.parse(raw)
        return Array.isArray(parsed) ? parsed : []
    } catch {
        return []
    }
}

const saveNotifications = (items) => {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(items))
    } catch {
        // Ignore storage quota errors
    }
}

const createEntry = ({ type = 'system', title, message, link = null, dedupeKey = null }) => ({
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    type,
    title,
    message,
    link,
    dedupeKey,
    read: false,
    createdAt: new Date().toISOString(),
})

const pushEntry = (state, entry) => {
    if (entry.dedupeKey) {
        const duplicate = state.items.some(
            (item) =>
                item.dedupeKey === entry.dedupeKey &&
                Date.now() - new Date(item.createdAt).getTime() < 4000
        )
        if (duplicate) return
    }

    state.items.unshift(entry)
    if (state.items.length > MAX_NOTIFICATIONS) {
        state.items = state.items.slice(0, MAX_NOTIFICATIONS)
    }
    saveNotifications(state.items)
}

const initialState = {
    items: loadNotifications(),
}

const notificationSlice = createSlice({
    name: 'notifications',
    initialState,
    reducers: {
        addNotification: (state, action) => {
            const payload = action.payload
            if (!payload?.title) return
            pushEntry(state, createEntry(payload))
        },
        markNotificationRead: (state, action) => {
            const target = state.items.find((item) => item.id === action.payload)
            if (target && !target.read) {
                target.read = true
                saveNotifications(state.items)
            }
        },
        markAllNotificationsRead: (state) => {
            let changed = false
            state.items.forEach((item) => {
                if (!item.read) {
                    item.read = true
                    changed = true
                }
            })
            if (changed) saveNotifications(state.items)
        },
        removeNotification: (state, action) => {
            state.items = state.items.filter((item) => item.id !== action.payload)
            saveNotifications(state.items)
        },
        clearAllNotifications: (state) => {
            state.items = []
            saveNotifications(state.items)
        },
    },
    extraReducers: (builder) => {
        builder
            .addMatcher(
                (action) => action.type === 'tasks/createTask/fulfilled',
                (state, action) => {
                    const task = action.payload?.task || action.payload?.data || action.payload
                    const title = task?.title
                    pushEntry(
                        state,
                        createEntry({
                            type: 'task',
                            title: 'Task created',
                            message: title ? `Created "${title}".` : 'A new task was added to your list.',
                            link: '/tasks',
                            dedupeKey: title ? `task-create-${title}` : null,
                        })
                    )
                }
            )
            .addMatcher(
                (action) => action.type === 'tasks/updateTask/fulfilled',
                (state, action) => {
                    const task = action.payload?.task || action.payload?.data || action.payload
                    const title = task?.title
                    pushEntry(
                        state,
                        createEntry({
                            type: 'task',
                            title: 'Task updated',
                            message: title ? `Updated "${title}".` : 'Task details were updated.',
                            link: '/tasks',
                        })
                    )
                }
            )
            .addMatcher(
                (action) => action.type === 'tasks/deleteTask/fulfilled',
                (state) => {
                    pushEntry(
                        state,
                        createEntry({
                            type: 'task',
                            title: 'Task deleted',
                            message: 'A task was removed from your workspace.',
                            link: '/tasks',
                        })
                    )
                }
            )
            .addMatcher(
                (action) => action.type === 'sharedTasks/shareTask/fulfilled',
                (state, action) => {
                    pushEntry(
                        state,
                        createEntry({
                            type: 'shared',
                            title: 'Task shared',
                            message: action.payload?.message || 'Task shared with collaborator.',
                            link: '/shared-tasks',
                        })
                    )
                }
            )
            .addMatcher(
                (action) => action.type === 'sharedTasks/updateStatus/fulfilled',
                (state, action) => {
                    const status = action.payload?.status
                    pushEntry(
                        state,
                        createEntry({
                            type: 'shared',
                            title: 'Shared task updated',
                            message: status
                                ? `Marked shared task as "${status}".`
                                : 'Shared task status updated.',
                            link: '/shared-tasks',
                        })
                    )
                }
            )
            .addMatcher(
                (action) => action.type === 'sharedTasks/deleteSharedTask/fulfilled',
                (state) => {
                    pushEntry(
                        state,
                        createEntry({
                            type: 'shared',
                            title: 'Task unshared',
                            message: 'Removed shared task collaboration.',
                            link: '/shared-tasks',
                        })
                    )
                }
            )
            .addMatcher(
                (action) => action.type === 'friends/sendFriendRequest/fulfilled',
                (state, action) => {
                    pushEntry(
                        state,
                        createEntry({
                            type: 'friend',
                            title: 'Friend request sent',
                            message: action.payload?.message || 'Invitation sent to connect.',
                            link: '/friend-requests',
                        })
                    )
                }
            )
            .addMatcher(
                (action) => action.type === 'friends/acceptFriendRequest/fulfilled',
                (state) => {
                    pushEntry(
                        state,
                        createEntry({
                            type: 'friend',
                            title: 'Friend request accepted',
                            message: 'You are now connected as friends.',
                            link: '/friends',
                        })
                    )
                }
            )
            .addMatcher(
                (action) => action.type === 'friends/rejectFriendRequest/fulfilled',
                (state) => {
                    pushEntry(
                        state,
                        createEntry({
                            type: 'friend',
                            title: 'Friend request declined',
                            message: 'Friend invitation was declined.',
                            link: '/friend-requests',
                        })
                    )
                }
            )
            .addMatcher(
                (action) => action.type === 'friends/cancelFriendRequest/fulfilled',
                (state) => {
                    pushEntry(
                        state,
                        createEntry({
                            type: 'friend',
                            title: 'Invitation cancelled',
                            message: 'Sent friend request was cancelled.',
                            link: '/friend-requests',
                        })
                    )
                }
            )
            .addMatcher(
                (action) => action.type === 'friends/deleteFriend/fulfilled',
                (state) => {
                    pushEntry(
                        state,
                        createEntry({
                            type: 'friend',
                            title: 'Friend removed',
                            message: 'Removed from your friends network.',
                            link: '/friends',
                        })
                    )
                }
            )
            .addMatcher(
                (action) => action.type === 'auth/updateUserProfile',
                (state, action) => {
                    const name = action.payload?.name
                    pushEntry(
                        state,
                        createEntry({
                            type: 'settings',
                            title: 'Profile updated',
                            message: name ? `Display name updated to "${name}".` : 'Profile details saved.',
                            link: '/settings',
                        })
                    )
                }
            )
            .addMatcher(
                (action) => action.type === 'auth/changePassword/fulfilled',
                (state, action) => {
                    if (action.payload?.sessionStale) return
                    pushEntry(
                        state,
                        createEntry({
                            type: 'settings',
                            title: 'Password updated',
                            message: action.payload?.sessionPersistenceFailed
                                ? 'Your account password was changed. Please sign in again to refresh your session.'
                                : 'Your account password was changed successfully.',
                            link: '/settings',
                        })
                    )
                }
            )
            .addMatcher(
                (action) =>
                    action.type === 'auth/logout' ||
                    action.type === 'auth/logoutUser/fulfilled',
                (state) => {
                    state.items = []
                    try {
                        localStorage.removeItem(STORAGE_KEY)
                    } catch {
                        // Ignore storage error
                    }
                }
            )
    },
})

export const {
    addNotification,
    markNotificationRead,
    markAllNotificationsRead,
    removeNotification,
    clearAllNotifications,
} = notificationSlice.actions

export default notificationSlice.reducer
