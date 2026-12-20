from datetime import date
from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.core.security import get_current_user, require_roles
from app.models.inventory import Medicine, Supplier, User
from app.models.procurement import PurchaseOrder
from app.schemas.inventory import PurchaseDecision, PurchaseOrderCreate
from app.services.procurement_service import create_purchase_order, decide_purchase_order, receive_purchase_order

router = APIRouter(prefix="/purchase-orders", tags=["procurement"])


class ReceivePoBody(BaseModel):
    lot_number: str = Field(min_length=3, max_length=64)
    expiry_date: date


@router.get("")
def list_orders(db: Session = Depends(get_db), _: User = Depends(get_current_user)):
    orders = db.scalars(select(PurchaseOrder).order_by(PurchaseOrder.created_at.desc())).all()
    out = []
    for o in orders:
        med = db.get(Medicine, o.medicine_id)
        sup = db.get(Supplier, o.supplier_id)
        out.append({
            "id": o.id,
            "po_number": o.po_number,
            "medicine_id": o.medicine_id,
            "medicine_name": med.name if med else "",
            "supplier_name": sup.name if sup else "",
            "lead_time_days": sup.lead_time_days if sup else 5,
            "requested_qty": o.requested_qty,
            "total_cost_cents": o.total_cost_cents,
            "status": o.status,
            "reason": o.reason,
            "requested_by": o.requested_by,
            "approved_by": o.approved_by,
        })
    return out


@router.post("", status_code=201)
def create_order(
    payload: PurchaseOrderCreate,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("PHARMACY_ADMIN", "INVENTORY_CLERK", "APPROVER")),
):
    po = create_purchase_order(db, payload, user.email)
    return {"id": po.id, "po_number": po.po_number, "status": po.status, "total_cost_cents": po.total_cost_cents}


@router.post("/{po_id}/decide")
def decide_order(
    po_id: str,
    payload: PurchaseDecision,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("PHARMACY_ADMIN", "APPROVER")),
):
    po = decide_purchase_order(db, po_id, payload, user.email)
    return {"id": po.id, "po_number": po.po_number, "status": po.status, "approved_by": po.approved_by}


@router.post("/{po_id}/receive")
def receive_order(
    po_id: str,
    payload: ReceivePoBody,
    db: Session = Depends(get_db),
    _: User = Depends(require_roles("PHARMACY_ADMIN", "INVENTORY_CLERK")),
):
    res = receive_purchase_order(db, po_id, payload.lot_number, payload.expiry_date)
    return {"po_id": res["purchase_order"].id, "status": res["purchase_order"].status, "batch_id": res["batch_id"], "lot_number": res["lot_number"]}
