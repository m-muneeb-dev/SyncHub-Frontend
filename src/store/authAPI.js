// src/store/authAPI.js

import api from '../services/api'

// Signup API
export const signupAPI = async (userData, options = {}) => {
    const { data } = await api.post('/auth/signup', userData, { signal: options.signal })
    return data
}

// Email and Password Login API
export const loginAPI = async (credentials, options = {}) => {
    const { data } = await api.post('/auth/signin', credentials, { signal: options.signal })
    return data
}

// Google Login API
export const googleLoginAPI = async (credential, options = {}) => {
    const { data } = await api.post('/auth/google', { credential }, { signal: options.signal })
    return data
}

// Logout API
export const logoutAPI = async (options = {}) => {
    const { data } = await api.post('/auth/logout', {}, { signal: options.signal })
    return data
}

// Change Password API
export const changePasswordAPI = async (passwords, options = {}) => {
    const { data } = await api.patch('/auth/change-password', passwords, { signal: options.signal })
    return data
}

// Forgot Password API
export const forgotPasswordAPI = async (email, options = {}) => {
    const { data } = await api.post('/auth/forgot-password', { email }, { signal: options.signal })
    return data
}

// Reset Password API
export const resetPasswordAPI = async (token, passwords, options = {}) => {
    const { data } = await api.post(`/auth/reset-password/${token}`, passwords, { signal: options.signal })
    return data
}