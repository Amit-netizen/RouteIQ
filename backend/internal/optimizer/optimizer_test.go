package optimizer_test

import (
	"math"
	"testing"

	"github.com/amit-netizen/routeiq/internal/models"
	"github.com/amit-netizen/routeiq/internal/optimizer"
)

func TestHaversineKm_KnownDistance(t *testing.T) {
	// Mumbai to Pune ~148 km
	dist := optimizer.HaversineKm(19.0760, 72.8777, 18.5204, 73.8567)
	if math.Abs(dist-118) > 15 {
		t.Errorf("expected ~118km, got %.2f", dist)
	}
}

func TestHaversineKm_SamePoint(t *testing.T) {
	dist := optimizer.HaversineKm(12.9716, 77.5946, 12.9716, 77.5946)
	if dist != 0 {
		t.Errorf("same point should be 0, got %f", dist)
	}
}

func TestPermute_TwoPoints(t *testing.T) {
	perms := optimizer.Permute(2)
	if len(perms) != 1 {
		t.Errorf("2 waypoints (fixed start) should give 1 permutation, got %d", len(perms))
	}
}

func TestPermute_ThreePoints(t *testing.T) {
	perms := optimizer.Permute(3)
	// Fix start=0, permute 2 remaining → 2! = 2
	if len(perms) != 2 {
		t.Errorf("3 waypoints should give 2 permutations, got %d", len(perms))
	}
}

func TestPermute_FivePoints(t *testing.T) {
	perms := optimizer.Permute(5)
	// Fix start, permute 4 → 4! = 24
	if len(perms) != 24 {
		t.Errorf("5 waypoints should give 24 permutations, got %d", len(perms))
	}
}

func TestScoreRoute_SegmentCount(t *testing.T) {
	waypoints := []models.Waypoint{
		{Name: "A", Lat: 12.97, Lng: 77.59},
		{Name: "B", Lat: 13.08, Lng: 77.70},
		{Name: "C", Lat: 12.85, Lng: 77.65},
	}
	_, _, _, _, segs := optimizer.ScoreRoute(waypoints, 0.12, 1.0)
	if len(segs) != 2 {
		t.Errorf("3 waypoints should produce 2 segments, got %d", len(segs))
	}
}

func TestScoreRoute_CostIsPositive(t *testing.T) {
	waypoints := []models.Waypoint{
		{Name: "Delhi", Lat: 28.6139, Lng: 77.2090},
		{Name: "Agra", Lat: 27.1767, Lng: 78.0081},
	}
	cost, toll, fuel, dist, _ := optimizer.ScoreRoute(waypoints, 0.12, 1.0)
	if cost <= 0 || toll <= 0 || fuel <= 0 || dist <= 0 {
		t.Errorf("all values should be positive, got cost=%.2f toll=%.2f fuel=%.2f dist=%.2f", cost, toll, fuel, dist)
	}
}

func TestBestRoute_ReturnsCheapest(t *testing.T) {
	// Three waypoints where order matters for cost
	waypoints := []models.Waypoint{
		{Name: "Bengaluru", Lat: 12.9716, Lng: 77.5946},
		{Name: "Chennai", Lat: 13.0827, Lng: 80.2707},
		{Name: "Mysuru", Lat: 12.2958, Lng: 76.6394},
	}
	_, _, bestCost, _, _, _ := optimizer.BestRoute(waypoints, 0.12, 1.0)

	// Brute-force all manually and verify best cost is returned
	perms := optimizer.Permute(3)
	minCost := math.MaxFloat64
	for _, perm := range perms {
		ordered := make([]models.Waypoint, len(perm))
		for i, idx := range perm {
			ordered[i] = waypoints[idx]
		}
		cost, _, _, _, _ := optimizer.ScoreRoute(ordered, 0.12, 1.0)
		if cost < minCost {
			minCost = cost
		}
	}

	if math.Abs(bestCost-minCost) > 0.01 {
		t.Errorf("BestRoute returned %.2f, expected %.2f", bestCost, minCost)
	}
}

func TestBestRoute_TwoWaypoints(t *testing.T) {
	waypoints := []models.Waypoint{
		{Name: "A", Lat: 12.97, Lng: 77.59},
		{Name: "B", Lat: 13.08, Lng: 77.70},
	}
	order, segs, cost, toll, fuel, dist := optimizer.BestRoute(waypoints, 0.15, 1.2)
	if len(order) != 2 || len(segs) != 1 {
		t.Errorf("unexpected order/segment lengths")
	}
	if cost != toll+fuel {
		t.Errorf("cost should equal toll+fuel: %.2f != %.2f+%.2f", cost, toll, fuel)
	}
	if dist <= 0 {
		t.Errorf("distance should be positive")
	}
}
