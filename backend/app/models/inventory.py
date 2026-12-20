import uuid
from datetime import date, datetime
from sqlalchemy import Boolean, Date, DateTime, Float, ForeignKey, Integer, String, func
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.core.database import Base


def _uuid() -> str:
    return str(uuid.uuid4())


class User(Base):
    __tablename__ = "users"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    email: Mapped[str] = mapped_column(String(120), unique=True, nullable=False)
    password_hash: Mapped[str] = mapped_column(String(255), nullable=False)
    full_name: Mapped[str] = mapped_column(String(120), nullable=False)
    role: Mapped[str] = mapped_column(String(40), nullable=False)  # PHARMACY_ADMIN, APPROVER, INVENTORY_CLERK
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class Supplier(Base):
    __tablename__ = "suppliers"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    code: Mapped[str] = mapped_column(String(32), unique=True, nullable=False)
    name: Mapped[str] = mapped_column(String(160), nullable=False)
    contact_email: Mapped[str] = mapped_column(String(120), nullable=False)
    lead_time_days: Mapped[int] = mapped_column(Integer, nullable=False, default=5)
    reliability_score: Mapped[float] = mapped_column(Float, nullable=False, default=0.96)
    medicines: Mapped[list["Medicine"]] = relationship(back_populates="supplier")


class Medicine(Base):
    __tablename__ = "medicines"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    sku: Mapped[str] = mapped_column(String(40), unique=True, nullable=False, index=True)
    name: Mapped[str] = mapped_column(String(180), nullable=False)
    category: Mapped[str] = mapped_column(String(80), nullable=False)
    unit: Mapped[str] = mapped_column(String(32), nullable=False)
    safety_stock: Mapped[int] = mapped_column(Integer, nullable=False, default=100)
    unit_cost_cents: Mapped[int] = mapped_column(Integer, nullable=False, default=500)
    storage_temp: Mapped[str] = mapped_column(String(40), nullable=False, default="15C-25C")
    supplier_id: Mapped[str] = mapped_column(ForeignKey("suppliers.id"), nullable=False)
    supplier: Mapped["Supplier"] = relationship(back_populates="medicines")
    batches: Mapped[list["MedicineBatch"]] = relationship(back_populates="medicine")
    consumption_logs: Mapped[list["ConsumptionLog"]] = relationship(back_populates="medicine")


class MedicineBatch(Base):
    __tablename__ = "medicine_batches"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    medicine_id: Mapped[str] = mapped_column(ForeignKey("medicines.id"), nullable=False, index=True)
    lot_number: Mapped[str] = mapped_column(String(64), unique=True, nullable=False)
    quantity_on_hand: Mapped[int] = mapped_column(Integer, nullable=False)
    expiry_date: Mapped[date] = mapped_column(Date, nullable=False, index=True)
    received_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    status: Mapped[str] = mapped_column(String(32), nullable=False, default="ACTIVE")  # ACTIVE, QUARANTINED, DEPLETED
    medicine: Mapped["Medicine"] = relationship(back_populates="batches")


class ConsumptionLog(Base):
    __tablename__ = "consumption_logs"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    medicine_id: Mapped[str] = mapped_column(ForeignKey("medicines.id"), nullable=False, index=True)
    batch_id: Mapped[str | None] = mapped_column(ForeignKey("medicine_batches.id"), nullable=True)
    quantity: Mapped[int] = mapped_column(Integer, nullable=False)
    department: Mapped[str] = mapped_column(String(80), nullable=False)
    consumed_on: Mapped[date] = mapped_column(Date, nullable=False, index=True)
    medicine: Mapped["Medicine"] = relationship(back_populates="consumption_logs")
