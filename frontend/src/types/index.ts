export type VehicleClass = 'light' | 'medium' | 'heavy'

export interface Vehicle {
  id: string
  name: string
  class: VehicleClass
  fuel_rate_per_km: number
  toll_multiplier: number
  user_id: string
  created_at: string
}

export interface Waypoint {
  name: string
  lat: number
  lng: number
}

export interface RouteSegment {
  id: string
  route_id: string
  from_name: string
  to_name: string
  distance_km: number
  toll_cost: number
  fuel_cost: number
  segment_order: number
}

export interface OptimizeResponse {
  run_id: string
  route_id: string
  order: Waypoint[]
  segments: RouteSegment[]
  total_cost: number
  total_toll: number
  total_fuel: number
  total_dist_km: number
}

export interface PositionUpdate {
  vehicle_id: string
  lat: number
  lng: number
  progress: number
  segment: number
  done: boolean
}

export interface OptimizationRun {
  run_id: string
  user_id: string
  vehicle_id: string
  waypoints: Waypoint[]
  result: {
    order: Waypoint[]
    total_cost: number
    total_toll: number
    total_fuel: number
    total_dist: number
  }
  created_at: string
}

export interface VehicleReport {
  vehicle_id: string
  vehicle_name: string
  total_runs: number
  total_cost: number
  total_toll: number
  total_fuel: number
  total_dist_km: number
}

export interface User {
  id: string
  email: string
  name: string
  created_at: string
}
