import { configureStore } from '@reduxjs/toolkit'
import routeReducer from './slices/routeSlice'
import liveReducer from './slices/liveSlice'

export const store = configureStore({
  reducer: {
    route: routeReducer,
    live: liveReducer,
  },
})

export type RootState = ReturnType<typeof store.getState>
export type AppDispatch = typeof store.dispatch
