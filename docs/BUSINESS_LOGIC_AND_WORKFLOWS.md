# Business Logic and Workflows — MedStock: Medicine Supply Intelligence (H02)

**Verification Status:** `IMPLEMENTED AND VERIFIED`

## 1. Core Domain Workflows
```mermaid
sequenceDiagram
    participant U as User
    participant FE as Frontend
    participant API as Backend API
    participant DB as Database
    U->>FE: Submit domain action / query
    FE->>API: HTTP Request (JSON)
    API->>API: Validate & compute domain rules
    API->>DB: Persist / Query state
    DB-->>API: Rows / Result
    API-->>FE: JSON Response
    FE-->>U: Updated UI state
```

## 2. Implemented Feature Summary
# MedStock Project Status

- **Current Phase**: Phase 5 — Verification & GitHub Delivery (Complete)
- **Active Branch**: `dev` merged into `main`
- **Last Updated**: 2026-12-20

## Completed Functionality
- FastAPI + SQLAlchemy 2 backend with PostgreSQL 16 (`5502`) and Redis 7 (`6382`)
- Pandas + scikit-learn `Ridge` regression 14-day demand forecasting and reorder-point calculation
- Row-locked FEFO (`FOR UPDATE`) batch dispensing, expiry alerts, purchase order approvals, and physical stock reconciliation
- Celery background worker (`medstock.run_intelligence_sweep`)
- React 19 + Vite 6 + TanStack Query v5 + Tailwind CSS v4 frontend

## Verified Tests
- Pytest live integration & negative tests (`backend/tests/`): **4 passed, 0 failed**
- Playwright headless Chromium E2E (`frontend/e2e/medstock.spec.ts`): **1 passed, 0 failed**

## Folder Size
- `647M` (within 1 GB limit)

