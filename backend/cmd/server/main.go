package main

import (
	"log"
	"os"

	"github.com/amit-netizen/routeiq/internal/db"
	"github.com/amit-netizen/routeiq/internal/handlers"
	"github.com/gin-contrib/cors"
	"github.com/gin-gonic/gin"
	"github.com/joho/godotenv"
)

func main() {
	// Load .env if present (dev mode)
	if err := godotenv.Load(); err != nil {
		log.Println("no .env file found, reading from environment")
	}

	db.InitPostgres()
	db.InitMongo()

	r := gin.Default()

	// CORS — allow Next.js dev server
	r.Use(cors.New(cors.Config{
		AllowOrigins:     []string{"http://localhost:3000", "http://localhost:3001"},
		AllowMethods:     []string{"GET", "POST", "PUT", "DELETE", "OPTIONS"},
		AllowHeaders:     []string{"Origin", "Content-Type", "Authorization"},
		ExposeHeaders:    []string{"Content-Type"},
		AllowCredentials: true,
	}))

	// ── Public routes ──────────────────────────────────────
	auth := r.Group("/auth")
	{
		auth.POST("/register", handlers.Register)
		auth.POST("/login", handlers.Login)
	}

	r.GET("/health", func(c *gin.Context) {
		c.JSON(200, gin.H{"status": "ok", "service": "routeiq-backend"})
	})

	// ── Protected routes ──────────────────────────────────
	api := r.Group("/api", handlers.JWTMiddleware())
	{
		// Vehicles
		api.POST("/vehicles", handlers.CreateVehicle)
		api.GET("/vehicles", handlers.ListVehicles)
		api.DELETE("/vehicles/:id", handlers.DeleteVehicle)

		// Route optimization
		api.POST("/routes/optimize", handlers.OptimizeRoute)
		api.GET("/routes/:id", handlers.GetRoute)

		// History (MongoDB)
		api.GET("/history", handlers.GetHistory)

		// Reports (PostgreSQL aggregates)
		api.GET("/reports/vehicles", handlers.GetAllVehicleReports)
		api.GET("/reports/vehicle/:id", handlers.GetVehicleReport)
	}

	// SSE — separate group so we can tune middleware
	// JWT check inline in handler if needed; for demo we allow with token param
	r.GET("/live/stream/:run_id", handlers.JWTMiddleware(), handlers.LiveStreamHandler)

	port := os.Getenv("PORT")
	if port == "" {
		port = "8080"
	}
	log.Printf("🚀 RouteIQ backend listening on :%s", port)
	if err := r.Run(":" + port); err != nil {
		log.Fatalf("server error: %v", err)
	}
}
