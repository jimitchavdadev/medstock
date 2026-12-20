# MedStock API Reference

Base URL: `http://localhost:8102/api` | OpenAPI docs: `http://localhost:8102/docs`

- `GET /api/health` — Live PostgreSQL & Redis connectivity check.
- `POST /api/auth/login` / `GET /api/auth/me` — JWT authentication.
- `GET /api/dashboard/summary` — KPI summary, forecasts, and expiry alerts.
- `GET /api/medicines` — Formulary items enriched with Ridge demand forecasts and reorder recommendations.
- `GET /api/batches` / `POST /api/batches` / `POST /api/batches/dispense` — Lot tracking and FEFO dispensing.
- `GET /api/alerts/expiry?window_days=45` — Near-expiry and expired lot alerts.
- `GET /api/purchase-orders` / `POST /api/purchase-orders` / `POST /api/purchase-orders/{id}/decide` / `POST /api/purchase-orders/{id}/receive` — Purchase approval and lot receipt pipeline.
- `GET /api/reconciliations` / `POST /api/reconciliations` — Physical stock count reconciliation.
- `POST /api/intelligence/sweep` — Enqueues Celery forecast sweep task.
