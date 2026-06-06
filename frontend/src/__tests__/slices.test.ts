import routeReducer, {
  addWaypoint,
  removeWaypoint,
  updateWaypoint,
  setSelectedVehicle,
  setLoading,
  setError,
  setOptimizationResult,
  clearRoute,
} from '@/store/slices/routeSlice'

import liveReducer, {
  startStream,
  setStreamStatus,
  updatePosition,
  resetLive,
} from '@/store/slices/liveSlice'

// ─── routeSlice ────────────────────────────────────────────────────────────────

describe('routeSlice', () => {
  const initial = routeReducer(undefined, { type: '@@INIT' })

  it('starts empty', () => {
    expect(initial.waypoints).toHaveLength(0)
    expect(initial.selectedVehicleId).toBeNull()
    expect(initial.optimizationResult).toBeNull()
    expect(initial.loading).toBe(false)
    expect(initial.error).toBeNull()
  })

  it('addWaypoint appends a waypoint', () => {
    const wp = { name: 'Bengaluru', lat: 12.97, lng: 77.59 }
    const state = routeReducer(initial, addWaypoint(wp))
    expect(state.waypoints).toHaveLength(1)
    expect(state.waypoints[0]).toEqual(wp)
  })

  it('addWaypoint caps at 5 waypoints', () => {
    let state = initial
    for (let i = 0; i < 7; i++) {
      state = routeReducer(state, addWaypoint({ name: `City${i}`, lat: i, lng: i }))
    }
    expect(state.waypoints).toHaveLength(5)
  })

  it('removeWaypoint removes by index', () => {
    let state = routeReducer(initial, addWaypoint({ name: 'A', lat: 1, lng: 1 }))
    state = routeReducer(state, addWaypoint({ name: 'B', lat: 2, lng: 2 }))
    state = routeReducer(state, removeWaypoint(0))
    expect(state.waypoints).toHaveLength(1)
    expect(state.waypoints[0].name).toBe('B')
  })

  it('updateWaypoint replaces at index', () => {
    let state = routeReducer(initial, addWaypoint({ name: 'Old', lat: 1, lng: 1 }))
    state = routeReducer(state, updateWaypoint({ index: 0, waypoint: { name: 'New', lat: 99, lng: 99 } }))
    expect(state.waypoints[0].name).toBe('New')
    expect(state.waypoints[0].lat).toBe(99)
  })

  it('setSelectedVehicle sets vehicle id', () => {
    const state = routeReducer(initial, setSelectedVehicle('abc-123'))
    expect(state.selectedVehicleId).toBe('abc-123')
  })

  it('setSelectedVehicle accepts null', () => {
    let state = routeReducer(initial, setSelectedVehicle('abc-123'))
    state = routeReducer(state, setSelectedVehicle(null))
    expect(state.selectedVehicleId).toBeNull()
  })

  it('setLoading sets loading flag', () => {
    const state = routeReducer(initial, setLoading(true))
    expect(state.loading).toBe(true)
  })

  it('setError sets error message', () => {
    const state = routeReducer(initial, setError('network failure'))
    expect(state.error).toBe('network failure')
  })

  it('setOptimizationResult stores result and clears loading/error', () => {
    let state = routeReducer(initial, setLoading(true))
    state = routeReducer(state, setError('old error'))
    const result = {
      run_id: 'r1', route_id: 'rt1',
      order: [], segments: [],
      total_cost: 500, total_toll: 200, total_fuel: 300, total_dist_km: 150,
    }
    state = routeReducer(state, setOptimizationResult(result))
    expect(state.optimizationResult).toEqual(result)
    expect(state.loading).toBe(false)
    expect(state.error).toBeNull()
  })

  it('clearRoute resets all fields', () => {
    let state = routeReducer(initial, addWaypoint({ name: 'X', lat: 1, lng: 1 }))
    state = routeReducer(state, setSelectedVehicle('vehicle-1'))
    state = routeReducer(state, clearRoute())
    expect(state.waypoints).toHaveLength(0)
    expect(state.selectedVehicleId).toBeNull()
    expect(state.optimizationResult).toBeNull()
  })
})

// ─── liveSlice ─────────────────────────────────────────────────────────────────

describe('liveSlice', () => {
  const initial = liveReducer(undefined, { type: '@@INIT' })

  it('starts idle', () => {
    expect(initial.sseStatus).toBe('idle')
    expect(initial.currentRunId).toBeNull()
    expect(initial.progress).toBe(0)
  })

  it('startStream sets run id and connecting status', () => {
    const state = liveReducer(initial, startStream('run-abc'))
    expect(state.currentRunId).toBe('run-abc')
    expect(state.sseStatus).toBe('connecting')
    expect(state.vehiclePositions).toEqual({})
  })

  it('updatePosition stores position and sets streaming', () => {
    let state = liveReducer(initial, startStream('run-1'))
    const pos = { vehicle_id: 'v1', lat: 12.97, lng: 77.59, progress: 0.25, segment: 0, done: false }
    state = liveReducer(state, updatePosition(pos))
    expect(state.vehiclePositions['v1']).toEqual(pos)
    expect(state.sseStatus).toBe('streaming')
    expect(state.progress).toBe(0.25)
    expect(state.currentSegment).toBe(0)
  })

  it('updatePosition with done=true sets status to done', () => {
    let state = liveReducer(initial, startStream('run-1'))
    const pos = { vehicle_id: 'v1', lat: 12.97, lng: 77.59, progress: 1.0, segment: 2, done: true }
    state = liveReducer(state, updatePosition(pos))
    expect(state.sseStatus).toBe('done')
  })

  it('setStreamStatus changes status', () => {
    let state = liveReducer(initial, setStreamStatus('error'))
    expect(state.sseStatus).toBe('error')
  })

  it('resetLive clears all state', () => {
    let state = liveReducer(initial, startStream('run-1'))
    state = liveReducer(state, updatePosition({ vehicle_id: 'v1', lat: 1, lng: 1, progress: 0.5, segment: 1, done: false }))
    state = liveReducer(state, resetLive())
    expect(state.currentRunId).toBeNull()
    expect(state.sseStatus).toBe('idle')
    expect(state.vehiclePositions).toEqual({})
    expect(state.progress).toBe(0)
  })
})
