import { useState } from 'react'
import { useSelector } from 'react-redux'
import { useNavigate, useLocation, Outlet } from 'react-router-dom'

import { AlertTriangle } from 'lucide-react'
import Sidebar from './Sidebar.jsx'
import Header from './Header.jsx'
import Logout from '../../features/auth/logout.jsx'
import { getUserInitials } from '../../utils/userUtils'

export default function DashboardLayout() {
    const [showLogout, setShowLogout] = useState(false)
    const [searchQuery, setSearchQuery] = useState('')
    const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false)

    const navigate = useNavigate()
    const location = useLocation()

    const { user, sessionPersistenceFailed } = useSelector((state) => state.auth)

    const userName = user?.name || 'User'
    const userInitials = getUserInitials(userName) || 'U'

    // Current URL determines the active sidebar item
    const getActiveItem = (pathname) => {
        if (pathname === '/dashboard') return 'Overview'
        if (pathname.startsWith('/tasks')) return 'My Tasks'
        if (pathname.startsWith('/shared-tasks')) return 'Shared Tasks'
        if (pathname.startsWith('/friends')) return 'Friends'
        if (pathname.startsWith('/friend-requests')) return 'Friend Requests'
        if (pathname.startsWith('/settings')) return 'Settings'
        return 'Overview'
    }

    const activeItem = getActiveItem(location.pathname)

    // Sidebar navigation
    const handleNavigate = (name) => {
        const routes = {
            'Overview': '/dashboard',
            'My Tasks': '/tasks',
            'Shared Tasks': '/shared-tasks',
            'Friends': '/friends',
            'Friend Requests': '/friend-requests',
            'Settings': '/settings',
        }

        const path = routes[name]

        if (path) {
            navigate(path)
        }
    }

    return (
        <div className="flex min-h-screen bg-[#ffffff] text-[#181d26]">

            <Sidebar
                activeItem={activeItem}
                onNavigate={handleNavigate}
                onLogout={() => setShowLogout(true)}
                user={user}
                userInitial={userInitials}
                mobileOpen={mobileSidebarOpen}
                setMobileOpen={setMobileSidebarOpen}
            />

            <main className="flex min-w-0 flex-1 flex-col bg-white">

                <Header
                    title={activeItem}
                    searchValue={searchQuery}
                    onSearch={setSearchQuery}
                    onProfileClick={() => navigate('/settings')}
                    onMenuClick={() => setMobileSidebarOpen(true)}
                    userInitial={userInitials}
                />

                <div className="flex-1 p-3.5 sm:p-6 lg:p-8">
                    {sessionPersistenceFailed && (
                        <div
                            role="status"
                            className="mb-4 flex flex-col gap-2 rounded-[10px] border border-amber-400/50 bg-amber-50 px-3.5 py-2.5 !text-xs text-amber-900 sm:flex-row sm:items-center sm:justify-between"
                        >
                            <div className="flex items-start gap-2 min-w-0">
                                <AlertTriangle size={15} className="mt-0.5 shrink-0" />
                                <span>
                                    Your browser could not save your session token. If requests fail, free browser storage and sign in again.
                                </span>
                            </div>
                            <button
                                type="button"
                                onClick={() => setShowLogout(true)}
                                className="cursor-pointer shrink-0 self-start font-medium underline underline-offset-2 hover:opacity-80 sm:self-auto"
                            >
                                Sign in again
                            </button>
                        </div>
                    )}
                    <Outlet />
                </div>

            </main>

            <Logout
                open={showLogout}
                onClose={() => setShowLogout(false)}
            />

        </div>
    )
}
