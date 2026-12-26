from datetime import datetime, timezone
from uuid import uuid4
from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session
from app.models.inventory import Medicine
from app.models.procurement import PurchaseOrder
from app.models.inventory import MedicineBatch
from app.schemas.inventory import PurchaseDecision, PurchaseOrderCreate


def create_purchase_order(db: Session, payload: PurchaseOrderCreate, actor_email: str) -> PurchaseOrder:
    med = db.get(Medicine, payload.medicine_id)
    if not med:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Medicine not found")
    po = PurchaseOrder(
        po_number=f"PO-{datetime.now(timezone.utc).strftime('%Y%m%d')}-{uuid4().hex[:8].upper()}",
        supplier_id=med.supplier_id,
        medicine_id=med.id,
        requested_qty=payload.requested_qty,
        total_cost_cents=payload.requested_qty * med.unit_cost_cents,
        status="PENDING_APPROVAL",
        reason=payload.reason.strip(),
        requested_by=actor_email,
    )
    db.add(po)
    db.commit()
    db.refresh(po)
    return po


def decide_purchase_order(db: Session, po_id: str, decision: PurchaseDecision, approver_email: str) -> PurchaseOrder:
    po = db.scalar(select(PurchaseOrder).where(PurchaseOrder.id == po_id).with_for_update())
    if not po:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Purchase order not found")
    if po.status != "PENDING_APPROVAL":
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Purchase order is already decided")
    po.status = "APPROVED" if decision.approve else "REJECTED"
    po.approved_by = approver_email
    po.approved_at = datetime.now(timezone.utc)
    if decision.note:
        po.reason = f"{po.reason} | {decision.note.strip()}"
    db.commit()
    db.refresh(po)
    return po


def receive_purchase_order(db: Session, po_id: str, lot_number: str, expiry_date) -> dict:
    po = db.scalar(select(PurchaseOrder).where(PurchaseOrder.id == po_id).with_for_update())
    if not po:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Purchase order not found")
    if po.status != "APPROVED":
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Only APPROVED purchase orders can be received")

    clean_lot = lot_number.strip()
    existing_lot = db.scalar(select(MedicineBatch).where(MedicineBatch.lot_number == clean_lot))
    if existing_lot:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Lot number already exists")

    batch = MedicineBatch(
        medicine_id=po.medicine_id,
        lot_number=clean_lot,
        quantity_on_hand=po.requested_qty,
        expiry_date=expiry_date,
    )
    po.status = "RECEIVED"
    po.received_at = datetime.now(timezone.utc)
    db.add(batch)
    db.commit()
    db.refresh(po)
    db.refresh(batch)
    return {"purchase_order": po, "batch_id": batch.id, "lot_number": batch.lot_number}
