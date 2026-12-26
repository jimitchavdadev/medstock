from datetime import date, timedelta
from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session
from app.models.inventory import ConsumptionLog, Medicine, MedicineBatch
from app.models.procurement import StockReconciliation
from app.schemas.inventory import BatchCreate, DispenseRequest, ReconciliationCreate


def add_batch(db: Session, payload: BatchCreate) -> MedicineBatch:
    med = db.get(Medicine, payload.medicine_id)
    if not med:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Medicine not found")
    clean_lot = payload.lot_number.strip()
    existing = db.scalar(select(MedicineBatch).where(MedicineBatch.lot_number == clean_lot))
    if existing:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Lot number already exists")
    batch = MedicineBatch(
        medicine_id=payload.medicine_id,
        lot_number=clean_lot,
        quantity_on_hand=payload.quantity_on_hand,
        expiry_date=payload.expiry_date,
    )
    db.add(batch)
    db.commit()
    db.refresh(batch)
    return batch


def dispense_fefo(db: Session, payload: DispenseRequest) -> dict:
    today = date.today()
    batches = db.scalars(
        select(MedicineBatch)
        .where(
            MedicineBatch.medicine_id == payload.medicine_id,
            MedicineBatch.status == "ACTIVE",
            MedicineBatch.quantity_on_hand > 0,
            MedicineBatch.expiry_date >= today,
        )
        .order_by(MedicineBatch.expiry_date.asc())
        .with_for_update()
    ).all()

    total_available = sum(b.quantity_on_hand for b in batches)
    if total_available < payload.quantity:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Insufficient unexpired stock: requested {payload.quantity}, available {total_available}",
        )

    remaining = payload.quantity
    allocations = []
    for batch in batches:
        if remaining <= 0:
            break
        take = min(batch.quantity_on_hand, remaining)
        batch.quantity_on_hand -= take
        if batch.quantity_on_hand == 0:
            batch.status = "DEPLETED"
        db.add(
            ConsumptionLog(
                medicine_id=payload.medicine_id,
                batch_id=batch.id,
                quantity=take,
                department=payload.department.strip(),
                consumed_on=today,
            )
        )
        allocations.append({"lot_number": batch.lot_number, "quantity": take, "expiry_date": batch.expiry_date.isoformat()})
        remaining -= take

    db.commit()
    return {"dispensed": payload.quantity, "allocations": allocations}


def reconcile_batch(db: Session, payload: ReconciliationCreate, actor_email: str) -> StockReconciliation:
    batch = db.scalar(select(MedicineBatch).where(MedicineBatch.id == payload.batch_id).with_for_update())
    if not batch:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Batch not found")

    system_qty = batch.quantity_on_hand
    variance = payload.counted_qty - system_qty
    batch.quantity_on_hand = payload.counted_qty
    if payload.counted_qty == 0:
        batch.status = "DEPLETED"
    elif batch.status == "DEPLETED":
        batch.status = "ACTIVE"

    rec = StockReconciliation(
        batch_id=batch.id,
        system_qty=system_qty,
        counted_qty=payload.counted_qty,
        variance=variance,
        reason=payload.reason.strip(),
        reconciled_by=actor_email,
    )
    db.add(rec)
    db.commit()
    db.refresh(rec)
    return rec


def get_expiry_alerts(db: Session, window_days: int = 45) -> list[dict]:
    today = date.today()
    cutoff = today + timedelta(days=window_days)
    batches = db.scalars(
        select(MedicineBatch)
        .where(MedicineBatch.quantity_on_hand > 0, MedicineBatch.expiry_date <= cutoff)
        .order_by(MedicineBatch.expiry_date.asc())
    ).all()
    alerts = []
    for b in batches:
        days_left = (b.expiry_date - today).days
        med = db.get(Medicine, b.medicine_id)
        alerts.append({
            "batch_id": b.id,
            "lot_number": b.lot_number,
            "medicine_name": med.name if med else b.medicine_id,
            "sku": med.sku if med else "",
            "quantity_on_hand": b.quantity_on_hand,
            "expiry_date": b.expiry_date.isoformat(),
            "days_until_expiry": days_left,
            "severity": "EXPIRED" if days_left < 0 else ("CRITICAL" if days_left <= 15 else "WARNING"),
            "value_at_risk_cents": b.quantity_on_hand * (med.unit_cost_cents if med else 0),
        })
    return alerts
