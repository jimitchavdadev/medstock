from fastapi import APIRouter, Depends, Query
from sqlalchemy import select
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.core.security import get_current_user, require_roles
from app.models.inventory import Medicine, MedicineBatch, Supplier, User
from app.models.procurement import StockReconciliation
from app.schemas.inventory import BatchCreate, DispenseRequest, ReconciliationCreate
from app.services.forecasting import forecast_medicine_demand
from app.services.inventory_service import add_batch, dispense_fefo, get_expiry_alerts, reconcile_batch
from app.worker import run_intelligence_sweep

router = APIRouter(tags=["inventory"])


@router.get("/dashboard/summary")
def dashboard_summary(db: Session = Depends(get_db), _: User = Depends(get_current_user)):
    meds = db.scalars(select(Medicine).order_by(Medicine.name.asc())).all()
    forecasts = [forecast_medicine_demand(db, m.id) for m in meds]
    alerts = get_expiry_alerts(db, window_days=45)
    batches = db.scalars(select(MedicineBatch).where(MedicineBatch.quantity_on_hand > 0)).all()
    return {
        "kpis": {
            "total_skus": len(meds),
            "active_batches": len(batches),
            "critical_risk_skus": sum(1 for f in forecasts if f["risk_level"] == "CRITICAL"),
            "reorder_skus": sum(1 for f in forecasts if f["risk_level"] == "REORDER"),
            "expiry_alerts": len(alerts),
            "value_at_risk_cents": sum(a["value_at_risk_cents"] for a in alerts),
        },
        "forecasts": forecasts,
        "expiry_alerts": alerts[:8],
    }


@router.get("/medicines")
def list_medicines(db: Session = Depends(get_db), _: User = Depends(get_current_user)):
    meds = db.scalars(select(Medicine).order_by(Medicine.name.asc())).all()
    results = []
    for m in meds:
        sup = db.get(Supplier, m.supplier_id)
        f = forecast_medicine_demand(db, m.id)
        results.append({
            "id": m.id,
            "sku": m.sku,
            "name": m.name,
            "category": m.category,
            "unit": m.unit,
            "safety_stock": m.safety_stock,
            "unit_cost_cents": m.unit_cost_cents,
            "storage_temp": m.storage_temp,
            "supplier_name": sup.name if sup else "",
            "lead_time_days": sup.lead_time_days if sup else 5,
            **f,
        })
    return results


@router.get("/batches")
def list_batches(db: Session = Depends(get_db), _: User = Depends(get_current_user)):
    batches = db.scalars(select(MedicineBatch).order_by(MedicineBatch.expiry_date.asc())).all()
    out = []
    for b in batches:
        med = db.get(Medicine, b.medicine_id)
        out.append({
            "id": b.id,
            "medicine_id": b.medicine_id,
            "medicine_name": med.name if med else "",
            "sku": med.sku if med else "",
            "lot_number": b.lot_number,
            "quantity_on_hand": b.quantity_on_hand,
            "expiry_date": b.expiry_date.isoformat(),
            "status": b.status,
        })
    return out


@router.post("/batches", status_code=201)
def create_batch(
    payload: BatchCreate,
    db: Session = Depends(get_db),
    _: User = Depends(require_roles("PHARMACY_ADMIN", "INVENTORY_CLERK")),
):
    b = add_batch(db, payload)
    return {"id": b.id, "lot_number": b.lot_number, "quantity_on_hand": b.quantity_on_hand, "expiry_date": b.expiry_date.isoformat()}


@router.post("/batches/dispense")
def dispense(
    payload: DispenseRequest,
    db: Session = Depends(get_db),
    _: User = Depends(require_roles("PHARMACY_ADMIN", "INVENTORY_CLERK")),
):
    return dispense_fefo(db, payload)


@router.get("/alerts/expiry")
def expiry_alerts(window_days: int = Query(default=45, ge=1, le=365), db: Session = Depends(get_db), _: User = Depends(get_current_user)):
    return get_expiry_alerts(db, window_days=window_days)


@router.post("/reconciliations", status_code=201)
def create_reconciliation(
    payload: ReconciliationCreate,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("PHARMACY_ADMIN", "INVENTORY_CLERK")),
):
    rec = reconcile_batch(db, payload, user.email)
    return {
        "id": rec.id,
        "batch_id": rec.batch_id,
        "system_qty": rec.system_qty,
        "counted_qty": rec.counted_qty,
        "variance": rec.variance,
        "reason": rec.reason,
        "reconciled_by": rec.reconciled_by,
    }


@router.get("/reconciliations")
def list_reconciliations(db: Session = Depends(get_db), _: User = Depends(get_current_user)):
    recs = db.scalars(select(StockReconciliation).order_by(StockReconciliation.created_at.desc()).limit(50)).all()
    return [
        {
            "id": r.id,
            "batch_id": r.batch_id,
            "system_qty": r.system_qty,
            "counted_qty": r.counted_qty,
            "variance": r.variance,
            "reason": r.reason,
            "reconciled_by": r.reconciled_by,
            "created_at": r.created_at.isoformat() if r.created_at else None,
        }
        for r in recs
    ]


@router.post("/intelligence/sweep")
def trigger_sweep(_: User = Depends(require_roles("PHARMACY_ADMIN", "APPROVER"))):
    task = run_intelligence_sweep.delay()
    return {"task_id": task.id, "status": "QUEUED"}
