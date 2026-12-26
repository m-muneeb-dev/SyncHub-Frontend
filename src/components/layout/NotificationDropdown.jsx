import { useState, useEffect, useRef, useMemo } from 'react'
import { useSelector, useDispatch } from 'react-redux'
import { useNavigate } from 'react-router-dom'
import {
    Bell,
    CheckSquare,
    Share2,
    Users,
    Settings,
    CheckCheck,
    Trash2,
    X,
} from 'lucide-react'

import {
    markNotificationRead,
    markAllNotificationsRead,
    removeNotification,
    clearAllNotifications,
} from '../../store/notificationSlice'

const EMPTY_ITEMS = []

const TYPE_META = {
    task: {
        icon: CheckSquare,
        badgeClass: 'bg-[#181d26]/8 text-[#181d26] border-[#dddddd]',
    },
    shared: {
        icon: Share2,
        badgeClass: 'bg-[#458fff]/10 text-[#254fad] border-[#458fff]/25',
    },
    friend: {
        icon: Users,
        badgeClass: 'bg-[#39bf45]/10 text-[#006400] border-[#39bf45]/25',
    },
    settings: {
        icon: Settings,
        badgeClass: 'bg-[#f8fafc] text-[#41454d] border-[#dddddd]',
    },
    system: {
        icon: Bell,
        badgeClass: 'bg-[#f8fafc] text-[#41454d] border-[#dddddd]',
    },
}

function formatRelativeTime(isoDate) {
    if (!isoDate) return 'Just now'
    const diffMs = Date.now() - new Date(isoDate).getTime()
    if (Number.isNaN(diffMs) || diffMs < 60_000) return 'Just now'
    const mins = Math.floor(diffMs / 60_000)
    if (mins < 60) return `${mins}m ago`
    const hours = Math.floor(mins / 60)
    if (hours < 24) return `${hours}h ago`
    const days = Math.floor(hours / 24)
    if (days < 7) return `${days}d ago`
    return new Date(isoDate).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
    })
}

export default function NotificationDropdown() {
    const dispatch = useDispatch()
    const navigate = useNavigate()

    const items = useSelector((state) => state.notifications?.items ?? EMPTY_ITEMS)
    const [open, setOpen] = useState(false)
    const [filter, setFilter] = useState('all') // 'all' | 'unread'
    const containerRef = useRef(null)

    const unreadCount = useMemo(
        () => items.filter((item) => !item.read).length,
        [items]
    )

    const visibleItems = useMemo(() => {
        if (filter === 'unread') {
            return items.filter((item) => !item.read)
        }
        return items
    }, [items, filter])

    // Close on outside click or Escape key
    useEffect(() => {
        if (!open) return

        const handleMouseDown = (e) => {
            if (containerRef.current && !containerRef.current.contains(e.target)) {
                setOpen(false)
            }
        }
        const handleKeyDown = (e) => {
            if (e.key === 'Escape') {
                setOpen(false)
            }
        }

        document.addEventListener('mousedown', handleMouseDown)
        document.addEventListener('keydown', handleKeyDown)
        return () => {
            document.removeEventListener('mousedown', handleMouseDown)
            document.removeEventListener('keydown', handleKeyDown)
        }
    }, [open])

    const handleItemClick = (item) => {
        if (!item.read) {
            dispatch(markNotificationRead(item.id))
        }
        if (item.link) {
            navigate(item.link)
        }
        setOpen(false)
    }

    return (
        <div ref={containerRef} className="relative">
            {/* Bell Trigger Button */}
            <button
                type="button"
                onClick={() => setOpen((prev) => !prev)}
                aria-label={`Notifications${unreadCount > 0 ? ` (${unreadCount} unread)` : ''}`}
                aria-expanded={open}
                className={`relative cursor-pointer rounded-[6px] p-2 transition ${
                    open
                        ? 'bg-[#f8fafc] !text-[#181d26]'
                        : '!text-[#41454d] hover:bg-[#f8fafc] hover:!text-[#181d26]'
                }`}
            >
                <Bell size={16} />
                {unreadCount > 0 && (
                    <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#aa2d00] px-1 !text-[10px] font-semibold leading-none text-white ring-2 ring-white">
                        {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                )}
            </button>

            {/* Dropdown Panel */}
            {open && (
                <div
                    role="dialog"
                    aria-label="Activity notifications"
                    className="fixed inset-x-3 top-[60px] z-50 overflow-hidden rounded-[12px] border border-[#dddddd] bg-white shadow-xl sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-2 sm:w-[370px]"
                >
                    {/* Header */}
                    <div className="flex items-center justify-between gap-2 border-b border-[#dddddd] px-4 py-3">
                        <div className="flex items-center gap-2 min-w-0">
                            <h3 className="!text-xs sm:!text-sm font-semibold text-[#181d26]">
                                Notifications
                            </h3>
                            {unreadCount > 0 && (
                                <span className="rounded-[4px] bg-[#aa2d00]/10 px-1.5 py-0.5 !text-[10px] font-semibold tabular-nums text-[#aa2d00]">
                                    {unreadCount} new
                                </span>
                            )}
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                            {unreadCount > 0 && (
                                <button
                                    type="button"
                                    onClick={() => dispatch(markAllNotificationsRead())}
                                    title="Mark all as read"
                                    className="inline-flex cursor-pointer items-center gap-1 rounded-[6px] px-2 py-1 !text-[11px] font-medium text-[#41454d] transition-colors hover:bg-[#f8fafc] hover:text-[#181d26]"
                                >
                                    <CheckCheck size={13} />
                                    <span className="hidden xs:inline sm:inline">Mark read</span>
                                </button>
                            )}
                            {items.length > 0 && (
                                <button
                                    type="button"
                                    onClick={() => dispatch(clearAllNotifications())}
                                    title="Clear all notifications"
                                    className="inline-flex cursor-pointer items-center gap-1 rounded-[6px] px-2 py-1 !text-[11px] font-medium text-[#41454d] transition-colors hover:bg-[#aa2d00]/10 hover:text-[#aa2d00]"
                                >
                                    <Trash2 size={13} />
                                    <span className="hidden xs:inline sm:inline">Clear</span>
                                </button>
                            )}
                        </div>
                    </div>

                    {/* Filter Pills */}
                    {items.length > 0 && (
                        <div className="flex items-center gap-1.5 border-b border-[#dddddd] bg-[#f8fafc] px-4 py-2">
                            {[
                                { id: 'all', label: `All (${items.length})` },
                                { id: 'unread', label: `Unread (${unreadCount})` },
                            ].map((tab) => {
                                const active = filter === tab.id
                                return (
                                    <button
                                        key={tab.id}
                                        type="button"
                                        onClick={() => setFilter(tab.id)}
                                        className={`cursor-pointer rounded-[6px] px-2.5 py-1 !text-[11px] font-medium transition-colors ${
                                            active
                                                ? 'bg-[#181d26] text-white'
                                                : 'text-[#41454d] hover:bg-[#e0e2e6]/60 hover:text-[#181d26]'
                                        }`}
                                    >
                                        {tab.label}
                                    </button>
                                )
                            })}
                        </div>
                    )}

                    {/* Notification List */}
                    <div className="max-h-[360px] overflow-y-auto divide-y divide-[#f0f2f5]">
                        {visibleItems.length > 0 ? (
                            visibleItems.map((item) => {
                                const meta = TYPE_META[item.type] || TYPE_META.system
                                const Icon = meta.icon

                                return (
                                    <div
                                        key={item.id}
                                        className={`group relative flex items-start gap-3 px-4 py-3 transition-colors hover:bg-[#f8fafc] ${
                                            !item.read ? 'bg-[#458fff]/[0.03]' : 'bg-white'
                                        }`}
                                    >
                                        <button
                                            type="button"
                                            onClick={() => handleItemClick(item)}
                                            className="flex min-w-0 flex-1 cursor-pointer items-start gap-3 text-left"
                                        >
                                            <div
                                                className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] border ${meta.badgeClass}`}
                                            >
                                                <Icon size={14} strokeWidth={1.8} />
                                            </div>

                                            <div className="min-w-0 flex-1">
                                                <div className="flex items-center justify-between gap-2">
                                                    <p className="truncate !text-xs font-medium text-[#181d26]">
                                                        {item.title}
                                                    </p>
                                                    <span className="shrink-0 !text-[10px] text-[#9297a0]">
                                                        {formatRelativeTime(item.createdAt)}
                                                    </span>
                                                </div>
                                                <p className="mt-0.5 line-clamp-2 !text-xs text-[#41454d] leading-relaxed">
                                                    {item.message}
                                                </p>
                                            </div>
                                        </button>

                                        <div className="flex shrink-0 items-center gap-1 pt-0.5">
                                            {!item.read && (
                                                <span
                                                    title="Unread"
                                                    className="h-2 w-2 rounded-full bg-[#458fff]"
                                                />
                                            )}
                                            <button
                                                type="button"
                                                onClick={() => dispatch(removeNotification(item.id))}
                                                aria-label="Remove notification"
                                                className="cursor-pointer rounded-[4px] p-1 text-[#9297a0] opacity-100 transition hover:bg-[#e0e2e6]/70 hover:text-[#181d26] sm:opacity-0 sm:group-hover:opacity-100"
                                            >
                                                <X size={12} />
                                            </button>
                                        </div>
                                    </div>
                                )
                            })
                        ) : (
                            <div className="flex flex-col items-center justify-center px-6 py-10 text-center">
                                <div className="flex h-10 w-10 items-center justify-center rounded-[10px] border border-[#dddddd] bg-[#f8fafc] text-[#9297a0]">
                                    <Bell size={18} strokeWidth={1.8} />
                                </div>
                                <p className="mt-3 !text-xs font-semibold text-[#181d26]">
                                    {filter === 'unread' ? 'No unread notifications' : 'No notifications yet'}
                                </p>
                                <p className="mt-1 !text-[11px] text-[#41454d] leading-relaxed">
                                    {filter === 'unread'
                                        ? 'You are all caught up on your workspace activity.'
                                        : 'Tasks, shared updates, friend requests, and settings activity will appear here.'}
                                </p>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    )
}
