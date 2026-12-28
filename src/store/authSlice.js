import { createSlice, createAsyncThunk } from '@reduxjs/toolkit'

import { signupAPI, loginAPI, googleLoginAPI, logoutAPI, changePasswordAPI } from './authAPI'

// Get saved user from LocalStorage
const getSavedUser = () => {
    try {
        const saved = localStorage.getItem('user')
        return saved ? JSON.parse(saved) : null
    } catch {
        return null
    }
}

const savedUser = getSavedUser()

// Monotonic counter incremented on logout and accepted login transitions so
// in-flight password-change responses cannot overwrite ended or newer sessions.
let sessionVersion = 0

const removeStoredKey = (key) => {
    try {
        localStorage.removeItem(key)
    } catch {
        // Ignore storage access errors
    }
}

const persistAuthToken = (token) => {
    if (!token) {
        removeStoredKey('token')
        return { sessionUpdated: false, sessionPersistenceFailed: false }
    }

    try {
        localStorage.setItem('token', token)
        return { sessionUpdated: true, sessionPersistenceFailed: false }
    } catch {
        removeStoredKey('token')
        return { sessionUpdated: false, sessionPersistenceFailed: true }
    }
}

const persistLoginSession = (user, response) => {
    sessionVersion += 1
    try {
        localStorage.setItem('user', JSON.stringify(user))
    } catch {
        // Keep Redux session valid even if browser storage is full or unavailable
    }

    const { sessionUpdated, sessionPersistenceFailed } = persistAuthToken(response?.token)
    const data = response && typeof response === 'object' ? response : {}

    return {
        ...data,
        sessionUpdated,
        sessionPersistenceFailed,
    }
}

const initialState = {
    user: savedUser,
    isAuthenticated: Boolean(savedUser),
    credentialVersion: 0,
    sessionPersistenceFailed: false,

    isCheckingAuth: false,
    isLoading: false,
    isLoggingOut: false,

    error: null,
    signupMessage: null,
}

// SIGNUP
export const signupUser = createAsyncThunk(
    'auth/signup',
    async (userData, { rejectWithValue, signal }) => {
        try {
            return await signupAPI(userData, { signal })
        } catch (error) {
            if (error?.name === 'CanceledError' || error?.code === 'ERR_CANCELED') {
                return rejectWithValue({ isCanceled: true })
            }
            return rejectWithValue(
                error.response?.data?.message ||
                'Registration failed. Please try again.'
            )
        }
    }
)

// NORMAL LOGIN
export const loginUser = createAsyncThunk(
    'auth/login',
    async (credentials, { rejectWithValue, signal }) => {
        try {
            const response = await loginAPI(credentials, { signal })

            const user = response?.user || response

            if (!user?.name || !user?.email) {
                return rejectWithValue(
                    'Login response does not contain valid user information.'
                )
            }

            return persistLoginSession(user, response)

        } catch (error) {
            if (error?.name === 'CanceledError' || error?.code === 'ERR_CANCELED') {
                return rejectWithValue({ isCanceled: true })
            }
            return rejectWithValue(
                error.response?.data?.message ||
                'Invalid email or password.'
            )
        }
    }
)

// GOOGLE LOGIN
export const googleLoginUser = createAsyncThunk(
    'auth/googleLogin',
    async (credential, { rejectWithValue, signal }) => {
        try {
            const response = await googleLoginAPI(credential, { signal })

            const user = response?.user || response

            if (!user?.name || !user?.email) {
                return rejectWithValue(
                    'Google login response does not contain valid user information.'
                )
            }

            return persistLoginSession(user, response)

        } catch (error) {
            if (error?.name === 'CanceledError' || error?.code === 'ERR_CANCELED') {
                return rejectWithValue({ isCanceled: true })
            }
            return rejectWithValue(
                error.response?.data?.message ||
                'Google login failed. Please try again.'
            )
        }
    }
)

// LOGOUT
export const logoutUser = createAsyncThunk(
    'auth/logout',
    async (_, { rejectWithValue, signal }) => {
        sessionVersion += 1
        try {
            return await logoutAPI({ signal })
        } catch (error) {
            if (error?.name === 'CanceledError' || error?.code === 'ERR_CANCELED') {
                return rejectWithValue({ isCanceled: true })
            }
            return rejectWithValue(
                error.response?.data?.message ||
                'Logout failed. Please try again.'
            )
        } finally {
            removeStoredKey('user')
            removeStoredKey('token')
        }
    }
)

// CHANGE PASSWORD
export const changePassword = createAsyncThunk(
    'auth/changePassword',
    async ({ currentPassword, newPassword }, { getState, rejectWithValue, signal }) => {
        const requestSessionVersion = sessionVersion
        try {
            const response = await changePasswordAPI({ currentPassword, newPassword }, { signal })
            const data = response && typeof response === 'object' ? response : {}
            const isCurrentSession =
                requestSessionVersion === sessionVersion &&
                !signal.aborted &&
                Boolean(getState().auth.isAuthenticated)

            if (!isCurrentSession) {
                return {
                    ...data,
                    sessionUpdated: false,
                    sessionPersistenceFailed: false,
                    sessionStale: true,
                }
            }

            const { sessionUpdated, sessionPersistenceFailed } = data.token
                ? persistAuthToken(data.token)
                : { sessionUpdated: false, sessionPersistenceFailed: false }

            return {
                ...data,
                sessionUpdated,
                sessionPersistenceFailed,
                sessionStale: false,
            }
        } catch (error) {
            if (error?.name === 'CanceledError' || error?.code === 'ERR_CANCELED') {
                return rejectWithValue({ isCanceled: true })
            }
            return rejectWithValue(
                error.response?.data?.message ||
                'Failed to update password. Please try again.'
            )
        }
    }
)

const authSlice = createSlice({
    name: 'auth',
    initialState,

    reducers: {
        clearError: (state) => {
            state.error = null
        },

        clearSignupMessage: (state) => {
            state.signupMessage = null
        },

        updateUserProfile: (state, action) => {
            if (state.user) {
                state.user = { ...state.user, ...action.payload }
                localStorage.setItem('user', JSON.stringify(state.user))
            }
        },

        logout: (state) => {
            sessionVersion += 1
            state.user = null
            state.isAuthenticated = false
            state.credentialVersion += 1
            state.sessionPersistenceFailed = false
            state.isLoggingOut = false
            state.error = null
            state.signupMessage = null

            removeStoredKey('user')
            removeStoredKey('token')
        },
    },

    extraReducers: (builder) => {
        builder

            // SIGNUP
            .addCase(signupUser.pending, (state) => {
                state.isLoading = true
                state.error = null
                state.signupMessage = null
            })

            .addCase(signupUser.fulfilled, (state, action) => {
                state.isLoading = false
                state.signupMessage =
                    action.payload?.message ||
                    'Account created successfully!'
                state.error = null
            })

            .addCase(signupUser.rejected, (state, action) => {
                state.isLoading = false
                if (!action.payload?.isCanceled && !action.meta?.aborted) {
                    state.error = action.payload
                }
            })

            // LOGIN
            .addCase(loginUser.pending, (state) => {
                state.isLoading = true
                state.sessionPersistenceFailed = false
                state.error = null
            })

            .addCase(loginUser.fulfilled, (state, action) => {
                state.isLoading = false
                state.user = action.payload?.user || action.payload
                state.isAuthenticated = true
                state.credentialVersion += 1
                state.sessionPersistenceFailed = Boolean(action.payload?.sessionPersistenceFailed)
                state.error = null
            })

            .addCase(loginUser.rejected, (state, action) => {
                state.isLoading = false
                if (!action.payload?.isCanceled && !action.meta?.aborted) {
                    state.error = action.payload
                }
            })

            // GOOGLE LOGIN
            .addCase(googleLoginUser.pending, (state) => {
                state.isLoading = true
                state.sessionPersistenceFailed = false
                state.error = null
            })

            .addCase(googleLoginUser.fulfilled, (state, action) => {
                state.isLoading = false
                state.user = action.payload?.user || action.payload
                state.isAuthenticated = true
                state.credentialVersion += 1
                state.sessionPersistenceFailed = Boolean(action.payload?.sessionPersistenceFailed)
                state.error = null
            })

            .addCase(googleLoginUser.rejected, (state, action) => {
                state.isLoading = false
                if (!action.payload?.isCanceled && !action.meta?.aborted) {
                    state.error = action.payload
                }
            })

            // LOGOUT
            .addCase(logoutUser.pending, (state) => {
                state.isLoggingOut = true
                state.error = null
            })

            .addCase(logoutUser.fulfilled, (state) => {
                state.isLoggingOut = false
                state.user = null
                state.isAuthenticated = false
                state.credentialVersion += 1
                state.sessionPersistenceFailed = false
                state.error = null
                state.signupMessage = null
            })

            .addCase(logoutUser.rejected, (state, action) => {
                state.isLoggingOut = false
                state.user = null
                state.isAuthenticated = false
                state.credentialVersion += 1
                state.sessionPersistenceFailed = false
                if (!action.payload?.isCanceled && !action.meta?.aborted) {
                    state.error = action.payload
                }
                state.signupMessage = null
            })

            // CHANGE PASSWORD
            .addCase(changePassword.fulfilled, (state, action) => {
                if (action.payload?.sessionUpdated) {
                    state.credentialVersion += 1
                    state.sessionPersistenceFailed = false
                } else if (action.payload?.sessionPersistenceFailed) {
                    state.credentialVersion += 1
                    state.sessionPersistenceFailed = true
                }
            })
    },
})

export const {
    clearError,
    clearSignupMessage,
    updateUserProfile,
    logout,
} = authSlice.actions

export default authSlice.reducer