import { useState, useEffect, useMemo } from 'react'
import { useSelector, useDispatch } from 'react-redux'
import {
    User,
    Shield,
    Bell,
    Sliders,
    AlertTriangle,
    CheckCircle2,
    AlertCircle,
    LogOut,
    RotateCcw,
    Laptop,
    Mail,
    Globe,
    Briefcase,
} from 'lucide-react'

import FormField from '../../components/common/FormField'
import Button from '../../components/common/Button'
import Logout from '../../features/auth/logout'
import { updateUserProfile, changePassword } from '../../store/authSlice'
import { getUserInitials } from '../../utils/userUtils'

const SECTIONS = [
    {
        id: 'profile',
        label: 'Profile',
        description: 'Personal details and public identity',
        icon: User,
    },
    {
        id: 'security',
        label: 'Security',
        description: 'Password and active sessions',
        icon: Shield,
    },
    {
        id: 'notifications',
        label: 'Notifications',
        description: 'Task, friend, and digest alerts',
        icon: Bell,
    },
    {
        id: 'preferences',
        label: 'Preferences',
        description: 'Workspace defaults and display',
        icon: Sliders,
    },
    {
        id: 'account',
        label: 'Account',
        description: 'Session management and data',
        icon: AlertTriangle,
    },
]

const DEFAULT_SETTINGS = {
    bio: '',
    role: '',
    timezone: 'UTC',
    notifications: {
        taskReminders: true,
        sharedTaskUpdates: true,
        friendRequests: true,
        weeklyDigest: false,
    },
    preferences: {
        defaultPriority: 'medium',
        landingPage: '/dashboard',
        dateFormat: 'MMM d, yyyy',
        compactMode: false,
    },
}

const NOTIFICATION_ITEMS = [
    {
        key: 'taskReminders',
        title: 'Task due date reminders',
        description: 'Get notified when personal tasks are approaching their due date.',
    },
    {
        key: 'sharedTaskUpdates',
        title: 'Shared task activity',
        description: 'Receive updates when collaborators change status or share a task with you.',
    },
    {
        key: 'friendRequests',
        title: 'Friend requests & acceptances',
        description: 'Alert me when someone sends or accepts a friend invitation.',
    },
    {
        key: 'weeklyDigest',
        title: 'Weekly summary digest',
        description: 'Receive a concise weekly overview of completed and upcoming tasks.',
    },
]

function SectionCard({ title, description, children, danger = false, footer }) {
    return (
        <section
            className={`rounded-[12px] border bg-white ${
                danger ? 'border-[#aa2d00]/30' : 'border-[#dddddd]'
            }`}
        >
            <div
                className={`border-b px-4 py-4 sm:px-6 ${
                    danger ? 'border-[#aa2d00]/20 bg-[#aa2d00]/[0.03]' : 'border-[#dddddd]'
                }`}
            >
                <h2
                    className={`!text-sm font-semibold tracking-tight ${
                        danger ? 'text-[#aa2d00]' : 'text-[#181d26]'
                    }`}
                >
                    {title}
                </h2>
                {description && (
                    <p className="mt-0.5 !text-xs text-[#41454d]">{description}</p>
                )}
            </div>

            <div className="p-4 sm:p-6">{children}</div>

            {footer && (
                <div className="flex flex-col-reverse gap-2.5 border-t border-[#dddddd] bg-[#f8fafc] px-4 py-3.5 sm:flex-row sm:items-center sm:justify-end sm:px-6 rounded-b-[12px]">
                    {footer}
                </div>
            )}
        </section>
    )
}

function StatusBanner({ status, onDismiss }) {
    if (!status) return null
    const isError = status.type === 'error'
    const isWarning = status.type === 'warning'

    return (
        <div
            role="status"
            className={`flex items-start justify-between gap-3 rounded-[10px] border px-3.5 py-2.5 !text-xs ${
                isError
                    ? 'border-[#aa2d00]/30 bg-[#aa2d00]/10 text-[#aa2d00]'
                    : isWarning
                        ? 'border-amber-400/50 bg-amber-50 text-amber-900'
                        : 'border-[#39bf45]/40 bg-[#39bf45]/10 text-[#006400]'
            }`}
        >
            <div className="flex items-center gap-2 min-w-0">
                {isError ? (
                    <AlertCircle size={15} className="shrink-0" />
                ) : isWarning ? (
                    <AlertTriangle size={15} className="shrink-0" />
                ) : (
                    <CheckCircle2 size={15} className="shrink-0" />
                )}
                <span className="font-medium">{status.message}</span>
            </div>
            {onDismiss && (
                <button
                    type="button"
                    onClick={onDismiss}
                    className="cursor-pointer shrink-0 !text-[11px] font-medium underline underline-offset-2 opacity-80 hover:opacity-100"
                >
                    Dismiss
                </button>
            )}
        </div>
    )
}

function ToggleRow({ id, title, description, checked, onChange }) {
    return (
        <div className="flex items-start justify-between gap-4 py-3.5 first:pt-0 last:pb-0">
            <label htmlFor={id} className="min-w-0 flex-1 cursor-pointer select-none">
                <p className="!text-xs sm:!text-sm font-medium text-[#181d26]">{title}</p>
                <p className="mt-0.5 !text-xs text-[#41454d] leading-relaxed">{description}</p>
            </label>
            <button
                id={id}
                type="button"
                role="switch"
                aria-checked={checked}
                onClick={() => onChange(!checked)}
                className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full border transition-colors focus:outline-none focus:ring-2 focus:ring-[#458fff]/30 ${
                    checked
                        ? 'border-[#181d26] bg-[#181d26]'
                        : 'border-[#dddddd] bg-[#e0e2e6]'
                }`}
            >
                <span
                    className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow-xs transition-transform ${
                        checked ? 'translate-x-4.5' : 'translate-x-0.5'
                    }`}
                />
            </button>
        </div>
    )
}

export default function SettingsPage() {
    const dispatch = useDispatch()
    const { user } = useSelector((state) => state.auth)

    const userId = user?.id || user?._id || 'default'
    const storageKey = `synchub_settings_${userId}`

    const [activeSection, setActiveSection] = useState('profile')
    const [showLogoutModal, setShowLogoutModal] = useState(false)
    const [statusBanner, setStatusBanner] = useState(null)

    const loadSavedSettings = () => {
        try {
            const raw = localStorage.getItem(storageKey)
            if (!raw) return DEFAULT_SETTINGS
            const parsed = JSON.parse(raw)
            return {
                ...DEFAULT_SETTINGS,
                ...parsed,
                notifications: {
                    ...DEFAULT_SETTINGS.notifications,
                    ...(parsed.notifications || {}),
                },
                preferences: {
                    ...DEFAULT_SETTINGS.preferences,
                    ...(parsed.preferences || {}),
                },
            }
        } catch {
            return DEFAULT_SETTINGS
        }
    }

    const [settings, setSettings] = useState(loadSavedSettings)

    // Profile form state
    const [name, setName] = useState(user?.name || '')
    const [profileErrors, setProfileErrors] = useState({})
    const [isSavingProfile, setIsSavingProfile] = useState(false)

    // Security form state
    const [passwordForm, setPasswordForm] = useState({
        currentPassword: '',
        newPassword: '',
        confirmPassword: '',
    })
    const [passwordErrors, setPasswordErrors] = useState({})
    const [isSavingPassword, setIsSavingPassword] = useState(false)

    useEffect(() => {
        if (!statusBanner) return
        const timer = setTimeout(() => setStatusBanner(null), 4000)
        return () => clearTimeout(timer)
    }, [statusBanner])

    const initials = useMemo(() => getUserInitials(name || user?.name || 'U') || 'U', [name, user?.name])

    const persistSettings = (nextSettings) => {
        setSettings(nextSettings)
        try {
            localStorage.setItem(storageKey, JSON.stringify(nextSettings))
        } catch {
            // Ignore storage quota errors
        }
    }

    const handleSectionChange = (sectionId) => {
        setActiveSection(sectionId)
        setStatusBanner(null)
    }

    const handleSaveProfile = (e) => {
        e.preventDefault()
        const errors = {}
        const trimmedName = name.trim()

        if (!trimmedName) {
            errors.name = 'Full name is required.'
        } else if (trimmedName.length < 2) {
            errors.name = 'Name must be at least 2 characters.'
        }

        if (Object.keys(errors).length > 0) {
            setProfileErrors(errors)
            return
        }

        setProfileErrors({})
        setIsSavingProfile(true)

        dispatch(updateUserProfile({ name: trimmedName }))
        persistSettings({
            ...settings,
            bio: settings.bio.trim(),
            role: settings.role.trim(),
        })

        setIsSavingProfile(false)
        setStatusBanner({ type: 'success', message: 'Profile details saved.' })
    }

    const handleSavePassword = async (e) => {
        e.preventDefault()
        const errors = {}
        const encoder = new TextEncoder()
        const currentBytes = encoder.encode(passwordForm.currentPassword).length
        const newBytes = encoder.encode(passwordForm.newPassword).length
        const complexityRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/

        if (!passwordForm.currentPassword) {
            errors.currentPassword = 'Enter your current password.'
        } else if (currentBytes < 8 || currentBytes > 72) {
            errors.currentPassword = 'Current password must be between 8 and 72 bytes.'
        }
        if (!passwordForm.newPassword) {
            errors.newPassword = 'Enter a new password.'
        } else if (newBytes < 8 || newBytes > 72) {
            errors.newPassword = 'New password must be between 8 and 72 bytes.'
        } else if (!complexityRegex.test(passwordForm.newPassword)) {
            errors.newPassword = 'Must include uppercase, lowercase, and at least one number.'
        } else if (passwordForm.newPassword === passwordForm.currentPassword) {
            errors.newPassword = 'New password must be different from your current password.'
        }
        if (passwordForm.confirmPassword !== passwordForm.newPassword) {
            errors.confirmPassword = 'Passwords do not match.'
        }

        if (Object.keys(errors).length > 0) {
            setPasswordErrors(errors)
            return
        }

        setPasswordErrors({})
        setIsSavingPassword(true)

        try {
            const res = await dispatch(
                changePassword({
                    currentPassword: passwordForm.currentPassword,
                    newPassword: passwordForm.newPassword,
                })
            ).unwrap()
            if (res?.sessionStale) return
            setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' })
            if (res?.sessionPersistenceFailed) {
                setStatusBanner({
                    type: 'warning',
                    message: res?.message
                        ? `${res.message} Your browser could not save the new session; please sign in again.`
                        : 'Password updated, but your browser could not save the new session. Please sign in again.',
                })
            } else {
                setStatusBanner({
                    type: 'success',
                    message: res?.message || 'Password updated successfully.',
                })
            }
        } catch (err) {
            if (!err?.isCanceled) {
                setStatusBanner({
                    type: 'error',
                    message: typeof err === 'string' ? err : 'Failed to update password.',
                })
            }
        } finally {
            setIsSavingPassword(false)
        }
    }

    const handleToggleNotification = (key, value) => {
        const next = {
            ...settings,
            notifications: {
                ...settings.notifications,
                [key]: value,
            },
        }
        persistSettings(next)
        setStatusBanner({ type: 'success', message: 'Notification preferences updated.' })
    }

    const handleSavePreferences = (e) => {
        e.preventDefault()
        persistSettings(settings)
        setStatusBanner({ type: 'success', message: 'Workspace preferences saved.' })
    }

    const handleResetDefaults = () => {
        persistSettings(DEFAULT_SETTINGS)
        setStatusBanner({ type: 'success', message: 'Settings reset to defaults.' })
    }

    const selectClasses =
        'h-10 w-full rounded-[6px] border border-[#dddddd] bg-white px-3 !text-sm text-[#181d26] outline-none transition hover:border-[#9297a0] focus:border-[#458fff] focus:ring-2 focus:ring-[#458fff]/20'

    return (
        <div className="mx-auto max-w-7xl space-y-6 pb-12 text-[#181d26]">
            {/* Page Header */}
            <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                    <h1 className="!text-lg sm:!text-xl font-semibold tracking-tight text-[#181d26]">
                        Settings
                    </h1>
                    <p className="mt-0.5 !text-xs text-[#41454d]">
                        Manage your account details, security, notifications, and workspace defaults.
                    </p>
                </div>
            </div>

            {/* Mobile / Tablet Horizontal Tabs */}
            <nav
                aria-label="Settings sections"
                className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:hidden"
            >
                {SECTIONS.map((section) => {
                    const Icon = section.icon
                    const active = activeSection === section.id
                    return (
                        <button
                            key={section.id}
                            type="button"
                            onClick={() => handleSectionChange(section.id)}
                            aria-current={active ? 'page' : undefined}
                            className={`inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-[8px] px-3 py-2 !text-xs font-medium transition-colors ${
                                active
                                    ? 'bg-[#181d26] text-white shadow-xs'
                                    : 'border border-[#dddddd] bg-white text-[#41454d] hover:bg-[#f8fafc] hover:text-[#181d26]'
                            }`}
                        >
                            <Icon size={14} strokeWidth={1.8} />
                            <span className="whitespace-nowrap">{section.label}</span>
                        </button>
                    )
                })}
            </nav>

            {/* Main Responsive Layout */}
            <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
                {/* Desktop Left Sub-Navigation */}
                <aside className="hidden lg:block lg:w-60 lg:shrink-0 lg:sticky lg:top-20">
                    <nav
                        aria-label="Settings navigation"
                        className="rounded-[12px] border border-[#dddddd] bg-[#f8fafc] p-2 space-y-1"
                    >
                        {SECTIONS.map((section) => {
                            const Icon = section.icon
                            const active = activeSection === section.id
                            return (
                                <button
                                    key={section.id}
                                    type="button"
                                    onClick={() => handleSectionChange(section.id)}
                                    aria-current={active ? 'page' : undefined}
                                    className={`flex w-full cursor-pointer items-start gap-2.5 rounded-[8px] px-3 py-2.5 text-left transition-colors ${
                                        active
                                            ? 'bg-[#181d26] text-white shadow-xs'
                                            : 'text-[#41454d] hover:bg-[#e0e2e6]/60 hover:text-[#181d26]'
                                    }`}
                                >
                                    <Icon
                                        size={16}
                                        strokeWidth={1.8}
                                        className={`mt-0.5 shrink-0 ${
                                            active ? 'text-white' : 'text-[#41454d]'
                                        }`}
                                    />
                                    <div className="min-w-0 flex-1">
                                        <p className="!text-xs font-medium leading-tight">
                                            {section.label}
                                        </p>
                                        <p
                                            className={`mt-0.5 truncate !text-[11px] ${
                                                active ? 'text-white/75' : 'text-[#9297a0]'
                                            }`}
                                        >
                                            {section.description}
                                        </p>
                                    </div>
                                </button>
                            )
                        })}
                    </nav>
                </aside>

                {/* Active Section Content */}
                <div className="min-w-0 flex-1 space-y-6">
                    <StatusBanner
                        status={statusBanner}
                        onDismiss={() => setStatusBanner(null)}
                    />

                    {/* PROFILE SECTION */}
                    {activeSection === 'profile' && (
                        <form onSubmit={handleSaveProfile}>
                            <SectionCard
                                title="Profile Information"
                                description="Update how your name and details appear across SyncHub."
                                footer={
                                    <>
                                        <Button
                                            type="button"
                                            variant="secondary"
                                            onClick={() => {
                                                setName(user?.name || '')
                                                setProfileErrors({})
                                            }}
                                        >
                                            Cancel
                                        </Button>
                                        <Button type="submit" isLoading={isSavingProfile}>
                                            Save Changes
                                        </Button>
                                    </>
                                }
                            >
                                <div className="space-y-6">
                                    {/* Avatar Summary Row */}
                                    <div className="flex flex-col gap-4 rounded-[10px] border border-[#dddddd] bg-[#f8fafc] p-4 sm:flex-row sm:items-center">
                                        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-[10px] border border-[#dddddd] bg-white !text-base font-semibold text-[#181d26]">
                                            {initials}
                                        </div>
                                        <div className="min-w-0 flex-1">
                                            <p className="truncate !text-sm font-semibold text-[#181d26]">
                                                {name || user?.name || 'User'}
                                            </p>
                                            <p className="truncate !text-xs text-[#41454d]">
                                                {user?.email || 'No email available'}
                                            </p>
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                        <FormField
                                            label="Full Name"
                                            name="name"
                                            value={name}
                                            onChange={(e) => {
                                                setName(e.target.value)
                                                if (profileErrors.name) setProfileErrors({})
                                            }}
                                            placeholder="Your full name"
                                            required
                                            error={profileErrors.name}
                                            icon={<User size={16} className="shrink-0 text-[#9297a0]" />}
                                        />

                                        <FormField
                                            label="Email Address"
                                            name="email"
                                            type="email"
                                            value={user?.email || ''}
                                            disabled
                                            hint="Your login email cannot be changed here."
                                            icon={<Mail size={16} className="shrink-0 text-[#9297a0]" />}
                                        />

                                        <FormField
                                            label="Role / Title"
                                            name="role"
                                            value={settings.role}
                                            onChange={(e) =>
                                                setSettings((prev) => ({
                                                    ...prev,
                                                    role: e.target.value,
                                                }))
                                            }
                                            placeholder="e.g. Product Designer, Developer"
                                            icon={<Briefcase size={16} className="shrink-0 text-[#9297a0]" />}
                                        />

                                        <div className="space-y-1.5 text-left">
                                            <label
                                                htmlFor="timezone"
                                                className="block !text-xs font-medium text-[#181d26]"
                                            >
                                                Timezone
                                            </label>
                                            <div className="relative flex items-center">
                                                <Globe
                                                    size={16}
                                                    className="pointer-events-none absolute left-3 text-[#9297a0]"
                                                />
                                                <select
                                                    id="timezone"
                                                    value={settings.timezone}
                                                    onChange={(e) =>
                                                        setSettings((prev) => ({
                                                            ...prev,
                                                            timezone: e.target.value,
                                                        }))
                                                    }
                                                    className={`${selectClasses} pl-9`}
                                                >
                                                    <option value="UTC">UTC (Coordinated Universal Time)</option>
                                                    <option value="America/New_York">Eastern Time (US & Canada)</option>
                                                    <option value="America/Los_Angeles">Pacific Time (US & Canada)</option>
                                                    <option value="Europe/London">London (GMT/BST)</option>
                                                    <option value="Asia/Karachi">Pakistan Standard Time (PKT)</option>
                                                    <option value="Asia/Tokyo">Tokyo (JST)</option>
                                                </select>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="space-y-1.5">
                                        <label
                                            htmlFor="bio"
                                            className="block !text-xs font-medium text-[#181d26]"
                                        >
                                            Short Bio
                                        </label>
                                        <textarea
                                            id="bio"
                                            rows={3}
                                            value={settings.bio}
                                            onChange={(e) =>
                                                setSettings((prev) => ({
                                                    ...prev,
                                                    bio: e.target.value,
                                                }))
                                            }
                                            placeholder="Share a brief note about what you work on..."
                                            className="w-full rounded-[6px] border border-[#dddddd] bg-white p-3 !text-sm text-[#181d26] placeholder:text-[#9297a0] outline-none transition hover:border-[#9297a0] focus:border-[#458fff] focus:ring-2 focus:ring-[#458fff]/20"
                                        />
                                    </div>
                                </div>
                            </SectionCard>
                        </form>
                    )}

                    {/* SECURITY SECTION */}
                    {activeSection === 'security' && (
                        <div className="space-y-6">
                            <form onSubmit={handleSavePassword}>
                                <SectionCard
                                    title="Change Password"
                                    description="Use a strong password of at least 8 characters."
                                    footer={
                                        <Button type="submit" isLoading={isSavingPassword}>
                                            Update Password
                                        </Button>
                                    }
                                >
                                    <div className="grid grid-cols-1 gap-4 sm:max-w-md">
                                        <FormField
                                            label="Current Password"
                                            name="currentPassword"
                                            isPassword
                                            value={passwordForm.currentPassword}
                                            onChange={(e) =>
                                                setPasswordForm((prev) => ({
                                                    ...prev,
                                                    currentPassword: e.target.value,
                                                }))
                                            }
                                            placeholder="Enter current password"
                                            error={passwordErrors.currentPassword}
                                            autoComplete="current-password"
                                        />

                                        <FormField
                                            label="New Password"
                                            name="newPassword"
                                            isPassword
                                            value={passwordForm.newPassword}
                                            onChange={(e) =>
                                                setPasswordForm((prev) => ({
                                                    ...prev,
                                                    newPassword: e.target.value,
                                                }))
                                            }
                                            placeholder="Minimum 8 characters"
                                            hint="Use 8–72 bytes with uppercase, lowercase, and a number."
                                            error={passwordErrors.newPassword}
                                            autoComplete="new-password"
                                        />

                                        <FormField
                                            label="Confirm New Password"
                                            name="confirmPassword"
                                            isPassword
                                            value={passwordForm.confirmPassword}
                                            onChange={(e) =>
                                                setPasswordForm((prev) => ({
                                                    ...prev,
                                                    confirmPassword: e.target.value,
                                                }))
                                            }
                                            placeholder="Re-enter new password"
                                            error={passwordErrors.confirmPassword}
                                            autoComplete="new-password"
                                        />
                                    </div>
                                </SectionCard>
                            </form>

                            <SectionCard
                                title="Active Session"
                                description="Manage the device currently signed in to your SyncHub account."
                            >
                                <div className="flex flex-col gap-3 rounded-[10px] border border-[#dddddd] bg-[#f8fafc] p-4 sm:flex-row sm:items-center sm:justify-between">
                                    <div className="flex items-center gap-3 min-w-0">
                                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[8px] border border-[#dddddd] bg-white text-[#181d26]">
                                            <Laptop size={16} />
                                        </div>
                                        <div className="min-w-0">
                                            <div className="flex items-center gap-2">
                                                <p className="truncate !text-xs font-semibold text-[#181d26]">
                                                    Current Browser Session
                                                </p>
                                                <span className="inline-flex items-center rounded-[4px] bg-[#39bf45]/15 px-1.5 py-0.5 !text-[10px] font-medium text-[#006400]">
                                                    Active
                                                </span>
                                            </div>
                                            <p className="mt-0.5 truncate !text-[11px] text-[#41454d]">
                                                Signed in as {user?.email || 'your account'}
                                            </p>
                                        </div>
                                    </div>

                                    <Button
                                        type="button"
                                        variant="secondary"
                                        icon={LogOut}
                                        onClick={() => setShowLogoutModal(true)}
                                        className="w-full sm:w-auto"
                                    >
                                        Sign Out
                                    </Button>
                                </div>
                            </SectionCard>
                        </div>
                    )}

                    {/* NOTIFICATIONS SECTION */}
                    {activeSection === 'notifications' && (
                        <SectionCard
                            title="Notification Preferences"
                            description="Choose which activity updates you want to receive in SyncHub."
                        >
                            <div className="divide-y divide-[#dddddd]">
                                {NOTIFICATION_ITEMS.map((item) => (
                                    <ToggleRow
                                        key={item.key}
                                        id={`notif-${item.key}`}
                                        title={item.title}
                                        description={item.description}
                                        checked={Boolean(settings.notifications[item.key])}
                                        onChange={(val) => handleToggleNotification(item.key, val)}
                                    />
                                ))}
                            </div>
                        </SectionCard>
                    )}

                    {/* PREFERENCES SECTION */}
                    {activeSection === 'preferences' && (
                        <form onSubmit={handleSavePreferences}>
                            <SectionCard
                                title="Workspace Preferences"
                                description="Customize default task behavior and display formatting."
                                footer={
                                    <>
                                        <Button
                                            type="button"
                                            variant="secondary"
                                            icon={RotateCcw}
                                            onClick={handleResetDefaults}
                                        >
                                            Reset Defaults
                                        </Button>
                                        <Button type="submit">Save Preferences</Button>
                                    </>
                                }
                            >
                                <div className="space-y-6">
                                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                        <div className="space-y-1.5">
                                            <label
                                                htmlFor="defaultPriority"
                                                className="block !text-xs font-medium text-[#181d26]"
                                            >
                                                Default Task Priority
                                            </label>
                                            <select
                                                id="defaultPriority"
                                                value={settings.preferences.defaultPriority}
                                                onChange={(e) =>
                                                    setSettings((prev) => ({
                                                        ...prev,
                                                        preferences: {
                                                            ...prev.preferences,
                                                            defaultPriority: e.target.value,
                                                        },
                                                    }))
                                                }
                                                className={selectClasses}
                                            >
                                                <option value="low">Low Priority</option>
                                                <option value="medium">Medium Priority</option>
                                                <option value="high">High Priority</option>
                                            </select>
                                        </div>

                                        <div className="space-y-1.5">
                                            <label
                                                htmlFor="landingPage"
                                                className="block !text-xs font-medium text-[#181d26]"
                                            >
                                                Default Landing Page
                                            </label>
                                            <select
                                                id="landingPage"
                                                value={settings.preferences.landingPage}
                                                onChange={(e) =>
                                                    setSettings((prev) => ({
                                                        ...prev,
                                                        preferences: {
                                                            ...prev.preferences,
                                                            landingPage: e.target.value,
                                                        },
                                                    }))
                                                }
                                                className={selectClasses}
                                            >
                                                <option value="/dashboard">Overview Dashboard</option>
                                                <option value="/tasks">My Tasks</option>
                                                <option value="/shared-tasks">Shared Tasks</option>
                                                <option value="/friends">Friends</option>
                                            </select>
                                        </div>

                                        <div className="space-y-1.5">
                                            <label
                                                htmlFor="dateFormat"
                                                className="block !text-xs font-medium text-[#181d26]"
                                            >
                                                Date Display Format
                                            </label>
                                            <select
                                                id="dateFormat"
                                                value={settings.preferences.dateFormat}
                                                onChange={(e) =>
                                                    setSettings((prev) => ({
                                                        ...prev,
                                                        preferences: {
                                                            ...prev.preferences,
                                                            dateFormat: e.target.value,
                                                        },
                                                    }))
                                                }
                                                className={selectClasses}
                                            >
                                                <option value="MMM d, yyyy">Oct 24, 2026</option>
                                                <option value="dd/MM/yyyy">24/10/2026</option>
                                                <option value="yyyy-MM-dd">2026-10-24</option>
                                            </select>
                                        </div>
                                    </div>

                                    <div className="border-t border-[#dddddd] pt-4">
                                        <ToggleRow
                                            id="compactMode"
                                            title="Compact task density"
                                            description="Reduce vertical spacing in task lists to show more items at once."
                                            checked={Boolean(settings.preferences.compactMode)}
                                            onChange={(val) =>
                                                setSettings((prev) => ({
                                                    ...prev,
                                                    preferences: {
                                                        ...prev.preferences,
                                                        compactMode: val,
                                                    },
                                                }))
                                            }
                                        />
                                    </div>
                                </div>
                            </SectionCard>
                        </form>
                    )}

                    {/* ACCOUNT SECTION */}
                    {activeSection === 'account' && (
                        <div className="space-y-6">
                            <SectionCard
                                title="Local Settings Data"
                                description="Reset locally stored SyncHub preferences on this browser."
                            >
                                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                                    <div className="min-w-0">
                                        <p className="!text-xs sm:!text-sm font-medium text-[#181d26]">
                                            Reset browser preferences
                                        </p>
                                        <p className="mt-0.5 !text-xs text-[#41454d]">
                                            Clears saved bio, timezone, notification toggles, and workspace defaults.
                                        </p>
                                    </div>
                                    <Button
                                        type="button"
                                        variant="secondary"
                                        icon={RotateCcw}
                                        onClick={handleResetDefaults}
                                        className="w-full sm:w-auto shrink-0"
                                    >
                                        Reset Local Data
                                    </Button>
                                </div>
                            </SectionCard>

                            <SectionCard
                                title="Sign Out"
                                description="End your current session on this device."
                                danger
                            >
                                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                                    <div className="min-w-0">
                                        <p className="!text-xs sm:!text-sm font-medium text-[#181d26]">
                                            Sign out of SyncHub
                                        </p>
                                        <p className="mt-0.5 !text-xs text-[#41454d]">
                                            You will need to sign in again to access your tasks, shared tasks, and friends.
                                        </p>
                                    </div>
                                    <Button
                                        type="button"
                                        variant="danger"
                                        icon={LogOut}
                                        onClick={() => setShowLogoutModal(true)}
                                        className="w-full sm:w-auto shrink-0"
                                    >
                                        Sign Out
                                    </Button>
                                </div>
                            </SectionCard>
                        </div>
                    )}
                </div>
            </div>

            <Logout open={showLogoutModal} onClose={() => setShowLogoutModal(false)} />
        </div>
    )
}
