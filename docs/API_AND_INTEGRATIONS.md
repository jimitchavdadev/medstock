# API and Integrations — MedStock: Medicine Supply Intelligence (H02)

**Verification Status:** `IMPLEMENTED AND VERIFIED`

## 1. API Architecture
JSON-over-HTTP REST API serving the frontend application and automated test clients.

## 2. Detected Endpoints
- `GET /api/health`
- `POST /login`
- `GET /me`
- `GET /dashboard/summary`
- `GET /medicines`
- `GET /batches`
- `POST /batches`
- `POST /batches/dispense`
- `GET /alerts/expiry`
- `POST /reconciliations`
- `GET /reconciliations`
- `POST /intelligence/sweep`
- `POST /{po_id}/decide`
- `POST /{po_id}/receive`

## 3. Validation & Error Responses
- Malformed JSON or missing required parameters return `400 Bad Request` or `422 Unprocessable Entity`.
- Missing resources return `404 Not Found`.
