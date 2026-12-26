import axios from 'axios'

let storeRef = null

export const setStore = (store) => {
    storeRef = store
}

const api = axios.create({
    baseURL: import.meta.env.BACKEND_API_BASE_URL,
    withCredentials: true,
    headers: {
        'Content-Type': 'application/json',
    },
})

// Auth relies solely on HttpOnly cookies sent via withCredentials: true
// (no JWT read from localStorage to mitigate XSS token theft)

const PUBLIC_AUTH_PATHS = ['/auth/signin', '/auth/login', '/auth/signup', '/auth/google']

// Handle 401 Unauthorized responses globally & support AbortController
api.interceptors.response.use(
    (response) => response,
    (error) => {
        // If the request was explicitly canceled by AbortController, propagate clean cancellation
        if (axios.isCancel(error)) {
            return Promise.reject(error)
        }

        const requestUrl = error.config?.url || ''
        const isPublicAuthRequest = PUBLIC_AUTH_PATHS.some((path) => requestUrl.includes(path))

        if (error.response?.status === 401 && !isPublicAuthRequest) {
            localStorage.removeItem('user')
            if (storeRef) {
                storeRef.dispatch({ type: 'auth/logout' })
            }
        }
        return Promise.reject(error)
    }
)

export default api
