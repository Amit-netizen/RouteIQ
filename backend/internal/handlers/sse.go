package handlers

import (
	"context"
	"encoding/json"
	"fmt"
	"math"
	"net/http"
	"time"

	"github.com/amit-netizen/routeiq/internal/db"
	"github.com/amit-netizen/routeiq/internal/models"
	"github.com/gin-gonic/gin"
	"go.mongodb.org/mongo-driver/bson"
)

// LiveStreamHandler streams vehicle position updates over SSE.
// A goroutine interpolates coordinates between waypoints every 2 seconds.
// Client disconnect is detected via c.Request.Context().Done().
func LiveStreamHandler(c *gin.Context) {
	runID := c.Param("run_id")

	// Fetch run from MongoDB to get waypoints + vehicle_id
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	var run models.OptimizationRun
	err := db.GetRunsCollection().FindOne(ctx, bson.M{"run_id": runID}).Decode(&run)
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "run not found"})
		return
	}

	waypoints := run.Waypoints
	vehicleID := run.VehicleID

	// SSE headers
	c.Header("Content-Type", "text/event-stream")
	c.Header("Cache-Control", "no-cache")
	c.Header("Connection", "keep-alive")
	c.Header("X-Accel-Buffering", "no") // disable nginx buffering

	ticker := time.NewTicker(2 * time.Second)
	defer ticker.Stop()

	// Total interpolation steps per segment
	const stepsPerSegment = 10
	totalSteps := (len(waypoints) - 1) * stepsPerSegment
	step := 0

	writeEvent := func(payload interface{}) {
		data, _ := json.Marshal(payload)
		fmt.Fprintf(c.Writer, "data: %s\n\n", data)
		c.Writer.Flush()
	}

	// Send an initial "connected" heartbeat
	writeEvent(map[string]string{"type": "connected", "run_id": runID})

	for {
		select {
		case <-ticker.C:
			if step >= totalSteps {
				// Arrived at final destination
				last := waypoints[len(waypoints)-1]
				writeEvent(models.PositionUpdate{
					VehicleID: vehicleID,
					Lat:       last.Lat,
					Lng:       last.Lng,
					Progress:  1.0,
					Segment:   len(waypoints) - 2,
					Done:      true,
				})
				return
			}

			segIdx := step / stepsPerSegment
			stepInSeg := step % stepsPerSegment

			from := waypoints[segIdx]
			to := waypoints[segIdx+1]
			t := float64(stepInSeg) / float64(stepsPerSegment)

			lat := lerp(from.Lat, to.Lat, t)
			lng := lerp(from.Lng, to.Lng, t)
			progress := float64(step) / float64(totalSteps)

			writeEvent(models.PositionUpdate{
				VehicleID: vehicleID,
				Lat:       roundTo6(lat),
				Lng:       roundTo6(lng),
				Progress:  math.Round(progress*100) / 100,
				Segment:   segIdx,
				Done:      false,
			})
			step++

		case <-c.Request.Context().Done():
			// Client disconnected cleanly
			return
		}
	}
}

func lerp(a, b, t float64) float64 { return a + (b-a)*t }
func roundTo6(v float64) float64   { return math.Round(v*1e6) / 1e6 }
