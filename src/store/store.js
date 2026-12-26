import { configureStore } from '@reduxjs/toolkit'
import authReducer from './authSlice'
import taskReducer from './taskSlice'
import friendReducer from './friendSlice'
import sharedTaskReducer from './sharedTaskSlice'
import notificationReducer from './notificationSlice'
import { setStore } from '../services/api'

export const store = configureStore({
    reducer: {
        auth: authReducer,
        tasks: taskReducer,
        friends: friendReducer,
        sharedTasks: sharedTaskReducer,
        notifications: notificationReducer,
    },
})

// Inject store into api interceptor to handle 401 logout
setStore(store)