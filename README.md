# SwiftParcel Courier Booking & Tracking System (SET A)

ITUE301 - Advanced Web Development Frameworks (Open-Book Practical Examination)  
Project: SwiftParcel Courier Booking & Tracking System

## Tech Stack
- Frontend: React (Vite), React Router, Axios
- Backend: Node.js, Express.js
- Database: MongoDB with Mongoose
- Auth/Security: JWT (`jsonwebtoken`), `bcrypt`
- Caching: `node-cache`
- Async Events: Node.js `EventEmitter`

## Project Structure
```text
itue301-exam-D25AIML081-D-batch/
  backend/
    config/
    controllers/
    events/
    listeners/
    middleware/
    models/
    routes/
    .env.example
    seed.js
    server.js
  frontend/
    src/
      components/
      context/
      pages/
      api.js
      App.jsx
    .env.example
  README.md
```

## Setup Instructions

### 1. Prerequisites
- Node.js installed
- MongoDB running locally on `mongodb://localhost:27017`

### 2. Backend Setup
```bash
cd backend
npm install
copy .env.example .env
npm run seed
npm start
```
Backend runs on: `http://localhost:5000`

### 3. Frontend Setup
```bash
cd frontend
npm install
copy .env.example .env
npm run dev
```
Frontend runs on: `http://localhost:5173` (Vite default)

## Environment Variables

### Backend (`backend/.env`)
```env
MONGO_URI=mongodb://localhost:27017/swiftparcel
JWT_SECRET=change_this_to_a_strong_secret
PORT=5000
```

### Frontend (`frontend/.env`)
```env
VITE_API_URL=http://localhost:5000/api/v1
```

## API Endpoints (`/api/v1`)

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| POST | `/auth/register` | Public | Register customer (password hashed, role forced to `customer`) |
| POST | `/auth/login` | Public | Login and receive JWT (`id`, `role`, expiry 1h) |
| GET | `/auth/agents` | Admin | List delivery agents for parcel assignment |
| GET | `/hubs` | Public | List hubs (cached, returns `X-Cache`) |
| PATCH | `/hubs/:id` | Agent / Admin | Toggle hub `isOperational` (invalidates hub cache) |
| POST | `/parcels` | Customer / Admin | Book parcel (server computes charge + trackingId) |
| GET | `/parcels` | Agent / Admin | List parcels (admin: all, agent: assigned deliveries) |
| GET | `/parcels/my` | Customer / Admin | List logged-in user's parcels (newest first) |
| PATCH | `/parcels/:id/cancel` | Owner / Admin | Cancel own booked parcel |
| PATCH | `/parcels/:id/assign` | Admin | Assign or unassign a parcel to a delivery agent |
| PATCH | `/parcels/:id/status` | Agent / Admin | Move parcel status forward only |

## Business Rules Implemented
- Charge formula (server-side): `charge = round((50 + 20 * weightKg) * (serviceType === "express" ? 1.5 : 1))`
- `trackingId` generated as `SP` + timestamp slice + random digits
- Parcel booking allowed only when origin hub exists and is operational
- Cancel allowed only when parcel status is `booked` and requester is owner
- Status flow enforced: `booked -> in-transit -> out-for-delivery -> delivered` (no backward/skip)
- Validation/DB errors mapped to JSON:
  - Mongoose `ValidationError` -> `400`
  - Duplicate key (`11000`) -> `409`
  - Invalid ObjectId (`CastError`) -> `400`

## Middleware (Backend)
- `middleware/requestLogger.js` - global logger (`[METHOD] [PATH] [STATUS] [RESPONSE-TIME ms]`) using `res.on("finish")`
- `middleware/authGuard.js` - verifies Bearer JWT, sets `req.user = { id, role, email }`
- `middleware/authorize.js` - role-based access (`403` on forbidden role)
- `middleware/validateParcel.js` - validates parcel POST body before DB call
- `middleware/errorHandler.js` - 404 handler + global error handler (structured JSON, no stack trace)

## Frontend Features
- Pages: `LandingPage` (`/`), `LoginPage` (`/login`), `BookParcelPage` (`/book`), `MyParcelsPage` (`/my-parcels`), `NotFoundPage`, lazy-loaded `AgentPanel` (`/agent`)
- Reusable components: `NavBar`, `ParcelCard`, `ProtectedRoute`
- Global auth state via `AuthContext` (`customer`, `token`, `role`, `login`, `logout`)
- Protected routes (`/book`, `/my-parcels`) and operations route (`/agent` for `agent` / `admin`)
- `LandingPage` includes live regional hub status and an interactive shipping rate estimator that carries over to `/book`
- `BookParcelPage` uses controlled inputs, weight slider + service tier selector, and derived live estimated charge (not stored as separate state)
- `MyParcelsPage` fetches parcels with Bearer token, handles loading/error/401 logout redirect, interactive KPI status tiles + search + dropdown filter (client-side), and cancel updates state from PATCH response
- `AgentPanel` provides Hub Control (`PATCH /api/v1/hubs/:id`), Admin-to-Agent assignment (`PATCH /api/v1/parcels/:id/assign`), and Parcel Status Management (`GET /api/v1/parcels`, `PATCH /api/v1/parcels/:id/status`)

## Task 5 Evidence (Caching + Events + Scaling)

### A. Cache Behavior (`GET /api/v1/hubs`)
- Cache key: `hubs:all` (node-cache)
- TTL: 60 seconds
- Response header: `X-Cache: MISS` (MongoDB) / `X-Cache: HIT` (cache)
- `PATCH /api/v1/hubs/:id` deletes cache key so next GET is MISS

### B. Response-Time Evidence
| Request | Source | Response Time (ms) |
|---|---|---:|
| GET /api/v1/hubs (1st) | MISS | 2.38 |
| GET /api/v1/hubs (2nd) | MISS | 2.01 |
| GET /api/v1/hubs (3rd) | MISS | 2.11 |
| GET /api/v1/hubs (1st cached) | HIT | 0.43 |
| GET /api/v1/hubs (2nd cached) | HIT | 0.56 |
| GET /api/v1/hubs (3rd cached) | HIT | 0.45 |

**Average MISS:** 2.17 ms  
**Average HIT:** 0.48 ms  
**Interpretation (1 sentence):** HIT responses are faster because the API serves hub data from in-memory node-cache instead of querying MongoDB.

### C. Event-Driven Async Evidence
- `events/parcelEvents.js` exports a shared `EventEmitter` instance
- `listeners/notificationListener.js` listens for `parcel-booked`, logs `[NOTIFY] start` and `[NOTIFY] done` with timestamps, simulates 2s SMS delay
- Listener errors are caught/logged (server does not crash)
- `POST /api/v1/parcels` emits event after save and returns 201 without waiting for notification
- Console evidence to capture for report: requestLogger line for `POST /api/v1/parcels` appears before `[NOTIFY] done`

### D. Scaling Analysis (3 instances behind load balancer)
With 3 backend instances, in-memory `node-cache` becomes inconsistent because each instance keeps its own cache (a hub update invalidates only one instance's cache, so others may serve stale data). The in-process `EventEmitter` also breaks because events/listeners exist only inside the process that handled the request, so background work is not shared or reliable across instances. Replace `node-cache` with a shared cache like Redis, and replace the in-process emitter with a durable message broker/queue (e.g., RabbitMQ, Redis Streams, or BullMQ) so stateless API instances can scale horizontally and workers process events reliably.

## Task 2 Performance Evidence (Lazy Loading)

### Bundle Size Comparison (Vite build)
| Build | Main JS Bundle | AgentPanel Chunk |
|---|---|---|
| Before lazy loading (`AgentPanel` imported directly) | `dist/assets/index-CwkuQUg3.js` = 330.38 kB (gzip 106.78 kB) | None |
| After lazy loading (`React.lazy` + `Suspense`) | `dist/assets/index-A0v-mMZL.js` = 347.02 kB (gzip 111.08 kB) | `dist/assets/AgentPanel-BVq2pAOC.js` = 10.42 kB (gzip 2.97 kB) |

**Observation:** After lazy loading, `AgentPanel` is emitted as a separate chunk and is downloaded only when `/agent` is opened (verify in DevTools Network on Slow 3G).

## Richardson Maturity Model (Task 3)
This API reaches **Richardson Maturity Model Level 2**. It uses resource-based URIs under `/api/v1` (e.g., `/hubs`, `/parcels`, `/parcels/my`) and proper HTTP verbs (`GET`, `POST`, `PATCH`) with meaningful status codes (200/201/400/401/403/404/409/500). It does not implement hypermedia controls (HATEOAS), so it is not Level 3.


