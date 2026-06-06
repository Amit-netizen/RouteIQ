import { createSlice, PayloadAction } from '@reduxjs/toolkit'
import type { PositionUpdate } from '@/types'

type SSEStatus = 'idle' | 'connecting' | 'streaming' | 'done' | 'error'

interface LiveState {
  currentRunId: string | null
  vehiclePositions: Record<string, PositionUpdate>
  sseStatus: SSEStatus
  progress: number
  currentSegment: number
}

const initialState: LiveState = {
  currentRunId: null,
  vehiclePositions: {},
  sseStatus: 'idle',
  progress: 0,
  currentSegment: 0,
}

export const liveSlice = createSlice({
  name: 'live',
  initialState,
  reducers: {
    startStream(state, action: PayloadAction<string>) {
      state.currentRunId = action.payload
      state.sseStatus = 'connecting'
      state.vehiclePositions = {}
      state.progress = 0
      state.currentSegment = 0
    },
    setStreamStatus(state, action: PayloadAction<SSEStatus>) {
      state.sseStatus = action.payload
    },
    updatePosition(state, action: PayloadAction<PositionUpdate>) {
      const update = action.payload
      state.vehiclePositions[update.vehicle_id] = update
      state.progress = update.progress
      state.currentSegment = update.segment
      state.sseStatus = 'streaming'
      if (update.done) {
        state.sseStatus = 'done'
      }
    },
    resetLive(state) {
      state.currentRunId = null
      state.vehiclePositions = {}
      state.sseStatus = 'idle'
      state.progress = 0
      state.currentSegment = 0
    },
  },
})

export const { startStream, setStreamStatus, updatePosition, resetLive } = liveSlice.actions
export default liveSlice.reducer
