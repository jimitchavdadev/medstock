# MedStock System Design

1. **FastAPI Service (`backend/app/`)**: Exposes REST endpoints for inventory, FEFO dispensing, forecasting, expiry alerts, purchase orders, and stock reconciliation.
2. **ML Demand Engine (`app/services/forecasting.py`)**: Aggregates `ConsumptionLog` into daily time series with Pandas, trains a scikit-learn `Ridge` model over day index + day-of-week features, predicts 14-day burn, computes `days_of_supply`, and flags `CRITICAL` / `REORDER` / `OK` against `supplier.lead_time_days` + `safety_stock`.
3. **FEFO Dispensing (`app/services/inventory_service.py`)**: Locks active unexpired batches with `SELECT ... FOR UPDATE` ordered by earliest `expiry_date`, deducting stock cleanly across lots.
4. **Celery Worker (`app/worker.py`)**: Executes asynchronous `medstock.run_intelligence_sweep` tasks via Redis broker/backend.
5. **React + TanStack Query Frontend (`frontend/`)**: Provides interactive views for Demand & Expiry Intel, Batches & FEFO Dispense, Purchase Approvals, and Stock Reconciliation.
