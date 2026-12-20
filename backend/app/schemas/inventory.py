from datetime import date
from pydantic import BaseModel, Field


class LoginRequest(BaseModel):
    email: str
    password: str = Field(min_length=6)


class BatchCreate(BaseModel):
    medicine_id: str
    lot_number: str = Field(min_length=3, max_length=64)
    quantity_on_hand: int = Field(ge=1)
    expiry_date: date


class DispenseRequest(BaseModel):
    medicine_id: str
    quantity: int = Field(ge=1)
    department: str = Field(min_length=2, max_length=80)


class PurchaseOrderCreate(BaseModel):
    medicine_id: str
    requested_qty: int = Field(ge=1)
    reason: str = Field(min_length=3, max_length=255)


class PurchaseDecision(BaseModel):
    approve: bool
    note: str | None = None


class ReconciliationCreate(BaseModel):
    batch_id: str
    counted_qty: int = Field(ge=0)
    reason: str = Field(min_length=3, max_length=255)
