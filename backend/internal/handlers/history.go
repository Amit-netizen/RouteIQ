package handlers

import (
	"context"
	"net/http"
	"time"

	"github.com/amit-netizen/routeiq/internal/db"
	"github.com/amit-netizen/routeiq/internal/models"
	"github.com/gin-gonic/gin"
	"go.mongodb.org/mongo-driver/bson"
	"go.mongodb.org/mongo-driver/mongo/options"
)

// GetHistory returns past optimization runs for the authenticated user (MongoDB).
func GetHistory(c *gin.Context) {
	userID := c.GetString("user_id")

	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()

	opts := options.Find().
		SetSort(bson.D{{Key: "created_at", Value: -1}}).
		SetLimit(50)

	cursor, err := db.GetRunsCollection().Find(ctx, bson.M{"user_id": userID}, opts)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	defer cursor.Close(ctx)

	var runs []models.OptimizationRun
	if err := cursor.All(ctx, &runs); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	if runs == nil {
		runs = []models.OptimizationRun{}
	}
	c.JSON(http.StatusOK, runs)
}

// GetVehicleReport returns aggregated cost data per vehicle for the authenticated user.
func GetVehicleReport(c *gin.Context) {
	userID := c.GetString("user_id")
	vehicleID := c.Param("id")

	// Verify vehicle belongs to user
	var count int
	db.PG.Get(&count, `SELECT COUNT(*) FROM vehicles WHERE id=$1 AND user_id=$2`, vehicleID, userID)
	if count == 0 {
		c.JSON(http.StatusNotFound, gin.H{"error": "vehicle not found"})
		return
	}

	var report models.VehicleReport
	err := db.PG.Get(&report, `
		SELECT
			v.id::text   AS vehicle_id,
			v.name       AS vehicle_name,
			COUNT(r.id)  AS total_runs,
			COALESCE(SUM(r.total_cost),0)     AS total_cost,
			COALESCE(SUM(r.total_toll),0)     AS total_toll,
			COALESCE(SUM(r.total_fuel),0)     AS total_fuel,
			COALESCE(SUM(r.total_dist_km),0)  AS total_dist_km
		FROM vehicles v
		LEFT JOIN routes r ON r.vehicle_id = v.id
		WHERE v.id=$1
		GROUP BY v.id, v.name
	`, vehicleID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, report)
}

// GetAllVehicleReports returns aggregated stats for all vehicles of the user.
func GetAllVehicleReports(c *gin.Context) {
	userID := c.GetString("user_id")

	var reports []models.VehicleReport
	err := db.PG.Select(&reports, `
		SELECT
			v.id::text   AS vehicle_id,
			v.name       AS vehicle_name,
			COUNT(r.id)  AS total_runs,
			COALESCE(SUM(r.total_cost),0)     AS total_cost,
			COALESCE(SUM(r.total_toll),0)     AS total_toll,
			COALESCE(SUM(r.total_fuel),0)     AS total_fuel,
			COALESCE(SUM(r.total_dist_km),0)  AS total_dist_km
		FROM vehicles v
		LEFT JOIN routes r ON r.vehicle_id = v.id
		WHERE v.user_id=$1
		GROUP BY v.id, v.name
		ORDER BY total_cost DESC
	`, userID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	if reports == nil {
		reports = []models.VehicleReport{}
	}
	c.JSON(http.StatusOK, reports)
}
