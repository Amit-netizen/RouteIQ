'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import Navbar from '@/components/Navbar'
import withAuth from '@/components/withAuth'
import { api } from '@/lib/api'
import type { OptimizationRun } from '@/types'

function HistoryPage() {
  const [runs, setRuns] = useState<OptimizationRun[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.history.list().then(data => { setRuns(data); setLoading(false) })
      .catch(() => setLoading(false))
  }, [])

  return (
    <div className="min-h-screen">
      <Navbar />
      <div className="max-w-5xl mx-auto px-4 py-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-xl font-bold">Optimization History</h1>
            <p className="text-sm text-[#6b7c70] mt-0.5">{runs.length} past runs</p>
          </div>
        </div>

        {loading ? (
          <div className="text-center py-20 text-[#6b7c70]">Loading…</div>
        ) : runs.length === 0 ? (
          <div className="card text-center py-16">
            <div className="text-4xl mb-3">📋</div>
            <p className="text-[#6b7c70]">No optimization runs yet.</p>
            <Link href="/dispatch" className="btn-primary inline-block mt-4">Go to Dispatch</Link>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            {runs.map((run) => (
              <div key={run.run_id} className="card hover:border-[#22c55e30] transition-all">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <span className="font-mono text-sm text-brand-500">{run.run_id.slice(0, 8)}…</span>
                      <span className="text-xs text-[#6b7c70]">
                        {new Date(run.created_at).toLocaleString()}
                      </span>
                    </div>

                    {/* Waypoints flow */}
                    <div className="flex items-center gap-1 flex-wrap mb-3">
                      {run.waypoints.map((wp, i) => (
                        <span key={i} className="flex items-center gap-1">
                          <span className="text-sm text-[#c8e6cc]">{wp.name}</span>
                          {i < run.waypoints.length - 1 && <span className="text-[#22c55e40]">→</span>}
                        </span>
                      ))}
                    </div>

                    {/* Cost summary */}
                    {run.result && (
                      <div className="flex gap-4 flex-wrap">
                        <span className="text-sm">
                          <span className="text-[#6b7c70]">Total: </span>
                          <span className="font-mono font-semibold">₹{Number(run.result.total_cost).toFixed(0)}</span>
                        </span>
                        <span className="text-sm">
                          <span className="text-[#6b7c70]">Toll: </span>
                          <span className="font-mono text-amber-400">₹{Number(run.result.total_toll).toFixed(0)}</span>
                        </span>
                        <span className="text-sm">
                          <span className="text-[#6b7c70]">Fuel: </span>
                          <span className="font-mono text-blue-400">₹{Number(run.result.total_fuel).toFixed(0)}</span>
                        </span>
                        <span className="text-sm">
                          <span className="text-[#6b7c70]">Distance: </span>
                          <span className="font-mono">{Number(run.result.total_dist).toFixed(0)} km</span>
                        </span>
                      </div>
                    )}
                  </div>

                  <Link
                    href={`/live?run_id=${run.run_id}`}
                    className="btn-secondary text-xs py-1.5 px-3 shrink-0"
                  >
                    📡 Replay
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

export default withAuth(HistoryPage)
