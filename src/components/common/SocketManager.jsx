import { useEffect, useRef } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { socket, connectSocket, disconnectSocket } from '../../services/socket'
import {
    fetchTasks,
    taskCreatedRealtime,
    taskUpdatedRealtime,
    taskDeletedRealtime,
} from '../../store/taskSlice'
import {
    fetchReceivedSharedTasks,
    fetchSentSharedTasks,
    sharedTaskAssignedRealtime,
    sharedTaskStatusUpdatedRealtime,
    sharedTaskRemovedRealtime,
    sharedTaskParentUpdatedRealtime,
    sharedTaskParentDeletedRealtime,
} from '../../store/sharedTaskSlice'
import {
    fetchFriends,
    fetchFriendRequests,
    fetchSentFriendRequests,
    friendRequestReceivedRealtime,
    friendRequestSentRealtime,
    friendRequestAcceptedRealtime,
    friendRequestRejectedRealtime,
    friendRequestCancelledRealtime,
    friendRemovedRealtime,
} from '../../store/friendSlice'

/**
 * Global Socket.IO lifecycle & Redux synchronization manager.
 * Mounted once at the app root so real-time events update Redux regardless of active page.
 */
export default function SocketManager() {
    const dispatch = useDispatch()
    const { isAuthenticated, user } = useSelector((state) => state.auth)
    const currentUserId = user?.id || user?._id
    const hasConnectedOnce = useRef(false)

    useEffect(() => {
        if (!isAuthenticated || !currentUserId) {
            hasConnectedOnce.current = false
            disconnectSocket()
            return
        }

        const handleConnect = () => {
            // On reconnect without Socket.IO state recovery, resync missed events via REST
            if (hasConnectedOnce.current && !socket.recovered) {
                dispatch(fetchTasks())
                dispatch(fetchReceivedSharedTasks())
                dispatch(fetchSentSharedTasks())
                dispatch(fetchFriends())
                dispatch(fetchFriendRequests())
                dispatch(fetchSentFriendRequests())
            }
            hasConnectedOnce.current = true
        }

        // --- Task Events ---
        const handleTaskCreated = ({ task }) => {
            if (task) dispatch(taskCreatedRealtime(task))
        }
        const handleTaskUpdated = ({ task }) => {
            if (!task) return
            dispatch(taskUpdatedRealtime(task))
            dispatch(sharedTaskParentUpdatedRealtime(task))
        }
        const handleTaskDeleted = ({ taskId }) => {
            if (!taskId) return
            dispatch(taskDeletedRealtime(taskId))
            dispatch(sharedTaskParentDeletedRealtime(taskId))
        }

        // --- Shared Task Events ---
        const handleSharedTaskAssigned = ({ items }) => {
            if (Array.isArray(items)) {
                dispatch(sharedTaskAssignedRealtime({ items, currentUserId }))
            }
        }
        const handleSharedTaskStatusUpdated = ({ sharedTask }) => {
            if (sharedTask) {
                dispatch(sharedTaskStatusUpdatedRealtime(sharedTask))
            }
        }
        const handleSharedTaskRemoved = ({ sharedTaskId }) => {
            if (sharedTaskId) {
                dispatch(sharedTaskRemovedRealtime(sharedTaskId))
            }
        }

        // --- Friend Request Events ---
        const handleFriendRequestReceived = ({ request, requester }) => {
            if (request) {
                dispatch(friendRequestReceivedRealtime({ request, requester }))
            }
        }
        const handleFriendRequestSent = ({ request }) => {
            if (request) {
                dispatch(friendRequestSentRealtime(request))
            }
        }
        const handleFriendRequestAccepted = ({ request }) => {
            if (request) {
                dispatch(friendRequestAcceptedRealtime(request))
                dispatch(fetchFriends())
            }
        }
        const handleFriendRequestRejected = ({ requestId }) => {
            if (requestId) {
                dispatch(friendRequestRejectedRealtime(requestId))
            }
        }
        const handleFriendRequestCancelled = ({ requestId }) => {
            if (requestId) {
                dispatch(friendRequestCancelledRealtime(requestId))
            }
        }
        const handleFriendRemoved = ({ friendId }) => {
            if (friendId) {
                dispatch(friendRemovedRealtime(friendId))
            }
        }

        socket.on('connect', handleConnect)
        socket.on('task:created', handleTaskCreated)
        socket.on('task:updated', handleTaskUpdated)
        socket.on('task:deleted', handleTaskDeleted)

        socket.on('shared-task:assigned', handleSharedTaskAssigned)
        socket.on('shared-task:status-updated', handleSharedTaskStatusUpdated)
        socket.on('shared-task:removed', handleSharedTaskRemoved)

        socket.on('friend:request:received', handleFriendRequestReceived)
        socket.on('friend:request:sent', handleFriendRequestSent)
        socket.on('friend:request:accepted', handleFriendRequestAccepted)
        socket.on('friend:request:rejected', handleFriendRequestRejected)
        socket.on('friend:request:cancelled', handleFriendRequestCancelled)
        socket.on('friend:removed', handleFriendRemoved)

        connectSocket()

        return () => {
            socket.off('connect', handleConnect)
            socket.off('task:created', handleTaskCreated)
            socket.off('task:updated', handleTaskUpdated)
            socket.off('task:deleted', handleTaskDeleted)

            socket.off('shared-task:assigned', handleSharedTaskAssigned)
            socket.off('shared-task:status-updated', handleSharedTaskStatusUpdated)
            socket.off('shared-task:removed', handleSharedTaskRemoved)

            socket.off('friend:request:received', handleFriendRequestReceived)
            socket.off('friend:request:sent', handleFriendRequestSent)
            socket.off('friend:request:accepted', handleFriendRequestAccepted)
            socket.off('friend:request:rejected', handleFriendRequestRejected)
            socket.off('friend:request:cancelled', handleFriendRequestCancelled)
            socket.off('friend:removed', handleFriendRemoved)

            disconnectSocket()
        }
    }, [isAuthenticated, currentUserId, dispatch])

    return null
}
