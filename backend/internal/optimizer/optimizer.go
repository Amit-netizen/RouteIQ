package optimizer

import (
	"math"

	"github.com/amit-netizen/routeiq/internal/models"
)

// HaversineKm returns the great-circle distance in km between two lat/lng points.
func HaversineKm(lat1, lng1, lat2, lng2 float64) float64 {
	const R = 6371.0
	dLat := toRad(lat2 - lat1)
	dLng := toRad(lng2 - lng1)
	a := math.Sin(dLat/2)*math.Sin(dLat/2) +
		math.Cos(toRad(lat1))*math.Cos(toRad(lat2))*
			math.Sin(dLng/2)*math.Sin(dLng/2)
	c := 2 * math.Atan2(math.Sqrt(a), math.Sqrt(1-a))
	return R * c
}

func toRad(deg float64) float64 { return deg * math.Pi / 180 }

// tollRateForSegment returns a simulated toll rate (₹/km) based on distance.
// In production this would call a real toll API.
func tollRateForSegment(distKm float64) float64 {
	switch {
	case distKm < 20:
		return 1.5
	case distKm < 60:
		return 2.2
	default:
		return 3.0
	}
}

// ScoreRoute computes total cost for a given ordered waypoints list.
func ScoreRoute(waypoints []models.Waypoint, fuelRate, tollMultiplier float64) (
	totalCost, totalToll, totalFuel, totalDist float64,
	segments []models.RouteSegment,
) {
	for i := 0; i < len(waypoints)-1; i++ {
		from := waypoints[i]
		to := waypoints[i+1]
		dist := HaversineKm(from.Lat, from.Lng, to.Lat, to.Lng)
		tollRate := tollRateForSegment(dist) * tollMultiplier
		toll := dist * tollRate
		fuel := dist * fuelRate

		segments = append(segments, models.RouteSegment{
			FromName:     from.Name,
			ToName:       to.Name,
			DistanceKm:   dist,
			TollCost:     math.Round(toll*100) / 100,
			FuelCost:     math.Round(fuel*100) / 100,
			SegmentOrder: i,
		})
		totalDist += dist
		totalToll += toll
		totalFuel += fuel
	}
	totalCost = math.Round((totalToll+totalFuel)*100) / 100
	totalToll = math.Round(totalToll*100) / 100
	totalFuel = math.Round(totalFuel*100) / 100
	totalDist = math.Round(totalDist*100) / 100
	return
}

// Permute generates all permutations of indices (fixing first index = 0 to keep start fixed).
func Permute(n int) [][]int {
	if n <= 1 {
		return [][]int{{0}}
	}
	// Fix the first waypoint as the depot; permute the rest
	rest := make([]int, n-1)
	for i := range rest {
		rest[i] = i + 1
	}
	perms := permutations(rest)
	result := make([][]int, len(perms))
	for i, p := range perms {
		result[i] = append([]int{0}, p...)
	}
	return result
}

func permutations(arr []int) [][]int {
	if len(arr) == 0 {
		return [][]int{{}}
	}
	var result [][]int
	for i, v := range arr {
		rest := make([]int, 0, len(arr)-1)
		rest = append(rest, arr[:i]...)
		rest = append(rest, arr[i+1:]...)
		for _, perm := range permutations(rest) {
			result = append(result, append([]int{v}, perm...))
		}
	}
	return result
}

// BestRoute returns the cheapest-cost ordering of the given waypoints.
func BestRoute(waypoints []models.Waypoint, fuelRate, tollMultiplier float64) (
	bestOrder []models.Waypoint,
	bestSegments []models.RouteSegment,
	bestCost, bestToll, bestFuel, bestDist float64,
) {
	perms := Permute(len(waypoints))
	bestCost = math.MaxFloat64

	for _, perm := range perms {
		ordered := make([]models.Waypoint, len(perm))
		for i, idx := range perm {
			ordered[i] = waypoints[idx]
		}
		cost, toll, fuel, dist, segs := ScoreRoute(ordered, fuelRate, tollMultiplier)
		if cost < bestCost {
			bestCost = cost
			bestToll = toll
			bestFuel = fuel
			bestDist = dist
			bestOrder = ordered
			bestSegments = segs
		}
	}
	return
}
