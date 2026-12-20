# Development and Setup — MedStock: Medicine Supply Intelligence (H02)

**Verification Status:** `IMPLEMENTED AND VERIFIED`

## 1. Environment Variables (`.env.example`)
- `POSTGRES_USER`
- `POSTGRES_PASSWORD`
- `POSTGRES_DB`
- `POSTGRES_PORT`
- `REDIS_PORT`
- `API_PORT`
- `DATABASE_URL`
- `CELERY_BROKER_URL`
- `CELERY_RESULT_BACKEND`
- `JWT_SECRET`
- `WEB_PORT`
- `VITE_API_URL`

## 2. Setup Instructions (from `README.md`)
# MedStock: Medicine Supply Intelligence

MedStock reduces hospital medicine shortages, expiry wastage, and stock-outs through batch/lot FEFO tracking, expiry alerts, Pandas + scikit-learn consumption forecasting, supplier lead-time reorder recommendations, purchase order approvals, and physical stock reconciliation.

## Technology Stack
- **Frontend**: React 19, Vite 6, TypeScript, TanStack Query v5, Tailwind CSS v4
- **Backend**: FastAPI, SQLAlchemy 2, Pandas, scikit-learn (Ridge regression), Celery, PyJWT, bcrypt
- **Data & Broker**: PostgreSQL 16, Redis 7
- **Testing**: Pytest, FastAPI TestClient, Playwright (headless Chromium)

## Quick Start
```bash
cp .env.example .env
docker compose up -d postgres redis   # or include -f docker-compose.host.yml

cd backend
python3 -m venv .venv && .venv/bin/pip install -r requirements.txt
.venv/bin/python -m app.seed
.venv/bin/uvicorn app.main:app --port 8102

cd ../frontend
npm install
npm run dev   # http://localhost:4102
```

## Demo Accounts (Password: `MedStock!2026`)
- `admin@medstock.local` (`PHARMACY_ADMIN`)
- `approver@medstock.local` (`APPROVER`)
- `clerk@medstock.local` (`INVENTORY_CLERK`)

