package db

import (
	"context"
	"fmt"
	"log"
	"time"

	"go.mongodb.org/mongo-driver/bson"
	"go.mongodb.org/mongo-driver/mongo"
	"go.mongodb.org/mongo-driver/mongo/options"
)

var Mongo *mongo.Client
var MongoDB *mongo.Database

func InitMongo() {
	uri := fmt.Sprintf("mongodb://%s:%s@%s:%s",
		getEnv("MONGO_USER", "routeiq"),
		getEnv("MONGO_PASSWORD", "routeiq"),
		getEnv("MONGO_HOST", "localhost"),
		getEnv("MONGO_PORT", "27017"),
	)

	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()

	var err error
	Mongo, err = mongo.Connect(ctx, options.Client().ApplyURI(uri))
	if err != nil {
		log.Fatalf("mongo connect error: %v", err)
	}

	if err = Mongo.Ping(ctx, nil); err != nil {
		log.Fatalf("mongo ping error: %v", err)
	}

	MongoDB = Mongo.Database(getEnv("MONGO_DB", "routeiq"))

	// Create index on run_id for fast lookups
	col := MongoDB.Collection("optimization_runs")
	col.Indexes().CreateOne(ctx, mongo.IndexModel{
		Keys:    bson.D{{Key: "run_id", Value: 1}},
		Options: options.Index().SetUnique(true),
	})
	col.Indexes().CreateOne(ctx, mongo.IndexModel{
		Keys: bson.D{{Key: "user_id", Value: 1}, {Key: "created_at", Value: -1}},
	})

	log.Println("✅ MongoDB connected")
}

func GetRunsCollection() *mongo.Collection {
	return MongoDB.Collection("optimization_runs")
}
