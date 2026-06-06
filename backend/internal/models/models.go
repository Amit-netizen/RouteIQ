package models

import (
	"time"

	"github.com/google/uuid"
)

// ---- Auth ----

type User struct {
	ID           uuid.UUID `db:"id" json:"id"`
	Email        string    `db:"email" json:"email"`
	PasswordHash string    `db:"password_hash" json:"-"`
	Name         string    `db:"name" json:"name"`
	CreatedAt    time.Time `db:"created_at" json:"created_at"`
}

type LoginRequest struct {
	Email    string `json:"email" binding:"required,email"`
	Password string `json:"password" binding:"required"`
}

type RegisterRequest struct {
	Email    string `json:"email" binding:"required,email"`
	Password string `json:"password" binding:"required,min=6"`
	Name     string `json:"name" binding:"required"`
}

type AuthResponse struct {
	Token string `json:"token"`
	User  User   `json:"user"`
}

// ---- Vehicles ----

type VehicleClass string

const (
	VehicleLight  VehicleClass = "light"
	VehicleMedium VehicleClass = "medium"
	VehicleHeavy  VehicleClass = "heavy"
)

type Vehicle struct {
	ID           uuid.UUID    `db:"id" json:"id"`
	Name         string       `db:"name" json:"name"`
	Class        VehicleClass `db:"class" json:"class"`
	FuelRatePerKm float64     `db:"fuel_rate_per_km" json:"fuel_rate_per_km"`
	TollMultiplier float64    `db:"toll_multiplier" json:"toll_multiplier"`
	UserID       uuid.UUID    `db:"user_id" json:"user_id"`
	CreatedAt    time.Time    `db:"created_at" json:"created_at"`
}

type CreateVehicleRequest struct {
	Name  string       `json:"name" binding:"required"`
	Class VehicleClass `json:"class" binding:"required,oneof=light medium heavy"`
}

// ---- Routes ----

type Waypoint struct {
	Name string  `json:"name" bson:"name"`
	Lat  float64 `json:"lat" bson:"lat"`
	Lng  float64 `json:"lng" bson:"lng"`
}

type RouteSegment struct {
	ID          uuid.UUID `db:"id" json:"id"`
	RouteID     uuid.UUID `db:"route_id" json:"route_id"`
	FromName    string    `db:"from_name" json:"from_name"`
	ToName      string    `db:"to_name" json:"to_name"`
	DistanceKm  float64   `db:"distance_km" json:"distance_km"`
	TollCost    float64   `db:"toll_cost" json:"toll_cost"`
	FuelCost    float64   `db:"fuel_cost" json:"fuel_cost"`
	SegmentOrder int      `db:"segment_order" json:"segment_order"`
}

type Route struct {
	ID          uuid.UUID      `db:"id" json:"id"`
	RunID       uuid.UUID      `db:"run_id" json:"run_id"`
	VehicleID   uuid.UUID      `db:"vehicle_id" json:"vehicle_id"`
	TotalCost   float64        `db:"total_cost" json:"total_cost"`
	TotalToll   float64        `db:"total_toll" json:"total_toll"`
	TotalFuel   float64        `db:"total_fuel" json:"total_fuel"`
	TotalDistKm float64        `db:"total_dist_km" json:"total_dist_km"`
	CreatedAt   time.Time      `db:"created_at" json:"created_at"`
	Segments    []RouteSegment `json:"segments,omitempty"`
}

// ---- Optimization ----

type OptimizeRequest struct {
	VehicleID string     `json:"vehicle_id" binding:"required"`
	Waypoints []Waypoint `json:"waypoints" binding:"required,min=2,max=5"`
}

type OptimizeResponse struct {
	RunID     string         `json:"run_id"`
	RouteID   string         `json:"route_id"`
	Order     []Waypoint     `json:"order"`
	Segments  []RouteSegment `json:"segments"`
	TotalCost float64        `json:"total_cost"`
	TotalToll float64        `json:"total_toll"`
	TotalFuel float64        `json:"total_fuel"`
	TotalDist float64        `json:"total_dist_km"`
}

// ---- SSE ----

type PositionUpdate struct {
	VehicleID string  `json:"vehicle_id"`
	Lat       float64 `json:"lat"`
	Lng       float64 `json:"lng"`
	Progress  float64 `json:"progress"` // 0.0 – 1.0
	Segment   int     `json:"segment"`
	Done      bool    `json:"done"`
}

// ---- History (MongoDB) ----

type OptimizationRun struct {
	RunID     string     `bson:"run_id" json:"run_id"`
	UserID    string     `bson:"user_id" json:"user_id"`
	VehicleID string     `bson:"vehicle_id" json:"vehicle_id"`
	Waypoints []Waypoint `bson:"waypoints" json:"waypoints"`
	Result    interface{} `bson:"result" json:"result"`
	CreatedAt time.Time  `bson:"created_at" json:"created_at"`
}

// ---- Reports ----

type VehicleReport struct {
	VehicleID   string  `json:"vehicle_id" db:"vehicle_id"`
	VehicleName string  `json:"vehicle_name" db:"vehicle_name"`
	TotalRuns   int     `json:"total_runs" db:"total_runs"`
	TotalCost   float64 `json:"total_cost" db:"total_cost"`
	TotalToll   float64 `json:"total_toll" db:"total_toll"`
	TotalFuel   float64 `json:"total_fuel" db:"total_fuel"`
	TotalDistKm float64 `json:"total_dist_km" db:"total_dist_km"`
}
