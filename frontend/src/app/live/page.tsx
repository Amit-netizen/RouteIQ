'use client'

import { useEffect, useRef, Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import dynamic from 'next/dynamic'
import Navbar from '@/components/Navbar'
import withAuth from '@/components/withAuth'
import { useAppDispatch, useAppSelector } from '@/store/hooks'
import { startStream, updatePosition, setStreamStatus, resetLive } from '@/store/slices/liveSlice'
import { createSSEConnection } from '@/lib/api'

const RouteMap = dynamic(() => import('@/components/RouteMap'), { ssr: false })

function LiveContent() {
  const dispatch = useAppDispatch()
  const params = useSearchParams()
  const runId = params.get('run_id')
  const { sseStatus, vehiclePositions, progress, currentSegment } = useAppSelector(s => s.live)
  const { optimizationResult } = useAppSelector(s => s.route)

  const esRef = useRef<EventSource | null>(null)

  useEffect(() => {
    if (!runId) return

    dispatch(startStream(runId))
    dispatch(setStreamStatus('connecting'))

    const es = createSSEConnection(
      runId,
      (pos) => {
        dispatch(updatePosition(pos))
      },
      () => {
        dispatch(setStreamStatus('done'))
      },
      () => {
        dispatch(setStreamStatus('error'))
      }
    )
    esRef.current = es

    return () => {
      es.close()
    }
  }, [runId, dispatch])

  const positions = Object.values(vehiclePositions)
  const latestPos = positions[0] || null

  const waypoints = optimizationResult?.order || []

  const statusColor = {
    idle: 'text-[#6b7c70]',
    connecting: 'text-amber-400',
    streaming: 'text-brand-500',
    done: 'text-blue-400',
    error: 'text-red-400',
  }[sseStatus]

  const statusLabel = {
    idle: 'Idle',
    connecting: 'Connecting…',
    streaming: 'Streaming',
    done: 'Arrived',
    error: 'Connection Error',
  }[sseStatus]

  return (
    <div className="min-h-screen">
      <Navbar />
      <div className="max-w-7xl mx-auto px-4 py-6 flex flex-col gap-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold">Live Tracking</h1>
            <p className="text-sm text-[#6b7c70] mt-0.5">
              Run: <span className="font-mono text-[#9bb8a3]">{runId?.slice(0, 8)}…</span>
            </p>
          </div>
          <div className="flex items-center gap-2">
            <div className={`w-2 h-2 rounded-full ${sseStatus === 'streaming' ? 'bg-brand-500 pulse-green' : sseStatus === 'error' ? 'bg-red-400' : 'bg-[#6b7c70]'}`} />
            <span className={`text-sm font-medium ${statusColor}`}>{statusLabel}</span>
          </div>
        </div>

        {/* Stats row */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="stat-card">
            <div className="stat-label">Progress</div>
            <div className="stat-value">{Math.round(progress * 100)}%</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Segment</div>
            <div className="stat-value">{currentSegment + 1}/{Math.max(1, waypoints.length - 1)}</div>
          </div>
          {optimizationResult && (
            <>
              <div className="stat-card">
                <div className="stat-label">Total Cost</div>
                <div className="stat-value">₹{optimizationResult.total_cost.toFixed(0)}</div>
              </div>
              <div className="stat-card">
                <div className="stat-label">Distance</div>
                <div className="stat-value">{optimizationResult.total_dist_km.toFixed(0)}</div>
                <div className="stat-sub">km</div>
              </div>
            </>
          )}
        </div>

        {/* Progress bar */}
        <div>
          <div className="flex justify-between text-xs text-[#6b7c70] mb-1.5">
            <span>Route Progress</span>
            <span>{Math.round(progress * 100)}%</span>
          </div>
          <div className="progress-bar">
            <div className="progress-fill" style={{ width: `${progress * 100}%` }} />
          </div>
        </div>

        {/* Map */}
        <div className="card p-0 overflow-hidden" style={{ height: '480px' }}>
          <RouteMap
            waypoints={waypoints}
            optimized
            livePosition={latestPos}
          />
        </div>

        {/* Waypoint checklist */}
        {waypoints.length > 0 && (
          <div className="card">
            <h2 className="font-semibold text-sm uppercase tracking-wider text-[#9bb8a3] mb-4">Route Stops</h2>
            <div className="flex flex-col gap-2">
              {waypoints.map((wp, i) => {
                const isVisited = i < currentSegment || sseStatus === 'done'
                const isCurrent = i === currentSegment && sseStatus === 'streaming'
                return (
                  <div key={i} className={`flex items-center gap-3 p-2.5 rounded-lg transition-all ${
                    isCurrent ? 'bg-brand-500/10 border border-brand-500/30' :
                    isVisited ? 'opacity-50' : ''
                  }`}>
                    <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
                      sseStatus === 'done' && i === waypoints.length - 1 ? 'bg-brand-500 text-surface-900' :
                      isVisited ? 'bg-[#22c55e30] text-brand-500' :
                      isCurrent ? 'bg-brand-500 text-surface-900 pulse-green' :
                      'bg-surface-600 text-[#6b7c70]'
                    }`}>
                      {isVisited && !(isCurrent) ? '✓' : i + 1}
                    </div>
                    <span className="text-sm">{wp.name}</span>
                    {isCurrent && <span className="ml-auto text-xs text-brand-500 animate-pulse">En route →</span>}
                    {sseStatus === 'done' && i === waypoints.length - 1 && (
                      <span className="ml-auto text-xs text-brand-500">✓ Arrived</span>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {!runId && (
          <div className="card text-center py-12">
            <div className="text-4xl mb-3">📡</div>
            <p className="text-[#6b7c70]">No active run. Go to Dispatch and click Track Live.</p>
          </div>
        )}
      </div>
    </div>
  )
}

function LivePage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center"><span className="text-brand-500 animate-pulse">Loading…</span></div>}>
      <LiveContent />
    </Suspense>
  )
}

export default withAuth(LivePage)
