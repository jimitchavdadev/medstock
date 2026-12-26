# MedStock — Medicine Supply Intelligence & FEFO Inventory Platform

![FastAPI](https://img.shields.io/badge/FastAPI-Python%203.12+-009688?style=flat-square&logo=fastapi&logoColor=white)
![React](https://img.shields.io/badge/React-19%20%2B%20Vite%206-61DAFB?style=flat-square&logo=react&logoColor=black)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-4169E1?style=flat-square&logo=postgresql&logoColor=white)
![scikit-learn](https://img.shields.io/badge/scikit--learn-Ridge%20Forecasting-F7931E?style=flat-square&logo=scikitlearn&logoColor=white)
![Celery](https://img.shields.io/badge/Celery%20%2B%20Redis-Worker-37814A?style=flat-square&logo=celery&logoColor=white)

**MedStock** is a hospital pharmacy inventory and supply-intelligence platform designed to prevent stock-outs and expiry wastage. It combines **First-Expired, First-Out (FEFO)** batch dispensing under PostgreSQL row-level locks (`SELECT ... FOR UPDATE`), **Pandas + scikit-learn Ridge regression** consumption forecasting with supplier lead-time reorder recommendations, multi-step purchase order approvals, and physical stock cycle reconciliation.

---

## Table of Contents

- [Real-World Problem & Value Proposition](#real-world-problem--value-proposition)
- [Key Capabilities](#key-capabilities)
- [Application Screenshots](#application-screenshots)
- [Technology Stack](#technology-stack)
- [System Architecture](#system-architecture)
- [Major Workflows](#major-workflows)
- [Core Modules & Directory Structure](#core-modules--directory-structure)
- [Database & Data Model Overview](#database--data-model-overview)
- [API & Integration Overview](#api--integration-overview)
- [Authentication & Security Approach](#authentication--security-approach)
- [Installation & Local Setup](#installation--local-setup)
- [Environment Configuration](#environment-configuration)
- [Running the Application](#running-the-application)
- [Running Automated Tests](#running-automated-tests)
- [Verification Results](#verification-results)
- [Limitations & Known Issues](#limitations--known-issues)
- [Development Roadmap](#development-roadmap)
- [Documentation Index](#documentation-index)
- [Contributing](#contributing)

---

## Real-World Problem & Value Proposition

Hospital pharmacies lose significant budget to expired stock while simultaneously facing critical shortages on fast-moving medications. MedStock addresses both sides:

- **Concurrency-Safe FEFO Dispensing**: Deducts units from active batches ordered by earliest `expiry_date` inside PostgreSQL `with_for_update()` transactions, preventing negative balances or concurrent double-dispenses.
- **Data-Driven Reorder Intelligence**: Fits a `scikit-learn` Ridge regression model over historical dispensing logs (`ConsumptionLog`) with supplier lead-time buffers to surface reorder quantities and days-of-cover.
- **Expiry Risk Alerts & Purchase Approvals**: Flags batches expiring within configurable windows (`1..365` days) and enforces `PENDING -> APPROVED -> RECEIVED` procurement workflows.

---

## Key Capabilities

| Capability | Description | Verification Status |
|---|---|---|
| **Demand & Expiry Intelligence** | Per-SKU consumption forecasting (`Ridge`), stock-out risk bands, and expiring batch alerts. | Verified (Pytest + Playwright E2E) |
| **Batches & FEFO Dispense** | Receive new lots (whitespace-trimmed duplicate checks) and dispense quantities strictly by earliest expiry. | Verified (Pytest + Playwright E2E) |
| **Purchase Order Lifecycle** | Submit reorder requests, approve/reject as `APPROVER`/`PHARMACY_ADMIN`, and receive shipments into inventory lots under row locks. | Verified (Pytest + Playwright E2E) |
| **Stock Reconciliation** | Record physical cycle counts, compute system-vs-physical variance, and adjust batch quantities transactionally. | Verified (Pytest + Playwright E2E) |
| **Background Expiry Sweep** | Celery worker task (`celery_app.py`) for periodic expiry alert scanning via Redis broker. | Verified (Code + Broker connectivity; worker optional in quick start) |

---

## Application Screenshots

All screenshots below were captured directly from the live React + FastAPI + PostgreSQL stack using headless Chromium.

| Sign-In Screen | Demand & Expiry Intelligence |
|---|---|
| ![MedStock Login](docs/assets/screenshots/login.png) | ![MedStock Demand Intel](docs/assets/screenshots/demand-expiry-intel.png) |

| Batches & FEFO Dispense | Purchase Order Approvals |
|---|---|
| ![MedStock FEFO](docs/assets/screenshots/batches-fefo.png) | ![MedStock Purchase Orders](docs/assets/screenshots/purchase-approvals.png) |

| Stock Reconciliation | Mobile Responsive Layout (`390x844`) |
|---|---|
| ![MedStock Reconciliation](docs/assets/screenshots/stock-reconciliation.png) | ![MedStock Mobile](docs/assets/screenshots/mobile-dashboard.png) |

---

## Technology Stack

- **Frontend**: React 19, Vite 6, TypeScript 5.6, TanStack Query v5, Tailwind CSS v4, Lucide React
- **Backend**: FastAPI, SQLAlchemy 2, Pydantic v2, Pandas, `scikit-learn`, PyJWT, `bcrypt`, Celery
- **Data & Broker**: PostgreSQL 16 (`5502`), Redis 7 (`6382`)
- **Testing**: Pytest, FastAPI `TestClient`, Playwright (headless Chromium)

---

## System Architecture

```mermaid
flowchart LR
    UI["React 19 + Vite UI (:4102)"] -->|REST + JWT Bearer| API["FastAPI API (:8102)"]
    API -->|SQLAlchemy with_for_update| PG[("PostgreSQL 16 (:5502)")]
    API -->|Pandas + Ridge| ML["Forecasting Engine"]
    API -->|Enqueue Tasks| REDIS[("Redis 7 (:6382)")]
    REDIS --> CELERY["Celery Worker\nExpiry Sweep"]
```

---

## Major Workflows

1. **Receive Lot -> FEFO Dispense**:
   - Receiving a lot trims `lot_number`, enforces uniqueness (`409` on duplicate), and creates an active `BatchLot`.
   - Dispensing locks candidate lots with `with_for_update()`, deducts from the earliest-expiring non-expired lots, and writes a `ConsumptionLog` entry.
2. **Reorder Request -> Approval -> Shipment Receipt**:
   - Staff submit a `PurchaseOrder` (`PENDING`); an `APPROVER` or `PHARMACY_ADMIN` approves it; receiving it locks the PO row (`with_for_update()`), marks it `RECEIVED`, and mints a UUID-backed `BatchLot`.

---

## Core Modules & Directory Structure

```text
medstock/
├── backend/
│   ├── app/
│   │   ├── main.py                  # FastAPI app, CORS, /api/health, routers
│   │   ├── models.py                # SQLAlchemy ORM models
│   │   ├── schemas.py               # Pydantic request/response schemas & bounds
│   │   ├── auth.py                  # bcrypt & PyJWT authentication + RBAC
│   │   ├── forecasting.py           # Pandas + scikit-learn Ridge demand model
│   │   ├── celery_app.py            # Celery worker & expiry sweep task
│   │   ├── seed.py                  # Idempotent demo pharmacy catalog & users
│   │   └── routers/                 # Inventory, FEFO, PO, reconciliation endpoints
│   └── tests/test_api_integration.py# Pytest integration suite
├── frontend/
│   ├── src/                         # Modular React 19 + TanStack Query tabs
│   └── e2e/medstock.spec.ts         # Playwright E2E suite
├── docs/                            # Audit, architecture, security & test reports
├── docker-compose.yml               # Postgres, Redis, backend, worker, frontend
└── docker-compose.host.yml          # Host-network override
```

---

## Database & Data Model Overview

SQLAlchemy models (`backend/app/models.py`):
- `User`, `Supplier`, `Medicine` (unique `sku`)
- `BatchLot` (unique `lot_number`, `expiry_date`, `quantity_on_hand`, FK to `Medicine`)
- `ConsumptionLog`, `PurchaseOrder` (unique `po_number`), `StockReconciliation`

---

## API & Integration Overview

- `GET /api/health` — Checks PostgreSQL and Redis connectivity
- `POST /api/auth/login` — Issues JWT access token
- `GET /api/medicines`, `GET /api/batches`, `POST /api/batches`
- `POST /api/dispense` — Transactional FEFO batch deduction
- `GET /api/intelligence/forecast`, `GET /api/intelligence/expiring?window_days=60`
- `GET/POST /api/purchase-orders`, `PATCH /api/purchase-orders/{id}/decide`, `POST /api/purchase-orders/{id}/receive`
- `GET/POST /api/reconciliations`

---

## Authentication & Security Approach

- **Implemented Controls**: `bcrypt` password hashing, PyJWT bearer tokens, role-based access guards (`PHARMACY_ADMIN`, `APPROVER`, `INVENTORY_CLERK`), explicit CORS origin list, and Pydantic bounds validation (`window_days` in `1..365`, positive quantities).
- **Demo Accounts** (Password: `MedStock!2026`):
  - `admin@medstock.local` (`PHARMACY_ADMIN`)
  - `approver@medstock.local` (`APPROVER`)
  - `clerk@medstock.local` (`INVENTORY_CLERK`)

---

## Installation & Local Setup

```bash
cp .env.example .env
docker compose -f docker-compose.yml -f docker-compose.host.yml up -d postgres redis

cd backend
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt
.venv/bin/python -m app.seed
cd ..

cd frontend && npm install && cd ..
```

---

## Environment Configuration

| Variable | Default | Description |
|---|---|---|
| `POSTGRES_PORT` | `5502` | PostgreSQL port |
| `REDIS_PORT` | `6382` | Redis port |
| `API_PORT` | `8102` | FastAPI port |
| `DATABASE_URL` | `postgresql+psycopg2://medstock:medstock_dev_secret@127.0.0.1:5502/medstock` | SQLAlchemy URL |
| `JWT_SECRET` | Dev fallback in `.env.example` | Replace with strong secret in production |

---

## Running the Application

```bash
# Terminal 1: FastAPI backend (http://127.0.0.1:8102)
cd backend && .venv/bin/python -m uvicorn app.main:app --host 127.0.0.1 --port 8102

# Terminal 2: React frontend (http://127.0.0.1:4102)
cd frontend && npm run dev

# Optional Terminal 3: Celery background worker
cd backend && .venv/bin/python -m celery -A app.celery_app.celery worker --loglevel=info
```

---

## Running Automated Tests

```bash
# Backend Pytest integration suite
cd backend && .venv/bin/python -m pytest -v

# Frontend TypeScript check, Vite build, and Playwright E2E
cd ../frontend
npm run lint && npm run build
npm run test:e2e
```

---

## Verification Results

- **Backend Pytest (`pytest -v`)**: `4/4` integration tests passed against live PostgreSQL.
- **Frontend Build**: `tsc -b && vite build` succeeded cleanly.
- **Playwright E2E (`medstock.spec.ts`)**: `1/1` full scenario passed across desktop (`1440x900`), tablet (`768x1024`), and mobile (`390x844`) with zero horizontal overflow and zero console/page errors.
- **Audit Gate**: **D — Demonstration Ready** (see [FINAL_QUALITY_REPORT.md](docs/FINAL_QUALITY_REPORT.md)).

---

## Limitations & Known Issues

- **Token Storage & Rate Limiting**: JWT is stored in `localStorage`; login endpoints do not yet enforce brute-force rate limiting.
- **Schema Management**: Uses SQLAlchemy `create_all` on startup rather than versioned Alembic migrations.
- **N+1 Supplier Lookup**: `list_medicines` queries `Supplier` per medicine row instead of eager-loading via `selectinload`.
- **Formulary CRUD**: No UI form exists yet for adding new medicines or suppliers; PO receipt auto-generates lot metadata rather than prompting for custom lot/expiry inputs.

---

## Development Roadmap

1. Add Alembic schema migrations and eager-load suppliers (`selectinload`).
2. Move JWT storage to `HttpOnly` cookies and add login rate limiting.
3. Add UI modals for custom lot/expiry entry on PO receipt and formulary/supplier management.

---

## Documentation Index

- [API.md](API.md) · [DATABASE.md](DATABASE.md) · [SYSTEM_DESIGN.md](SYSTEM_DESIGN.md) · [DEPLOYMENT.md](DEPLOYMENT.md)
- [Initial Audit Report](docs/AUDIT_REPORT.md) · [Feature Verification Matrix](docs/FEATURE_VERIFICATION_MATRIX.md) · [Defect Register](docs/DEFECT_REGISTER.md)
- [Security Audit](docs/SECURITY_AUDIT.md) · [E2E Test Report](docs/E2E_TEST_REPORT.md) · [Final Quality Report](docs/FINAL_QUALITY_REPORT.md)

---

## Contributing

1. Branch from `dev` (`git checkout -b feat/<topic>`).
2. Keep Python and React/TS modules under 200 lines.
3. Run `pytest` and `playwright test` before submitting a pull request.

## License

Copyright 2026 Jimit Chavda. Licensed under the [Apache License, Version 2.0](LICENSE).
