# Independent Software Engineering Audit Report — MedStock

**Audit Date:** 2026-12-22  
**Branch Audited:** `dev` (commit `bb94607`) → remediated on `audit/remediation`  
**Scope:** Full-stack discovery, FastAPI/SQLAlchemy/scikit-learn/Celery/React verification, security & code quality audit, and remediation.

## 1. Executive Summary & Baseline Condition
MedStock genuinely implements its core domain: PostgreSQL 16 + SQLAlchemy 2 ORM, bcrypt + PyJWT RBAC (`PHARMACY_ADMIN`, `APPROVER`, `INVENTORY_CLERK`), Pandas + `scikit-learn` Ridge regression demand forecasting, FEFO batch dispensing with `SELECT ... FOR UPDATE`, purchase order approvals/receiving, stock reconciliation, and Celery sweep task dispatch.

Independent audit identified the following defects:
1. **Concurrency & Locking Gaps (`P1`):** `decide_purchase_order`, `receive_purchase_order`, and `reconcile_batch` used `db.get(...)` without `with_for_update()`, allowing concurrent approvals, double-receiving, or lost reconciliation updates.
2. **Collision-Prone PO & Lot Numbers (`P1`):** `po_number` used `int(datetime.now().timestamp()) % 10000` and frontend `ProcurementPage` used `Date.now().toString().slice(-5)`.
3. **Whitespace Duplicate Bypass & Unbounded Query Parameter (`P2`):** `add_batch` and `receive_purchase_order` checked duplicate `lot_number` before `.strip()`; `GET /api/alerts/expiry` lacked bounds on `window_days`.
4. **Shallow Baseline E2E & Stale Chromium Config (`P2`):** `medstock.spec.ts` only clicked navigation tabs without testing batch creation, FEFO dispense, PO approve/receive, reconciliation, reload persistence, or responsive viewports; `playwright.config.ts` pointed to `/usr/bin/chromium`.
