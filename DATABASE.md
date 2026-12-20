# MedStock Database Schema

PostgreSQL 16 managed via SQLAlchemy 2 declarative models (`backend/app/models/`).

- `users`: Pharmacy operators (`PHARMACY_ADMIN`, `APPROVER`, `INVENTORY_CLERK`).
- `suppliers`: Vendor lead times (`lead_time_days`) and reliability scores.
- `medicines`: Formulary SKUs, `safety_stock`, `unit_cost_cents`, `storage_temp`, linked to `suppliers`.
- `medicine_batches`: Lot-tracked inventory (`lot_number` unique, `quantity_on_hand`, `expiry_date`, `status`).
- `consumption_logs`: Historical and FEFO-dispensed usage records (`medicine_id`, `batch_id`, `quantity`, `department`, `consumed_on`).
- `purchase_orders`: Replenishment workflow (`PENDING_APPROVAL -> APPROVED | REJECTED -> RECEIVED`).
- `stock_reconciliations`: Cycle-count audit trail (`system_qty`, `counted_qty`, `variance`, `reason`, `reconciled_by`).
