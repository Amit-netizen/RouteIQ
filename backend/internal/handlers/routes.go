package handlers

import (
	"context"
	"net/http"
	"time"

	"github.com/amit-netizen/routeiq/internal/db"
	"github.com/amit-netizen/routeiq/internal/models"
	"github.com/amit-netizen/routeiq/internal/optimizer"
	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
)

func OptimizeRoute(c *gin.Context) {
	userID := c.GetString("user_id")

	var req models.OptimizeRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// Fetch vehicle
	var vehicle models.Vehicle
	if err := db.PG.Get(&vehicle, `SELECT * FROM vehicles WHERE id=$1`, req.VehicleID); err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "vehicle not found"})
		return
	}

	// Run optimizer
	bestOrder, bestSegments, bestCost, bestToll, bestFuel, bestDist :=
		optimizer.BestRoute(req.Waypoints, vehicle.FuelRatePerKm, vehicle.TollMultiplier)

	// Persist route to PostgreSQL
	runID := uuid.New()
	routeID := uuid.New()

	tx, err := db.PG.Beginx()
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "tx begin"})
		return
	}
	defer tx.Rollback()

	_, err = tx.Exec(
		`INSERT INTO routes (id,run_id,vehicle_id,total_cost,total_toll,total_fuel,total_dist_km)
		 VALUES ($1,$2,$3,$4,$5,$6,$7)`,
		routeID, runID, vehicle.ID, bestCost, bestToll, bestFuel, bestDist,
	)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	for i := range bestSegments {
		bestSegments[i].ID = uuid.New()
		bestSegments[i].RouteID = routeID
		_, err = tx.Exec(
			`INSERT INTO route_segments (id,route_id,from_name,to_name,distance_km,toll_cost,fuel_cost,segment_order)
			 VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
			bestSegments[i].ID, routeID,
			bestSegments[i].FromName, bestSegments[i].ToName,
			bestSegments[i].DistanceKm, bestSegments[i].TollCost,
			bestSegments[i].FuelCost, bestSegments[i].SegmentOrder,
		)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
			return
		}
	}

	if err := tx.Commit(); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "commit failed"})
		return
	}

	// Persist full run document to MongoDB
	runDoc := models.OptimizationRun{
		RunID:     runID.String(),
		UserID:    userID,
		VehicleID: vehicle.ID.String(),
		Waypoints: req.Waypoints,
		Result: map[string]interface{}{
			"order":      bestOrder,
			"total_cost": bestCost,
			"total_toll": bestToll,
			"total_fuel": bestFuel,
			"total_dist": bestDist,
		},
		CreatedAt: time.Now(),
	}
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()
	db.GetRunsCollection().InsertOne(ctx, runDoc)

	c.JSON(http.StatusOK, models.OptimizeResponse{
		RunID:     runID.String(),
		RouteID:   routeID.String(),
		Order:     bestOrder,
		Segments:  bestSegments,
		TotalCost: bestCost,
		TotalToll: bestToll,
		TotalFuel: bestFuel,
		TotalDist: bestDist,
	})
}

func GetRoute(c *gin.Context) {
	routeID := c.Param("id")

	var route models.Route
	if err := db.PG.Get(&route, `SELECT * FROM routes WHERE id=$1`, routeID); err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "route not found"})
		return
	}

	var segments []models.RouteSegment
	db.PG.Select(&segments, `SELECT * FROM route_segments WHERE route_id=$1 ORDER BY segment_order`, routeID)
	route.Segments = segments

	c.JSON(http.StatusOK, route)
}
