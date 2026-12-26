# Defect Register — MedStock

| ID | Description | Severity | Affected Feature | Root Cause | Reproduction | Actual Fix | Verification Test | Status |
|---|---|---|---|---|---|---|---|---|
| MS-001 | Missing row-level `FOR UPDATE` locking in PO decide/receive & stock reconciliation | P1 | Procurement & Reconciliation | Used `db.get(...)` instead of `select(...).with_for_update()` | Concurrent `decide`/`receive`/`reconcile` requests | Switched to `db.scalar(select(...).with_for_update())` | `test_api_integration.py`, `medstock.spec.ts` | Fixed |
| MS-002 | Collision-prone `po_number` (`timestamp % 10000`) & frontend PO receive lot (`slice(-5)`) | P1 | Procurement | Truncated timestamps | Multiple POs/receives in same second/minute | Switched backend to `uuid4().hex[:8].upper()` & frontend to `crypto.randomUUID()` | `medstock.spec.ts` | Fixed |
| MS-003 | Duplicate lot check ran before `.strip()` & `window_days` unbounded | P2 | Batches & Alerts | Un-trimmed check & raw `int` query param | Pass `" LOT-1 "` or `?window_days=-5` | Trimmed `lot_number` before query; added `Query(ge=1, le=365)` | `test_api_integration.py` (`422`/`409`) | Fixed |
| MS-004 | Baseline E2E spec only clicked tabs without testing mutations/persistence/responsive layouts | P2 | E2E Testing | Minimal placeholder spec | Inspect `medstock.spec.ts` | Expanded `medstock.spec.ts` to full CRUD + reload + 3 viewports + `playwright.config.ts` | `medstock.spec.ts` | Fixed |
| MS-005 | `localStorage` JWT storage & static default `JWT_SECRET` fallback in `config.py` | P2 | Security | Local dev convenience | Inspect `config.py` & `api.ts` | Documented in `SECURITY_AUDIT.md` | Inspected | Open (Recommended) |
