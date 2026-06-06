import { createSlice, PayloadAction } from '@reduxjs/toolkit'
import type { Waypoint, OptimizeResponse, RouteSegment } from '@/types'

interface RouteState {
  waypoints: Waypoint[]
  selectedVehicleId: string | null
  optimizationResult: OptimizeResponse | null
  loading: boolean
  error: string | null
}

const initialState: RouteState = {
  waypoints: [],
  selectedVehicleId: null,
  optimizationResult: null,
  loading: false,
  error: null,
}

export const routeSlice = createSlice({
  name: 'route',
  initialState,
  reducers: {
    addWaypoint(state, action: PayloadAction<Waypoint>) {
      if (state.waypoints.length < 5) {
        state.waypoints.push(action.payload)
      }
    },
    removeWaypoint(state, action: PayloadAction<number>) {
      state.waypoints.splice(action.payload, 1)
    },
    updateWaypoint(state, action: PayloadAction<{ index: number; waypoint: Waypoint }>) {
      state.waypoints[action.payload.index] = action.payload.waypoint
    },
    setWaypoints(state, action: PayloadAction<Waypoint[]>) {
      state.waypoints = action.payload
    },
    setSelectedVehicle(state, action: PayloadAction<string | null>) {
      state.selectedVehicleId = action.payload
    },
    setLoading(state, action: PayloadAction<boolean>) {
      state.loading = action.payload
    },
    setError(state, action: PayloadAction<string | null>) {
      state.error = action.payload
    },
    setOptimizationResult(state, action: PayloadAction<OptimizeResponse | null>) {
      state.optimizationResult = action.payload
      state.loading = false
      state.error = null
    },
    clearRoute(state) {
      state.waypoints = []
      state.selectedVehicleId = null
      state.optimizationResult = null
      state.loading = false
      state.error = null
    },
  },
})

export const {
  addWaypoint,
  removeWaypoint,
  updateWaypoint,
  setWaypoints,
  setSelectedVehicle,
  setLoading,
  setError,
  setOptimizationResult,
  clearRoute,
} = routeSlice.actions

export default routeSlice.reducer
