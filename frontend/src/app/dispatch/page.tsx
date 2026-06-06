'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import dynamic from 'next/dynamic'
import Navbar from '@/components/Navbar'
import withAuth from '@/components/withAuth'
import { useAppDispatch, useAppSelector } from '@/store/hooks'
import {
  addWaypoint, removeWaypoint, updateWaypoint,
  setSelectedVehicle, setLoading, setError, setOptimizationResult,
} from '@/store/slices/routeSlice'
import { api } from '@/lib/api'
import type { Vehicle, Waypoint } from '@/types'

const RouteMap = dynamic(() => import('@/components/RouteMap'), { ssr: false })

const PRESET_CITIES: Waypoint[] = [
  { name: 'Bengaluru (KIA)', lat: 13.1986, lng: 77.7066 },
  { name: 'Mysuru',          lat: 12.2958, lng: 76.6394 },
  { name: 'Hosur',           lat: 12.7409, lng: 77.8253 },
  { name: 'Tumkur',          lat: 13.3409, lng: 77.1010 },
  { name: 'Mandya',          lat: 12.5219, lng: 76.8951 },
]

function DispatchPage() {
  const dispatch = useAppDispatch()
  const router = useRouter()
  const { waypoints, selectedVehicleId, optimizationResult, loading, error } = useAppSelector(s => s.route)

  const [vehicles, setVehicles] = useState<Vehicle[]>([])
  const [newVehicleName, setNewVehicleName] = useState('')
  const [newVehicleClass, setNewVehicleClass] = useState<'light' | 'medium' | 'heavy'>('light')
  const [showVehicleForm, setShowVehicleForm] = useState(false)

  useEffect(() => {
    api.vehicles.list().then(setVehicles).catch(console.error)
  }, [])

  async function addVehicle() {
    if (!newVehicleName.trim()) return
    try {
      const v = await api.vehicles.create(newVehicleName, newVehicleClass)
      setVehicles(prev => [v, ...prev])
      setNewVehicleName('')
      setShowVehicleForm(false)
    } catch (e: any) {
      alert(e.message)
    }
  }

  function addPreset(city: Waypoint) {
    if (waypoints.length >= 5) return
    if (waypoints.find(w => w.name === city.name)) return
    dispatch(addWaypoint(city))
  }

  async function optimize() {
    if (!selectedVehicleId) { alert('Select a vehicle'); return }
    if (waypoints.length < 2) { alert('Add at least 2 waypoints'); return }
    dispatch(setLoading(true))
    dispatch(setError(null))
    try {
      const result = await api.routes.optimize(selectedVehicleId, waypoints)
      dispatch(setOptimizationResult(result))
    } catch (e: any) {
      dispatch(setError(e.message))
      dispatch(setLoading(false))
    }
  }

  function startLive() {
    if (optimizationResult) {
      router.push(`/live?run_id=${optimizationResult.run_id}`)
    }
  }

  return (
    <div className="min-h-screen">
      <Navbar />
      <div className="max-w-7xl mx-auto px-4 py-6 grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* LEFT: Controls */}
        <div className="flex flex-col gap-5">
          {/* Vehicles */}
          <div className="card">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-semibold text-sm uppercase tracking-wider text-[#9bb8a3]">Fleet Vehicles</h2>
              <button onClick={() => setShowVehicleForm(!showVehicleForm)} className="btn-secondary text-xs py-1.5 px-3">
                {showVehicleForm ? 'Cancel' : '+ Add'}
              </button>
            </div>

            {showVehicleForm && (
              <div className="flex gap-2 mb-4 slide-up">
                <input
                  className="input flex-1"
                  placeholder="Vehicle name"
                  value={newVehicleName}
                  onChange={e => setNewVehicleName(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && addVehicle()}
                />
                <select
                  className="input w-28"
                  value={newVehicleClass}
                  onChange={e => setNewVehicleClass(e.target.value as any)}
                >
                  <option value="light">Light</option>
                  <option value="medium">Medium</option>
                  <option value="heavy">Heavy</option>
                </select>
                <button onClick={addVehicle} className="btn-primary whitespace-nowrap">Add</button>
              </div>
            )}

            {vehicles.length === 0 ? (
              <p className="text-sm text-[#6b7c70]">No vehicles yet. Add one above.</p>
            ) : (
              <div className="flex flex-col gap-2">
                {vehicles.map(v => (
                  <div
                    key={v.id}
                    onClick={() => dispatch(setSelectedVehicle(v.id))}
                    className={`flex items-center justify-between p-3 rounded-lg cursor-pointer transition-all border ${
                      selectedVehicleId === v.id
                        ? 'border-brand-500 bg-brand-500/10'
                        : 'border-[#22c55e15] hover:border-[#22c55e30]'
                    }`}
                  >
                    <div>
                      <div className="font-medium text-sm">{v.name}</div>
                      <div className="text-xs text-[#6b7c70] mt-0.5">
                        ₹{v.fuel_rate_per_km}/km fuel · {v.toll_multiplier}× toll
                      </div>
                    </div>
                    <span className={`badge ${
                      v.class === 'light' ? 'badge-green' :
                      v.class === 'medium' ? 'badge-amber' : 'badge-red'
                    }`}>{v.class}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Waypoints */}
          <div className="card">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-semibold text-sm uppercase tracking-wider text-[#9bb8a3]">
                Waypoints ({waypoints.length}/5)
              </h2>
            </div>

            {/* Quick-add presets */}
            <div className="flex flex-wrap gap-2 mb-4">
              {PRESET_CITIES.map(city => (
                <button
                  key={city.name}
                  onClick={() => addPreset(city)}
                  disabled={waypoints.length >= 5 || !!waypoints.find(w => w.name === city.name)}
                  className="text-xs px-2.5 py-1 rounded-md border border-[#22c55e25] text-[#9bb8a3] hover:border-brand-500 hover:text-brand-500 disabled:opacity-30 disabled:cursor-not-allowed transition-all"
                >
                  + {city.name}
                </button>
              ))}
            </div>

            {/* Waypoint list */}
            {waypoints.length === 0 ? (
              <p className="text-sm text-[#6b7c70]">Click a city above or add custom coordinates.</p>
            ) : (
              <div className="flex flex-col gap-2">
                {waypoints.map((wp, i) => (
                  <div key={i} className="flex items-center gap-2 slide-up">
                    <span className="w-5 h-5 rounded-full bg-brand-500/20 text-brand-500 text-xs flex items-center justify-center font-bold shrink-0">
                      {i + 1}
                    </span>
                    <input
                      className="input flex-1 text-sm"
                      value={wp.name}
                      onChange={e => dispatch(updateWaypoint({ index: i, waypoint: { ...wp, name: e.target.value } }))}
                    />
                    <button onClick={() => dispatch(removeWaypoint(i))} className="btn-danger">✕</button>
                  </div>
                ))}
              </div>
            )}

            {/* Custom waypoint form */}
            {waypoints.length < 5 && (
              <AddWaypointForm onAdd={(wp) => dispatch(addWaypoint(wp))} />
            )}
          </div>

          {/* Optimize button */}
          <button
            onClick={optimize}
            disabled={loading || waypoints.length < 2 || !selectedVehicleId}
            className="btn-primary w-full py-3 text-base"
          >
            {loading ? '⚡ Optimizing…' : '⚡ Optimize Route'}
          </button>

          {error && (
            <div className="text-sm text-red-400 bg-red-400/10 rounded-lg px-3 py-2">{error}</div>
          )}
        </div>

        {/* RIGHT: Results */}
        <div className="flex flex-col gap-5">
          {/* Map */}
          <div className="card p-0 overflow-hidden" style={{ height: '380px' }}>
            <RouteMap
              waypoints={optimizationResult ? optimizationResult.order : waypoints}
              optimized={!!optimizationResult}
            />
          </div>

          {/* Cost breakdown */}
          {optimizationResult && (
            <div className="card slide-up">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-semibold text-sm uppercase tracking-wider text-[#9bb8a3]">Cost Breakdown</h2>
                <button onClick={startLive} className="btn-primary text-xs py-1.5 px-4 flex items-center gap-1">
                  📡 Track Live
                </button>
              </div>

              {/* Stats */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-5">
                <div className="stat-card">
                  <div className="stat-label">Total</div>
                  <div className="stat-value text-xl">₹{optimizationResult.total_cost.toFixed(0)}</div>
                </div>
                <div className="stat-card">
                  <div className="stat-label">Toll</div>
                  <div className="stat-value text-xl text-amber-400">₹{optimizationResult.total_toll.toFixed(0)}</div>
                </div>
                <div className="stat-card">
                  <div className="stat-label">Fuel</div>
                  <div className="stat-value text-xl text-blue-400">₹{optimizationResult.total_fuel.toFixed(0)}</div>
                </div>
                <div className="stat-card">
                  <div className="stat-label">Distance</div>
                  <div className="stat-value text-xl">{optimizationResult.total_dist_km.toFixed(0)}</div>
                  <div className="stat-sub">km</div>
                </div>
              </div>

              {/* Segment table */}
              <div className="overflow-x-auto">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>#</th>
                      <th>From → To</th>
                      <th>Dist (km)</th>
                      <th>Toll (₹)</th>
                      <th>Fuel (₹)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {optimizationResult.segments.map((seg, i) => (
                      <tr key={i}>
                        <td className="font-mono text-[#6b7c70]">{i + 1}</td>
                        <td>{seg.from_name} → {seg.to_name}</td>
                        <td className="font-mono">{seg.distance_km.toFixed(1)}</td>
                        <td className="font-mono text-amber-400">{seg.toll_cost.toFixed(2)}</td>
                        <td className="font-mono text-blue-400">{seg.fuel_cost.toFixed(2)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="mt-3 text-xs text-[#6b7c70]">
                Run ID: <span className="font-mono text-[#9bb8a3]">{optimizationResult.run_id.slice(0, 8)}…</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

function AddWaypointForm({ onAdd }: { onAdd: (wp: Waypoint) => void }) {
  const [form, setForm] = useState({ name: '', lat: '', lng: '' })
  function submit(e: React.FormEvent) {
    e.preventDefault()
    const lat = parseFloat(form.lat), lng = parseFloat(form.lng)
    if (!form.name || isNaN(lat) || isNaN(lng)) return
    onAdd({ name: form.name, lat, lng })
    setForm({ name: '', lat: '', lng: '' })
  }
  return (
    <form onSubmit={submit} className="mt-4 flex gap-2 flex-wrap">
      <input className="input text-sm" style={{flex:'2 1 120px'}} placeholder="Place name" value={form.name} onChange={e => setForm(f => ({...f, name: e.target.value}))} />
      <input className="input text-sm" style={{flex:'1 1 80px'}} placeholder="Lat" value={form.lat} onChange={e => setForm(f => ({...f, lat: e.target.value}))} />
      <input className="input text-sm" style={{flex:'1 1 80px'}} placeholder="Lng" value={form.lng} onChange={e => setForm(f => ({...f, lng: e.target.value}))} />
      <button type="submit" className="btn-secondary text-sm py-1.5 px-3">Add</button>
    </form>
  )
}

export default withAuth(DispatchPage)
