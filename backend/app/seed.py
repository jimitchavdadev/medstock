from datetime import date, timedelta
from sqlalchemy import select
from app.core.database import Base, SessionLocal, engine
from app.core.security import hash_password
from app.models.inventory import ConsumptionLog, Medicine, MedicineBatch, Supplier, User
from app.models.procurement import PurchaseOrder


def seed():
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        if db.scalar(select(User)):
            print("MedStock seed skipped: records already exist.")
            return

        pwd = hash_password("MedStock!2026")
        db.add_all([
            User(email="admin@medstock.local", password_hash=pwd, full_name="Dr. Kavita Rao (Chief Pharmacist)", role="PHARMACY_ADMIN"),
            User(email="approver@medstock.local", password_hash=pwd, full_name="David Lin (Procurement Director)", role="APPROVER"),
            User(email="clerk@medstock.local", password_hash=pwd, full_name="Hannah Cruz (Inventory Lead)", role="INVENTORY_CLERK"),
        ])
        db.flush()

        s1 = Supplier(code="SUP-BIO", name="BioAxis Pharma Supply", contact_email="orders@bioaxis.example", lead_time_days=4, reliability_score=0.98)
        s2 = Supplier(code="SUP-MED", name="MedLine Cold Chain", contact_email="dispatch@medline.example", lead_time_days=7, reliability_score=0.94)
        db.add_all([s1, s2])
        db.flush()

        meds = [
            Medicine(sku="MED-AMX-500", name="Amoxicillin 500mg Capsules", category="Antibiotic", unit="boxes", safety_stock=120, unit_cost_cents=1850, storage_temp="15C-25C", supplier_id=s1.id),
            Medicine(sku="MED-INS-100", name="Insulin Glargine 100U/mL", category="Endocrinology", unit="pens", safety_stock=80, unit_cost_cents=4200, storage_temp="2C-8C", supplier_id=s2.id),
            Medicine(sku="MED-HEP-5K", name="Heparin Sodium 5000U", category="Anticoagulant", unit="vials", safety_stock=90, unit_cost_cents=2900, storage_temp="15C-25C", supplier_id=s1.id),
            Medicine(sku="MED-EPI-1MG", name="Epinephrine 1mg/mL Auto-Inj", category="Emergency", unit="units", safety_stock=50, unit_cost_cents=6500, storage_temp="15C-25C", supplier_id=s2.id),
        ]
        db.add_all(meds)
        db.flush()

        today = date.today()
        db.add_all([
            MedicineBatch(medicine_id=meds[0].id, lot_number="LOT-AMX-26A", quantity_on_hand=90, expiry_date=today + timedelta(days=18)),
            MedicineBatch(medicine_id=meds[0].id, lot_number="LOT-AMX-26B", quantity_on_hand=260, expiry_date=today + timedelta(days=180)),
            MedicineBatch(medicine_id=meds[1].id, lot_number="LOT-INS-26A", quantity_on_hand=45, expiry_date=today + timedelta(days=10)),
            MedicineBatch(medicine_id=meds[2].id, lot_number="LOT-HEP-26A", quantity_on_hand=220, expiry_date=today + timedelta(days=120)),
            MedicineBatch(medicine_id=meds[3].id, lot_number="LOT-EPI-26A", quantity_on_hand=35, expiry_date=today + timedelta(days=38)),
        ])
        db.flush()

        for offset in range(1, 22):
            day = today - timedelta(days=offset)
            db.add_all([
                ConsumptionLog(medicine_id=meds[0].id, quantity=18 + (offset % 5), department="General Medicine", consumed_on=day),
                ConsumptionLog(medicine_id=meds[1].id, quantity=12 + (offset % 4), department="Endocrinology", consumed_on=day),
                ConsumptionLog(medicine_id=meds[2].id, quantity=10 + (offset % 3), department="ICU", consumed_on=day),
                ConsumptionLog(medicine_id=meds[3].id, quantity=6 + (offset % 3), department="Emergency", consumed_on=day),
            ])

        db.add(PurchaseOrder(
            po_number="PO-20261220-0101",
            supplier_id=s2.id,
            medicine_id=meds[1].id,
            requested_qty=200,
            total_cost_cents=200 * meds[1].unit_cost_cents,
            status="PENDING_APPROVAL",
            reason="Lead-time stock-out alert for Insulin Glargine",
            requested_by="clerk@medstock.local",
        ))
        db.commit()
        print("MedStock seed completed successfully.")
    finally:
        db.close()


if __name__ == "__main__":
    seed()
