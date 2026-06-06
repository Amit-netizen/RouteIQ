package handlers

import (
	"net/http"

	"github.com/amit-netizen/routeiq/internal/db"
	"github.com/amit-netizen/routeiq/internal/models"
	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
)

var fuelRates = map[models.VehicleClass]float64{
	models.VehicleLight:  0.10,
	models.VehicleMedium: 0.15,
	models.VehicleHeavy:  0.22,
}

var tollMults = map[models.VehicleClass]float64{
	models.VehicleLight:  1.0,
	models.VehicleMedium: 1.4,
	models.VehicleHeavy:  2.0,
}

func CreateVehicle(c *gin.Context) {
	userID := c.GetString("user_id")

	var req models.CreateVehicleRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	v := models.Vehicle{
		ID:             uuid.New(),
		Name:           req.Name,
		Class:          req.Class,
		FuelRatePerKm:  fuelRates[req.Class],
		TollMultiplier: tollMults[req.Class],
	}

	uid, err := uuid.Parse(userID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "bad user id"})
		return
	}
	v.UserID = uid

	_, err = db.PG.Exec(
		`INSERT INTO vehicles (id,name,class,fuel_rate_per_km,toll_multiplier,user_id) VALUES ($1,$2,$3,$4,$5,$6)`,
		v.ID, v.Name, v.Class, v.FuelRatePerKm, v.TollMultiplier, v.UserID,
	)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusCreated, v)
}

func ListVehicles(c *gin.Context) {
	userID := c.GetString("user_id")
	var vehicles []models.Vehicle
	if err := db.PG.Select(&vehicles, `SELECT * FROM vehicles WHERE user_id=$1 ORDER BY created_at DESC`, userID); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, vehicles)
}

func DeleteVehicle(c *gin.Context) {
	userID := c.GetString("user_id")
	vehicleID := c.Param("id")

	res, err := db.PG.Exec(`DELETE FROM vehicles WHERE id=$1 AND user_id=$2`, vehicleID, userID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	n, _ := res.RowsAffected()
	if n == 0 {
		c.JSON(http.StatusNotFound, gin.H{"error": "not found"})
		return
	}
	c.JSON(http.StatusOK, gin.H{"deleted": vehicleID})
}
