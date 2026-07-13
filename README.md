# Quantum Autonomous Green Logistics System (QAGLS)

> "An AI and Quantum-powered logistics platform that predicts, adapts, and optimizes delivery operations in real time for a sustainable future."

QAGLS is a full-stack, enterprise-grade logistics command center designed for international hackathons. It integrates classical algorithms and quantum computing simulations to solve the Capacitated Vehicle Routing Problem (CVRP), orchestrating fleets dynamically in response to vehicle hardware breakdowns, road closures, and natural disasters.

---

## Core Features

- ⚛️ **Quantum Optimization (QUBO & QAOA):** Translates CVRP into Quadratic Unconstrained Binary Optimization matrices. Uses a gate-model QAOA statevector simulation in NumPy to compute optimal vehicle clusters.
- ⚡ **Self-Healing Logistics Network:** Live "Detect ➔ Negotiate ➔ Optimize ➔ Reassign ➔ Recover" state machine triggered by simulated vehicle breakdowns or closures. Nearby vehicles automatically inherit disrupted cargo assignments.
- 🌪️ **Global Disaster Mode:** Emergency override mapping to bypass hazard coordinates, re-route deliveries, and automatically elevate medical and food cargo to emergency status.
- 🔋 **Battery-Aware EV Routing:** Decides charging stops, energy expenditure rates, and delivery schedules considering battery depletion thresholds.
- 🖥️ **Enterprise Digital Twin:** Replicas of active vehicle telemetry, inventory tracking across depots, and "what-if" scenario sandboxing.
- 📊 **Carbon Offset Analytics:** Recharts visualizations detailing emissions saved by EVs, total diesel offset, and equivalent trees offset.

---

## Tech Stack

- **Frontend:** React, Vite, TypeScript, Tailwind CSS, Zustand, Recharts, Leaflet Maps, Framer Motion, Lucide Icons.
- **Backend:** Python FastAPI, MongoDB, Motor (Async Driver), Pydantic, WebSockets (for live log streams), Celery, Redis.

---

## Development credentials

For local evaluation, the database automatically seeds the following credentials:
- **Operations Manager:** `ops@qagls.com` (password: `ops123`) - *Recommended for full access*
- **Admin:** `admin@qagls.com` (password: `admin123`)
- **Fleet Manager:** `fleet@qagls.com` (password: `fleet123`)
- **Executive:** `executive@qagls.com` (password: `exec123`)

---

## Quick Start (Docker Compose)

The easiest way to spin up the database, cache, backend api, and frontend web server is using Docker:

```bash
# Build and run the entire stack
docker-compose up --build
```

- **Frontend Interface:** http://localhost (Port 80)
- **FastAPI Backend Swagger Docs:** http://localhost:8000/docs
- **Websocket Broadcast Channel:** ws://localhost:8000/ws

---

## Running Locally (Without Docker)

### Prerequisites
1. **Python 3.10+** installed.
2. **Node.js v18+** installed.
3. **MongoDB** running locally on port 27017 (The backend has a **graceful fallback to an in-memory mock database** if MongoDB is not running, so you can test the code immediately without installing databases!).

### 1. Backend Service setup
```bash
# Navigate to backend
cd backend

# Create virtual environment (Optional)
python -m venv venv
source venv/bin/activate  # Or `venv\Scripts\activate` on Windows

# Install packages
pip install -r requirements.txt

# Start the API server
uvicorn app.main:app --reload --port 8000
```

### 2. Frontend Interface setup
```bash
# Navigate to frontend
cd frontend

# Install node packages
npm install --legacy-peer-deps

# Start Vite hot-reload server
npm run dev
```

- Access the frontend dashboard at: **http://localhost:5173**
