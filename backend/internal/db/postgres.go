package db

import (
	"fmt"
	"log"
	"os"

	"github.com/jmoiron/sqlx"
	_ "github.com/lib/pq"
)

var PG *sqlx.DB

func InitPostgres() {
	dsn := fmt.Sprintf(
		"host=%s port=%s user=%s password=%s dbname=%s sslmode=disable",
		getEnv("POSTGRES_HOST", "localhost"),
		getEnv("POSTGRES_PORT", "5432"),
		getEnv("POSTGRES_USER", "routeiq"),
		getEnv("POSTGRES_PASSWORD", "routeiq"),
		getEnv("POSTGRES_DB", "routeiq"),
	)

	var err error
	PG, err = sqlx.Connect("postgres", dsn)
	if err != nil {
		log.Fatalf("postgres connect error: %v", err)
	}

	PG.SetMaxOpenConns(25)
	PG.SetMaxIdleConns(5)
	log.Println("✅ PostgreSQL connected")
	MigratePostgres()
}

func MigratePostgres() {
	schema := `
	CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

	CREATE TABLE IF NOT EXISTS users (
		id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
		email         TEXT UNIQUE NOT NULL,
		password_hash TEXT NOT NULL,
		name          TEXT NOT NULL,
		created_at    TIMESTAMPTZ DEFAULT NOW()
	);

	CREATE TABLE IF NOT EXISTS vehicles (
		id               UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
		name             TEXT NOT NULL,
		class            TEXT NOT NULL CHECK (class IN ('light','medium','heavy')),
		fuel_rate_per_km NUMERIC(8,4) NOT NULL DEFAULT 0.12,
		toll_multiplier  NUMERIC(4,2) NOT NULL DEFAULT 1.0,
		user_id          UUID REFERENCES users(id) ON DELETE CASCADE,
		created_at       TIMESTAMPTZ DEFAULT NOW()
	);

	CREATE TABLE IF NOT EXISTS routes (
		id             UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
		run_id         UUID NOT NULL,
		vehicle_id     UUID REFERENCES vehicles(id),
		total_cost     NUMERIC(10,2) DEFAULT 0,
		total_toll     NUMERIC(10,2) DEFAULT 0,
		total_fuel     NUMERIC(10,2) DEFAULT 0,
		total_dist_km  NUMERIC(10,2) DEFAULT 0,
		created_at     TIMESTAMPTZ DEFAULT NOW()
	);

	CREATE TABLE IF NOT EXISTS route_segments (
		id             UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
		route_id       UUID REFERENCES routes(id) ON DELETE CASCADE,
		from_name      TEXT NOT NULL,
		to_name        TEXT NOT NULL,
		distance_km    NUMERIC(10,3) NOT NULL,
		toll_cost      NUMERIC(10,2) NOT NULL,
		fuel_cost      NUMERIC(10,2) NOT NULL,
		segment_order  INT NOT NULL
	);

	CREATE INDEX IF NOT EXISTS idx_routes_run_id ON routes(run_id);
	CREATE INDEX IF NOT EXISTS idx_routes_vehicle_id ON routes(vehicle_id);
	CREATE INDEX IF NOT EXISTS idx_segments_route_id ON route_segments(route_id);
	`

	if _, err := PG.Exec(schema); err != nil {
		log.Fatalf("postgres migration error: %v", err)
	}
	log.Println("✅ PostgreSQL schema applied")
}

func getEnv(key, fallback string) string {
	if v := os.Getenv(key); v != "" {
		return v
	}
	return fallback
}
