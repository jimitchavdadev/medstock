# End-to-End Test Report — MedStock

**Execution Environment:** FastAPI/Uvicorn (`http://127.0.0.1:8102`), React/Vite preview (`http://127.0.0.1:4102`), PostgreSQL 16 (`5502`), Redis 7 (`6382`), Headless Chromium (`chrome-headless-shell` 1243).

- **Backend Pytest (`backend/tests/test_api_integration.py`, `test_forecasting.py`):** Verified health (`postgres: up`, `redis: up`), `401` unauth, `403` RBAC (`clerk` blocked on PO approval), `404` nonexistent PO, `409` duplicate lot & insufficient stock, `422` invalid `window_days`, FEFO dispense, Ridge 14d forecast, and reconciliation.
- **Playwright E2E (`frontend/e2e/medstock.spec.ts`):** Verified login, Forecast & Alerts, Add Lot, FEFO Dispense, PO Create -> Approve -> Receive, Cycle Count Reconciliation, `page.reload()` persistence, and desktop (`1440x900`), tablet (`768x1024`), mobile (`390x844`) viewports with zero horizontal overflow and zero console/page errors.
