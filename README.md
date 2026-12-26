# SyncHub Frontend

Modern React web application for **SyncHub**, a collaborative task management platform featuring real-time updates, Google OAuth, friend-based task sharing, and hardened authentication flows.

---

## Tech Stack

- **Framework:** React 19 + Vite 8
- **Routing:** React Router DOM 7
- **State Management:** Redux Toolkit + React Redux
- **HTTP Client:** Axios (`withCredentials: true` for `HttpOnly` cookie auth)
- **Real-time:** Socket.IO Client
- **Auth:** `@react-oauth/google` + email/password flows
- **Styling & Icons:** Tailwind CSS 4, `lucide-react`

---

## Project Structure

```text
src/
├── components/
│   ├── common/                 # BrandLogo, Button, FormField, GoogleSignInButton, SocketManager
│   ├── layout/                 # DashboardLayout, Header, Sidebar, NotificationDropdown
│   ├── friendComponents/       # Friend cards & connect modal
│   ├── sharedTaskComponents/   # Shared task cards & modals
│   └── taskComponents/         # Task dropdown, date picker, delete modal
├── features/
│   └── auth/                   # Login, Signup, ForgotPassword, ResetPassword, Logout
├── pages/
│   ├── dashboard/              # Overview dashboard
│   ├── task/                   # Personal task list, create, edit, view
│   ├── sharedTask/             # Collaborative shared tasks
│   ├── friends/                # Friends list & requests
│   ├── settings/               # Profile, security (change password), notifications, preferences
│   └── notFound/               # 404 page
├── routes/
│   ├── AppRoutes.jsx           # Route definitions
│   ├── ProtectedRoute.jsx      # Auth guard for app routes
│   └── PublicRoute.jsx         # Redirect guard for authenticated users
├── services/
│   ├── api.jsx                 # Configured Axios instance & 401 response interceptor
│   └── socket.js               # Socket.IO client setup
├── store/                      # Redux slices & API helpers (auth, tasks, friends, shared tasks, notifications)
└── utils/
```

---

## Getting Started

### Prerequisites

- Node.js 18+
- Running instance of `SyncHub-Backend`

### Installation

```bash
git clone <your-frontend-repo-url>
cd SyncHub-Frontend
npm install
cp .env.example .env
```

Configure `.env` (see [`.env.example`](.env.example)):

| Variable | Description |
|---|---|
| `BACKEND_API_BASE_URL` | Backend API base URL including `/api` (e.g., `http://localhost:5000/api`) |
| `VITE_GOOGLE_CLIENT_ID` | Google OAuth Client ID (must match backend `GOOGLE_CLIENT_ID`) |

### Scripts

```bash
# Start Vite dev server
npm run dev

# Build for production
npm run build

# Preview production build locally
npm run preview

# Run ESLint
npm run lint
```

---

## Key Features & Routes

### Public Routes
- `/login` — Email/password login + Google Sign-In + "Forgot password?" link
- `/signup` — Account registration with real-time validation
- `/forgot-password` — Request a 15-minute password reset link via email
- `/reset-password/:token` — Set a new password from an emailed reset link (accessible even with a stale session)

### Protected Routes
- `/dashboard` — Task summary and quick actions
- `/tasks` & `/tasks/:id` — Create, edit, view, and delete personal tasks
- `/shared-tasks` — Manage tasks shared with friends
- `/friends` & `/friend-requests` — Send, accept, reject, and cancel friend invitations
- `/settings` — Profile details, password change, notification toggles, and workspace preferences

---

## Authentication & Security Model

- **`HttpOnly` Cookie-Only Auth:** JWTs are never stored in `localStorage` or attached manually as `Authorization: Bearer` headers. All Axios requests use `withCredentials: true`, reducing XSS token-theft risk.
- **Smart `401` Interceptor:** Global `401` responses clear local UI session state and redirect to login, while skipping public auth endpoints (`/auth/signin`, `/auth/login`, `/auth/signup`, `/auth/google`). Wrong current passwords on `change-password` return `403` from the backend so the user stays signed in with an inline error.
- **Client-Side Password Validation:** Mirrors backend rules across Signup, Change Password, and Reset Password (8–72 UTF-8 bytes, uppercase, lowercase, and numeric character).
- **Safe Redirects:** Validates `location.state?.from?.pathname` is a relative single-slash path before redirecting after login.
- **Deployment Note:** Ensure `vercel.json` SPA rewrites are active so deep links like `/reset-password/:token` resolve cleanly on refresh.

---

## Deployment

When deploying (e.g., Vercel):
1. Set `BACKEND_API_BASE_URL` and `VITE_GOOGLE_CLIENT_ID` in the hosting environment variables.
2. Add your deployed frontend domain to `CLIENT_ORIGINS` and `FRONTEND_URL` in the backend environment variables.
3. Add your deployed domain to **Authorized JavaScript Origins** in Google Cloud Console for OAuth.
