from datetime import date, timedelta
from fastapi.testclient import TestClient
from app.core.database import Base, SessionLocal, engine
from app.main import app
from app.seed import seed

Base.metadata.create_all(bind=engine)
seed()
client = TestClient(app)


def _login(email: str) -> str:
    resp = client.post("/api/auth/login", json={"email": email, "password": "MedStock!2026"})
    assert resp.status_code == 200
    return resp.json()["access_token"]


def test_health_and_auth():
    h = client.get("/api/health")
    assert h.status_code == 200
    assert h.json()["postgres"] == "up"
    assert h.json()["redis"] == "up"
    assert client.get("/api/medicines").status_code == 401


def test_forecasting_fefo_dispense_reconciliation_and_po_workflow():
    admin_token = _login("admin@medstock.local")
    clerk_token = _login("clerk@medstock.local")
    approver_token = _login("approver@medstock.local")

    meds = client.get("/api/medicines", headers={"Authorization": f"Bearer {admin_token}"}).json()
    assert len(meds) >= 4
    amx = next(m for m in meds if m["sku"] == "MED-AMX-500")
    assert amx["predicted_14d_demand"] > 0

    # Add a fresh batch, dispense FEFO, reconcile variance
    lot_code = f"LOT-TEST-{int(date.today().strftime('%Y%m%d'))}"
    existing_batches = client.get("/api/batches", headers={"Authorization": f"Bearer {clerk_token}"}).json()
    if not any(b["lot_number"] == lot_code for b in existing_batches):
        b_res = client.post(
            "/api/batches",
            headers={"Authorization": f"Bearer {clerk_token}"},
            json={
                "medicine_id": amx["id"],
                "lot_number": lot_code,
                "quantity_on_hand": 50,
                "expiry_date": (date.today() + timedelta(days=240)).isoformat(),
            },
        )
        assert b_res.status_code == 201
        batch_id = b_res.json()["id"]
    else:
        batch_id = next(b["id"] for b in existing_batches if b["lot_number"] == lot_code)

    disp = client.post(
        "/api/batches/dispense",
        headers={"Authorization": f"Bearer {clerk_token}"},
        json={"medicine_id": amx["id"], "quantity": 5, "department": "ED"},
    )
    assert disp.status_code == 200
    assert disp.json()["dispensed"] == 5

    # Clerk cannot approve purchase orders (RBAC)
    po_res = client.post(
        "/api/purchase-orders",
        headers={"Authorization": f"Bearer {clerk_token}"},
        json={"medicine_id": amx["id"], "requested_qty": 100, "reason": "Pytest replenishment check"},
    )
    assert po_res.status_code == 201
    po_id = po_res.json()["id"]

    blocked = client.post(
        f"/api/purchase-orders/{po_id}/decide",
        headers={"Authorization": f"Bearer {clerk_token}"},
        json={"approve": True},
    )
    assert blocked.status_code == 403

    approved = client.post(
        f"/api/purchase-orders/{po_id}/decide",
        headers={"Authorization": f"Bearer {approver_token}"},
        json={"approve": True, "note": "Approved in integration test"},
    )
    assert approved.status_code == 200
    assert approved.json()["status"] == "APPROVED"

    rec = client.post(
        "/api/reconciliations",
        headers={"Authorization": f"Bearer {clerk_token}"},
        json={"batch_id": batch_id, "counted_qty": 48, "reason": "Cycle count verification"},
    )
    assert rec.status_code == 201
    assert rec.json()["counted_qty"] == 48

    # Duplicate lot returns 409; nonexistent PO returns 404; invalid window_days returns 422
    dup = client.post(
        "/api/batches",
        headers={"Authorization": f"Bearer {clerk_token}"},
        json={
            "medicine_id": amx["id"],
            "lot_number": lot_code,
            "quantity_on_hand": 10,
            "expiry_date": (date.today() + timedelta(days=90)).isoformat(),
        },
    )
    assert dup.status_code == 409
    assert client.post(
        "/api/purchase-orders/nonexistent-po/decide",
        headers={"Authorization": f"Bearer {approver_token}"},
        json={"approve": True},
    ).status_code == 404
    assert client.get("/api/alerts/expiry?window_days=0", headers={"Authorization": f"Bearer {admin_token}"}).status_code == 422
