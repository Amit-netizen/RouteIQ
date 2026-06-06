# ⬡ RouteIQ — Real-time Fleet Route Cost Optimizer

> A logistics dispatcher enters a fleet of vehicles and up to 5 waypoints.  
> RouteIQ computes the cheapest route permutation (toll + fuel combined cost),  
> displays it on an interactive Leaflet map, and streams live vehicle movement  
> via **Server-Sent Events (SSE)** — position updates every 2 seconds.

[![CI](https://github.com/amit-netizen/routeiq/actions/workflows/ci.yml/badge.svg)](https://github.com/amit-netizen/routeiq/actions)
![Go](https://img.shields.io/badge/Go-1.22-00ADD8?logo=go)
![Next.js](https://img.shields.io/badge/Next.js-14-black?logo=next.js)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-336791?logo=postgresql)
![MongoDB](https://img.shields.io/badge/MongoDB-7-47A248?logo=mongodb)
![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?logo=docker)

---

## 📸 Screenshots

### Login — JWT Auth
![Login](screenshots/RouteIQ-5.png)

### All 4 Containers Running — Docker Desktop
![Docker Desktop](screenshots/RouteIQ-4.png)

### docker ps — All Services Healthy
![docker ps](screenshots/RouteIQ-3.png)

### Backend Health Check — HTTP 200 + JSON
![Health Check](screenshots/RouteIQ-2.png)

---

## 🏗 Architecture

```
routeiq/
├── backend/                         # Go 1.22 + Gin
│   ├── cmd/server/main.go           # Entry point, routing, CORS
│   └── internal/
│       ├── handlers/                # auth, vehicles, routes, SSE, history, reports
│       ├── models/                  # Shared domain types
│       ├── db/                      # postgres.go + mongo.go
│       └── optimizer/               # Brute-force permutation engine + unit tests
├── frontend/                        # Next.js 14 + TypeScript + Tailwind
│   └── src/
│       ├── app/dispatch/            # Waypoint form + optimization trigger
│       ├── app/live/                # SSE-powered real-time map
│       ├── app/history/             # Past runs (MongoDB)
│       ├── app/reports/             # Chart.js cost analytics
│       ├── components/RouteMap.tsx  # Leaflet map (ssr: false)
│       ├── store/slices/routeSlice  # Redux: waypoints, result, loading
│       └── store/slices/liveSlice   # Redux: SSE status, vehicle positions
├── docker-compose.yml
└── .github/workflows/ci.yml
```

---

## 🔌 API Endpoints

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `POST` | `/auth/register` | ❌ | Create account, returns JWT |
| `POST` | `/auth/login` | ❌ | Login, returns JWT |
| `GET` | `/health` | ❌ | Health check |
| `POST` | `/api/routes/optimize` | ✅ | Brute-force cheapest permutation, persists to PG + Mongo |
| `GET` | `/api/routes/:id` | ✅ | Route detail + cost segments |
| `GET` | `/live/stream/:run_id` | ✅ | **SSE** — vehicle position every 2s |
| `POST` | `/api/vehicles` | ✅ | Create vehicle |
| `GET` | `/api/vehicles` | ✅ | List user vehicles |
| `DELETE` | `/api/vehicles/:id` | ✅ | Delete vehicle |
| `GET` | `/api/history` | ✅ | Past optimization runs (MongoDB) |
| `GET` | `/api/reports/vehicles` | ✅ | Aggregated cost per vehicle (PostgreSQL) |

---

## 🚀 Quick Start

### Prerequisites
- [Docker Desktop](https://www.docker.com/products/docker-desktop/) (with WSL2 on Windows)

### Run

```bash
git clone https://github.com/amit-netizen/routeiq.git
cd routeiq
docker compose up --build
```

| Service | URL |
|---------|-----|
| Frontend | http://localhost:3000 |
| Backend | http://localhost:8080/health |

### Stop

```bash
docker compose down        # keep data
docker compose down -v     # wipe volumes (fresh DB)
```

---

## 🧪 Tests

```bash
# Go — optimizer unit tests
cd backend
go test ./internal/optimizer/... -v

# Go — all with coverage
go test ./... -coverprofile=coverage.out
go tool cover -html=coverage.out

# Frontend — Redux slice tests
cd frontend
npm test -- --coverage --watchAll=false
```

---

## ⚙️ Environment Variables

**Backend** (`backend/.env`):

| Variable | Default | Notes |
|----------|---------|-------|
| `POSTGRES_HOST` | `localhost` | |
| `POSTGRES_USER` | `routeiq` | |
| `POSTGRES_PASSWORD` | `routeiq` | |
| `MONGO_HOST` | `localhost` | |
| `MONGO_USER` | `routeiq` | |
| `MONGO_PASSWORD` | `routeiq` | |
| `JWT_SECRET` | `routeiq-dev-secret` | **Change in production** |
| `PORT` | `8080` | |

**Frontend** (`frontend/.env.local`):

| Variable | Default |
|----------|---------|
| `NEXT_PUBLIC_API_URL` | `http://localhost:8080` |

---

## 💡 Key Design Decisions

**Why SSE over WebSockets?**  
Vehicle tracking is unidirectional — server pushes position updates, client only reads. SSE is simpler, HTTP-native, and auto-reconnects. The Go handler uses a goroutine + `time.Ticker` with `c.Request.Context().Done()` for clean client disconnect detection (no goroutine leaks).

**Why PostgreSQL + MongoDB?**  
Vehicles, routes, and cost segments are relational — fixed schema, JOIN-heavy aggregate queries for reports. Optimization run history is document-shaped — each run has a variable waypoint count and nested result blob, making MongoDB the natural fit. Not "NoSQL is cool" — it's the right tool for variable-structure data.

**Why Redux Toolkit?**  
Two orthogonal state domains: `routeSlice` (waypoints, optimization result, loading) and `liveSlice` (SSE connection status, vehicle positions, progress). Redux makes the SSE → UI data flow explicit and testable in isolation.

**Optimizer correctness**  
Fixes waypoint[0] as depot, permutes the remaining N−1 stops → (N−1)! evaluations. For 5 waypoints: 24 permutations, each scored as `Σ distance × (fuel_rate + toll_rate × toll_multiplier)` using Haversine distance.

---

## 📊 Cost Model

```
segment_cost = dist_km × (fuel_rate + toll_rate × toll_multiplier)

Vehicle class:
  light:  fuel=₹0.10/km, toll×1.0
  medium: fuel=₹0.15/km, toll×1.4
  heavy:  fuel=₹0.22/km, toll×2.0

Toll rate (distance-based simulation):
  <20 km  → ₹1.50/km
  20-60km → ₹2.20/km
  >60 km  → ₹3.00/km
```

---

## 🔐 Auth

1. `POST /auth/register` → bcrypt (cost 12) → PostgreSQL → JWT (HS256, 72h TTL)
2. All `/api/*` routes validated by `JWTMiddleware` (Gin middleware)
3. SSE endpoint: token passed as `?token=<jwt>` query param — `EventSource` API doesn't support custom headers

---

## 🛠 Tech Stack

| Layer | Technology | Why |
|-------|-----------|-----|
| Frontend | Next.js 14 App Router | SSR + TypeScript native |
| State | **Redux Toolkit** | Called out in JD by name |
| Charts | **Chart.js** (react-chartjs-2) | Called out in JD by name |
| Maps | Leaflet + react-leaflet | Lightweight, no API key required |
| Backend | Go 1.22 + Gin | Native goroutines for SSE, low overhead |
| Real-time | **Server-Sent Events** | Called out in JD; right tool for unidirectional stream |
| Relational DB | PostgreSQL 16 | ACID, aggregate queries for reports |
| Document DB | MongoDB 7 | Variable-structure run history |
| Auth | JWT HS256 | Stateless, SSE-compatible |
| Infra | Docker Compose | One-command local environment |
| CI | GitHub Actions | Lint + test on every push |
