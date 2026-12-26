import { useState, useRef } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useSelector } from 'react-redux'
import {
    ArrowLeft,
    LayoutDashboard,
    LogIn,
} from 'lucide-react'

import BrandLogo from '../../components/common/BrandLogo'
import Button from '../../components/common/Button'

const AUTH_ROUTES = [
    { label: 'Overview', path: '/dashboard' },
    { label: 'My Tasks', path: '/tasks' },
    { label: 'Shared Tasks', path: '/shared-tasks' },
    { label: 'Friends', path: '/friends' },
    { label: 'Friend Requests', path: '/friend-requests' },
    { label: 'Settings', path: '/settings' },
]

const GUEST_ROUTES = [
    { label: 'Sign In', path: '/login' },
    { label: 'Create Account', path: '/signup' },
]

export default function NotFoundPage() {
    const navigate = useNavigate()
    const location = useLocation()
    const isAuthenticated = useSelector((state) => state.auth.isAuthenticated)

    const [parallax, setParallax] = useState({ x: 0, y: 0 })
    const heroRef = useRef(null)

    const availableRoutes = isAuthenticated ? AUTH_ROUTES : GUEST_ROUTES
    const primaryPath = isAuthenticated ? '/dashboard' : '/login'
    const primaryLabel = isAuthenticated ? 'Go to Dashboard' : 'Go to Login'
    const PrimaryIcon = isAuthenticated ? LayoutDashboard : LogIn

    const handleMouseMove = (e) => {
        const rect = heroRef.current?.getBoundingClientRect()
        if (!rect) return
        const x = ((e.clientX - rect.left) / rect.width - 0.5) * 2
        const y = ((e.clientY - rect.top) / rect.height - 0.5) * 2
        setParallax({ x, y })
    }

    const handleMouseLeave = () => {
        setParallax({ x: 0, y: 0 })
    }

    const handleGoBack = () => {
        if (window.history.state?.idx > 0) {
            navigate(-1)
        } else {
            navigate(primaryPath, { replace: true })
        }
    }

    return (
        <main className="min-h-screen w-full bg-[#f8fafc] text-[#181d26]">
            {/* Full-Screen GitHub-style 404 Hero Section */}
            <section
                ref={heroRef}
                onMouseMove={handleMouseMove}
                onMouseLeave={handleMouseLeave}
                aria-label="404 Page Not Found"
                className="relative flex min-h-screen w-full flex-col justify-between overflow-hidden bg-[#f8fafc]"
                style={{
                    backgroundImage:
                        'radial-gradient(#dddddd 1px, transparent 1px)',
                    backgroundSize: '20px 20px',
                }}
            >
                {/* Soft top-to-bottom fade so grid dissolves cleanly into horizon */}
                <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-gradient-to-b from-white/75 via-[#f8fafc]/45 to-[#e0e2e6]/55"
                />

                {/* Top Brand Logo */}
                <header className="relative z-10 flex w-full items-center justify-between px-4 py-4 sm:px-6 sm:py-5">
                    <BrandLogo size="sm" onClick={() => navigate('/')} />
                </header>

                {/* Centered Copy + Actions (Top) + 404 Scene (Below) */}
                <div className="relative z-10 mx-auto flex w-full max-w-5xl flex-1 flex-col items-center justify-center px-4 py-6">
                    {/* Copy + Missing Path + Actions */}
                    <div className="mx-auto mb-6 flex w-full max-w-[540px] flex-col items-center text-center sm:mb-8">
                        <h1 className="!text-xl font-semibold tracking-tight text-[#181d26] sm:!text-2xl">
                            This isn&apos;t the page you&apos;re looking for.
                        </h1>

                        <p className="mt-2 !text-xs leading-relaxed text-[#41454d] sm:!text-sm">
                            The requested URL doesn&apos;t exist in your SyncHub workspace, or it may have been moved.
                        </p>

                        {/* Attempted Path Chip */}
                        {location.pathname && (
                            <div className="mt-3.5 inline-flex max-w-full items-center gap-1.5 rounded-[6px] border border-[#dddddd] bg-white px-2.5 py-1 shadow-xs">
                                <span className="shrink-0 rounded-[3px] bg-[#aa2d00]/10 px-1.5 py-0.5 !text-[10px] font-semibold uppercase tracking-wide text-[#aa2d00]">
                                    Missing
                                </span>
                                <code className="truncate font-mono !text-[11px] text-[#41454d]">
                                    {location.pathname}
                                </code>
                            </div>
                        )}

                        {/* Primary & Back Actions */}
                        <div className="mt-6 flex w-full flex-col-reverse gap-2.5 sm:w-auto sm:flex-row sm:justify-center">
                            <Button
                                type="button"
                                variant="secondary"
                                icon={ArrowLeft}
                                onClick={handleGoBack}
                                className="w-full sm:w-auto"
                            >
                                Go Back
                            </Button>
                            <Button
                                type="button"
                                variant="primary"
                                icon={PrimaryIcon}
                                onClick={() => navigate(primaryPath)}
                                className="w-full sm:w-auto"
                            >
                                {primaryLabel}
                            </Button>
                        </div>
                    </div>

                    {/* Layered Parallax Illustration (SyncHub geometric 404 scene) */}
                    <div className="relative w-full max-w-[680px] select-none">
                        <svg
                            viewBox="0 0 680 260"
                            fill="none"
                            xmlns="http://www.w3.org/2000/svg"
                            className="h-auto w-full"
                            role="img"
                            aria-label="Disconnected workspace cards representing error 404"
                        >
                            {/* Back Horizon Layer */}
                            <g
                                className="motion-safe:transition-transform motion-safe:duration-300 motion-safe:ease-out"
                                style={{
                                    transform: `translate3d(${parallax.x * -6}px, ${parallax.y * -2}px, 0)`,
                                }}
                            >
                                <path
                                    d="M-20 220 Q120 178 270 210 T560 198 T710 216 L710 270 L-20 270 Z"
                                    fill="#e0e2e6"
                                    fillOpacity="0.55"
                                />
                                <path
                                    d="M-20 232 Q180 202 360 224 T710 214 L710 270 L-20 270 Z"
                                    fill="#e0e2e6"
                                    fillOpacity="0.8"
                                />
                            </g>

                            {/* Dashed Broken Sync Connectors */}
                            <g
                                className="motion-safe:transition-transform motion-safe:duration-300 motion-safe:ease-out"
                                style={{
                                    transform: `translate3d(${parallax.x * -4}px, ${parallax.y * -3}px, 0)`,
                                }}
                            >
                                <path
                                    d="M188 122 C226 88, 250 88, 272 96"
                                    stroke="#9297a0"
                                    strokeWidth="1.5"
                                    strokeDasharray="5 5"
                                    strokeLinecap="round"
                                />
                                <path
                                    d="M408 156 C444 166, 474 152, 496 132"
                                    stroke="#9297a0"
                                    strokeWidth="1.5"
                                    strokeDasharray="5 5"
                                    strokeLinecap="round"
                                />
                                {/* Small coral pin marking broken link */}
                                <circle cx="242" cy="94" r="4" fill="#aa2d00" />
                                <circle cx="242" cy="94" r="8" fill="#aa2d00" fillOpacity="0.14" />
                                {/* Small blue sync dot */}
                                <circle cx="456" cy="156" r="3.5" fill="#458fff" />
                                <circle cx="456" cy="156" r="7" fill="#458fff" fillOpacity="0.15" />
                            </g>

                            {/* Ground Shadows */}
                            <g
                                className="motion-safe:transition-transform motion-safe:duration-300 motion-safe:ease-out"
                                style={{
                                    transform: `translate3d(${parallax.x * 2}px, 0, 0)`,
                                }}
                            >
                                <ellipse cx="136" cy="224" rx="54" ry="8" fill="#181d26" fillOpacity="0.08" />
                                <ellipse cx="340" cy="228" rx="112" ry="11" fill="#181d26" fillOpacity="0.1" />
                                <ellipse cx="546" cy="222" rx="52" ry="8" fill="#181d26" fillOpacity="0.08" />
                            </g>

                            {/* Left Floating Task Card */}
                            <g
                                className="motion-safe:transition-transform motion-safe:duration-200 motion-safe:ease-out"
                                style={{
                                    transform: `translate3d(${parallax.x * 10}px, ${parallax.y * 6}px, 0)`,
                                }}
                            >
                                <g transform="translate(82, 86) rotate(-7)">
                                    <rect
                                        width="106"
                                        height="76"
                                        rx="10"
                                        fill="#ffffff"
                                        stroke="#dddddd"
                                        strokeWidth="1.5"
                                    />
                                    <rect x="12" y="14" width="16" height="16" rx="4" fill="#f8fafc" stroke="#dddddd" />
                                    <path d="M16 22l3 3 5-6" stroke="#181d26" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                                    <rect x="35" y="16" width="52" height="5" rx="2.5" fill="#181d26" fillOpacity="0.8" />
                                    <rect x="35" y="25" width="34" height="4" rx="2" fill="#9297a0" fillOpacity="0.5" />
                                    <line x1="12" y1="42" x2="94" y2="42" stroke="#e0e2e6" />
                                    <rect x="12" y="51" width="44" height="5" rx="2.5" fill="#9297a0" fillOpacity="0.45" />
                                    <rect x="64" y="49" width="30" height="12" rx="4" fill="#aa2d00" fillOpacity="0.1" />
                                    <rect x="70" y="53.5" width="18" height="3" rx="1.5" fill="#aa2d00" fillOpacity="0.8" />
                                </g>
                            </g>

                            {/* Right Floating Profile / Link Card */}
                            <g
                                className="motion-safe:transition-transform motion-safe:duration-200 motion-safe:ease-out"
                                style={{
                                    transform: `translate3d(${parallax.x * 12}px, ${parallax.y * 8}px, 0)`,
                                }}
                            >
                                <g transform="translate(490, 82) rotate(7)">
                                    <rect
                                        width="104"
                                        height="76"
                                        rx="10"
                                        fill="#ffffff"
                                        stroke="#dddddd"
                                        strokeWidth="1.5"
                                    />
                                    <circle cx="24" cy="24" r="11" fill="#181d26" />
                                    <text
                                        x="24"
                                        y="28"
                                        textAnchor="middle"
                                        fill="#ffffff"
                                        fontSize="10"
                                        fontWeight="600"
                                        fontFamily="system-ui, -apple-system, sans-serif"
                                    >
                                        ?
                                    </text>
                                    <rect x="42" y="17" width="46" height="5" rx="2.5" fill="#181d26" fillOpacity="0.75" />
                                    <rect x="42" y="26" width="30" height="4" rx="2" fill="#9297a0" fillOpacity="0.5" />
                                    <rect x="13" y="47" width="78" height="16" rx="5" fill="#f8fafc" stroke="#dddddd" />
                                    <rect x="21" y="53" width="42" height="4" rx="2" fill="#9297a0" fillOpacity="0.6" />
                                    <circle cx="80" cy="55" r="2.5" fill="#39bf45" fillOpacity="0.8" />
                                </g>
                            </g>

                            {/* Center Hero 404 Typography Layer */}
                            <g
                                className="motion-safe:transition-transform motion-safe:duration-200 motion-safe:ease-out"
                                style={{
                                    transform: `translate3d(${parallax.x * 18}px, ${parallax.y * 10}px, 0)`,
                                }}
                            >
                                {/* Subtle card frame behind 404 */}
                                <rect
                                    x="218"
                                    y="58"
                                    width="244"
                                    height="136"
                                    rx="16"
                                    fill="#ffffff"
                                    stroke="#dddddd"
                                    strokeWidth="1.5"
                                />
                                {/* Minimal window dots (workspace nod) */}
                                <circle cx="238" cy="76" r="3" fill="#dddddd" />
                                <circle cx="250" cy="76" r="3" fill="#dddddd" />
                                <circle cx="262" cy="76" r="3" fill="#dddddd" />
                                <line x1="218" y1="88" x2="462" y2="88" stroke="#e0e2e6" strokeWidth="1.2" />

                                <text
                                    x="340"
                                    y="162"
                                    textAnchor="middle"
                                    fill="#181d26"
                                    fontSize="82"
                                    fontWeight="800"
                                    letterSpacing="-3"
                                    fontFamily="system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif"
                                >
                                    404
                                </text>
                            </g>

                            {/* Small Foreground Floating Accents */}
                            <g
                                className="motion-safe:transition-transform motion-safe:duration-150 motion-safe:ease-out"
                                style={{
                                    transform: `translate3d(${parallax.x * 24}px, ${parallax.y * 12}px, 0)`,
                                }}
                            >
                                <rect x="196" y="182" width="12" height="12" rx="3" fill="#f8fafc" stroke="#9297a0" strokeWidth="1.2" transform="rotate(14 196 182)" />
                                <rect x="466" y="60" width="10" height="10" rx="2.5" fill="#181d26" fillOpacity="0.12" transform="rotate(-18 466 60)" />
                                <circle cx="288" cy="40" r="3" fill="#9297a0" fillOpacity="0.45" />
                                <circle cx="408" cy="212" r="2.5" fill="#181d26" fillOpacity="0.2" />
                            </g>
                        </svg>
                    </div>
                </div>

                {/* Classic GitHub-style footer links + minimal centered mark */}
                <footer className="relative z-10 flex flex-col items-center gap-4 px-4 pb-6 pt-2 text-center">
                    <nav
                        aria-label="Helpful links"
                        className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1.5 !text-xs text-[#41454d]"
                    >
                        {availableRoutes.map((route, idx) => (
                            <span key={route.path} className="inline-flex items-center gap-2">
                                {idx > 0 && (
                                    <span aria-hidden="true" className="text-[#9297a0]/60">
                                        &bull;
                                    </span>
                                )}
                                <Link
                                    to={route.path}
                                    className="transition-colors hover:text-[#181d26] hover:underline underline-offset-4"
                                >
                                    {route.label}
                                </Link>
                            </span>
                        ))}
                    </nav>

                    <div className="opacity-45 transition-opacity hover:opacity-100">
                        <BrandLogo
                            size="sm"
                            showText={false}
                            onClick={() => navigate('/')}
                        />
                    </div>
                </footer>
            </section>
        </main>
    )
}
