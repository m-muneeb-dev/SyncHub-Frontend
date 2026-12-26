import { Routes, Route, Navigate } from 'react-router-dom'
import { useSelector } from 'react-redux'

import Login from '../features/auth/Login'
import Signup from '../features/auth/signup'
import ForgotPassword from '../features/auth/ForgotPassword'
import ResetPassword from '../features/auth/ResetPassword'
import ProtectedRoute from './ProtectedRoute'
import PublicRoute from './PublicRoute'

import DashboardLayout from '../components/layout/DashboardLayout' // Import layout
import DashboardPage from '../pages/dashboard/DashboardPage'
import TaskPage from '../pages/task/TaskPage'
import ViewTask from '../pages/task/ViewTask'
import SharedTasksPage from '../pages/sharedTask/SharedTasksPage'
import FriendsPage from '../pages/friends/friendsPage'
import FriendRequestsPage from '../pages/friends/FriendRequestsPage'
import SettingsPage from '../pages/settings/SettingsPage'
import NotFoundPage from '../pages/notFound/NotFoundPage'

function RootRedirect() {
    const isAuthenticated = useSelector((state) => state.auth.isAuthenticated)
    return <Navigate to={isAuthenticated ? "/dashboard" : "/login"} replace />
}

export default function AppRoutes() {
    return (
        <Routes>
            {/* Public routes */}
            <Route element={<PublicRoute />}>
                <Route path="/login" element={<Login />} />
                <Route path="/signup" element={<Signup />} />
                <Route path="/forgot-password" element={<ForgotPassword />} />
            </Route>

            {/* Always accessible so emailed reset links work regardless of stale session */}
            <Route path="/reset-password/:token" element={<ResetPassword />} />

            {/* Protected Layout Routes */}
            <Route element={<ProtectedRoute />}>
                <Route element={<DashboardLayout />}>
                    <Route path="/dashboard" element={<DashboardPage />} />
                    <Route path="/tasks" element={<TaskPage />} />
                    <Route path="/tasks/:id" element={<ViewTask />} />
                    <Route path="/shared-tasks" element={<SharedTasksPage />} />
                    <Route path="/friends" element={<FriendsPage />} />
                    <Route path="/friend-requests" element={<FriendRequestsPage />} />
                    <Route path="/settings" element={<SettingsPage />} />
                </Route>
            </Route>

            {/* Default route */}
            <Route
                path="/"
                element={<RootRedirect />}
            />

            {/* 404 */}
            <Route path="*" element={<NotFoundPage />} />
        </Routes>
    )
}