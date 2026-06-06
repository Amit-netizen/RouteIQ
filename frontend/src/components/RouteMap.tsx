'use client'

import { useEffect, useRef } from 'react'
import type { Waypoint, PositionUpdate } from '@/types'

interface RouteMapProps {
  waypoints: Waypoint[]
  optimized?: boolean
  livePosition?: PositionUpdate | null
}

export default function RouteMap({ waypoints, optimized = false, livePosition }: RouteMapProps) {
  const mapRef = useRef<any>(null)
  const markerRef = useRef<any>(null)
  const polylineRef = useRef<any>(null)
  const waypointMarkersRef = useRef<any[]>([])
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (typeof window === 'undefined') return

    async function initMap() {
      const L = (await import('leaflet')).default

      // Fix default icon paths
      delete (L.Icon.Default.prototype as any)._getIconUrl
      L.Icon.Default.mergeOptions({
        iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
        iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
        shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
      })

      if (!mapRef.current && containerRef.current) {
        mapRef.current = L.map(containerRef.current, {
          zoomControl: true,
          attributionControl: false,
        }).setView([13.0, 77.5], 8)

        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
          opacity: 0.7,
        }).addTo(mapRef.current)
      }

      const map = mapRef.current
      if (!map) return

      // Clear old waypoint markers
      waypointMarkersRef.current.forEach(m => map.removeLayer(m))
      waypointMarkersRef.current = []
      if (polylineRef.current) map.removeLayer(polylineRef.current)

      if (waypoints.length === 0) return

      // Draw waypoint markers
      waypoints.forEach((wp, i) => {
        const isFirst = i === 0
        const isLast = i === waypoints.length - 1
        const color = isFirst ? '#22c55e' : isLast ? '#f87171' : '#3b82f6'
        const label = isFirst ? 'S' : isLast ? 'E' : `${i}`

        const icon = L.divIcon({
          className: '',
          html: `<div style="width:28px;height:28px;border-radius:50%;background:${color};display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:700;color:#0a0f0d;border:2px solid #0a0f0d;box-shadow:0 0 0 2px ${color}40">${label}</div>`,
          iconSize: [28, 28],
          iconAnchor: [14, 14],
        })

        const m = L.marker([wp.lat, wp.lng], { icon })
          .bindTooltip(wp.name, { permanent: false })
          .addTo(map)
        waypointMarkersRef.current.push(m)
      })

      // Draw route polyline
      const latlngs = waypoints.map(wp => [wp.lat, wp.lng] as [number, number])
      polylineRef.current = L.polyline(latlngs, {
        color: optimized ? '#22c55e' : '#3b82f6',
        weight: optimized ? 4 : 2,
        opacity: 0.8,
        dashArray: optimized ? undefined : '6, 6',
      }).addTo(map)

      // Fit bounds
      if (waypoints.length > 1) {
        map.fitBounds(L.latLngBounds(latlngs), { padding: [40, 40] })
      }
    }

    initMap()
  }, [waypoints, optimized])

  // Update live vehicle marker
  useEffect(() => {
    if (!livePosition || !mapRef.current) return
    ;(async () => {
      const L = (await import('leaflet')).default

      const vehicleIcon = L.divIcon({
        className: '',
        html: `<div style="width:32px;height:32px;border-radius:50%;background:#22c55e;display:flex;align-items:center;justify-content:center;font-size:16px;border:3px solid #0a0f0d;box-shadow:0 0 12px #22c55e80;animation:pulse-green 2s infinite">🚛</div>`,
        iconSize: [32, 32],
        iconAnchor: [16, 16],
      })

      if (!markerRef.current) {
        markerRef.current = L.marker([livePosition.lat, livePosition.lng], { icon: vehicleIcon })
          .addTo(mapRef.current)
      } else {
        markerRef.current.setLatLng([livePosition.lat, livePosition.lng])
      }
    })()
  }, [livePosition])

  return <div ref={containerRef} style={{ width: '100%', height: '100%' }} />
}
