'use client'

import { useEffect, useState } from 'react'
import Navbar from '@/components/Navbar'
import withAuth from '@/components/withAuth'
import { api } from '@/lib/api'
import type { VehicleReport } from '@/types'
import {
  Chart as ChartJS,
  ArcElement,
  Tooltip,
  Legend,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
} from 'chart.js'
import { Doughnut, Bar } from 'react-chartjs-2'

ChartJS.register(ArcElement, Tooltip, Legend, CategoryScale, LinearScale, BarElement, Title)

const CHART_COLORS = ['#22c55e', '#3b82f6', '#f59e0b', '#a78bfa', '#f87171']

function ReportsPage() {
  const [reports, setReports] = useState<VehicleReport[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.reports.all().then(data => { setReports(data); setLoading(false) })
      .catch(() => setLoading(false))
  }, [])

  const totalToll = reports.reduce((s, r) => s + r.total_toll, 0)
  const totalFuel = reports.reduce((s, r) => s + r.total_fuel, 0)
  const totalCost = reports.reduce((s, r) => s + r.total_cost, 0)
  const totalRuns = reports.reduce((s, r) => s + r.total_runs, 0)

  const doughnutData = {
    labels: ['Toll Costs', 'Fuel Costs'],
    datasets: [{
      data: [totalToll, totalFuel],
      backgroundColor: ['#f59e0b40', '#3b82f640'],
      borderColor: ['#f59e0b', '#3b82f6'],
      borderWidth: 2,
    }],
  }

  const barData = {
    labels: reports.map(r => r.vehicle_name),
    datasets: [
      {
        label: 'Toll (₹)',
        data: reports.map(r => r.total_toll),
        backgroundColor: '#f59e0b60',
        borderColor: '#f59e0b',
        borderWidth: 1.5,
      },
      {
        label: 'Fuel (₹)',
        data: reports.map(r => r.total_fuel),
        backgroundColor: '#3b82f660',
        borderColor: '#3b82f6',
        borderWidth: 1.5,
      },
    ],
  }

  const chartOptions = {
    responsive: true,
    plugins: {
      legend: { labels: { color: '#9bb8a3', font: { size: 12 } } },
    },
    scales: {
      x: { ticks: { color: '#6b7c70' }, grid: { color: '#22c55e10' } },
      y: { ticks: { color: '#6b7c70' }, grid: { color: '#22c55e10' } },
    },
  }

  return (
    <div className="min-h-screen">
      <Navbar />
      <div className="max-w-6xl mx-auto px-4 py-6">
        <div className="mb-6">
          <h1 className="text-xl font-bold">Fleet Reports</h1>
          <p className="text-sm text-[#6b7c70] mt-0.5">Aggregated cost analytics per vehicle</p>
        </div>

        {loading ? (
          <div className="text-center py-20 text-[#6b7c70]">Loading…</div>
        ) : reports.length === 0 ? (
          <div className="card text-center py-16">
            <div className="text-4xl mb-3">📊</div>
            <p className="text-[#6b7c70]">No data yet. Run some optimizations first.</p>
          </div>
        ) : (
          <>
            {/* Summary stats */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
              <div className="stat-card">
                <div className="stat-label">Total Spend</div>
                <div className="stat-value">₹{totalCost.toFixed(0)}</div>
              </div>
              <div className="stat-card">
                <div className="stat-label">Toll</div>
                <div className="stat-value text-amber-400">₹{totalToll.toFixed(0)}</div>
                <div className="stat-sub">{totalCost ? ((totalToll / totalCost) * 100).toFixed(0) : 0}% of total</div>
              </div>
              <div className="stat-card">
                <div className="stat-label">Fuel</div>
                <div className="stat-value text-blue-400">₹{totalFuel.toFixed(0)}</div>
                <div className="stat-sub">{totalCost ? ((totalFuel / totalCost) * 100).toFixed(0) : 0}% of total</div>
              </div>
              <div className="stat-card">
                <div className="stat-label">Total Runs</div>
                <div className="stat-value">{totalRuns}</div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
              {/* Doughnut chart */}
              <div className="card">
                <h2 className="font-semibold text-sm uppercase tracking-wider text-[#9bb8a3] mb-4">
                  Toll vs Fuel Split
                </h2>
                <div className="flex items-center justify-center" style={{ height: 240 }}>
                  <Doughnut
                    data={doughnutData}
                    options={{
                      responsive: true,
                      maintainAspectRatio: false,
                      plugins: {
                        legend: { labels: { color: '#9bb8a3', font: { size: 12 } } },
                        tooltip: {
                          callbacks: {
                            label: (ctx) => ` ₹${Number(ctx.raw).toFixed(0)}`
                          }
                        }
                      }
                    }}
                  />
                </div>
              </div>

              {/* Bar chart */}
              <div className="card">
                <h2 className="font-semibold text-sm uppercase tracking-wider text-[#9bb8a3] mb-4">
                  Cost per Vehicle
                </h2>
                <div style={{ height: 240 }}>
                  <Bar
                    data={barData}
                    options={{
                      ...chartOptions,
                      responsive: true,
                      maintainAspectRatio: false,
                      plugins: {
                        ...chartOptions.plugins,
                        tooltip: {
                          callbacks: {
                            label: (ctx) => ` ₹${Number(ctx.raw).toFixed(0)}`
                          }
                        }
                      }
                    }}
                  />
                </div>
              </div>
            </div>

            {/* Vehicle table */}
            <div className="card">
              <h2 className="font-semibold text-sm uppercase tracking-wider text-[#9bb8a3] mb-4">
                Per-Vehicle Breakdown
              </h2>
              <div className="overflow-x-auto">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Vehicle</th>
                      <th>Runs</th>
                      <th>Total Cost</th>
                      <th>Toll</th>
                      <th>Fuel</th>
                      <th>Distance</th>
                      <th>Cost/km</th>
                    </tr>
                  </thead>
                  <tbody>
                    {reports.map((r, i) => (
                      <tr key={r.vehicle_id}>
                        <td>
                          <div className="flex items-center gap-2">
                            <div className="w-2 h-2 rounded-full" style={{ background: CHART_COLORS[i % CHART_COLORS.length] }} />
                            {r.vehicle_name}
                          </div>
                        </td>
                        <td className="font-mono">{r.total_runs}</td>
                        <td className="font-mono font-semibold">₹{r.total_cost.toFixed(0)}</td>
                        <td className="font-mono text-amber-400">₹{r.total_toll.toFixed(0)}</td>
                        <td className="font-mono text-blue-400">₹{r.total_fuel.toFixed(0)}</td>
                        <td className="font-mono">{r.total_dist_km.toFixed(0)} km</td>
                        <td className="font-mono text-[#9bb8a3]">
                          ₹{r.total_dist_km > 0 ? (r.total_cost / r.total_dist_km).toFixed(2) : '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  )
}

export default withAuth(ReportsPage)
