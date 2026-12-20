from fastapi.testclient import TestClient
from app.main import app
from app.seed import seed

seed()
client = TestClient(app)


def test_dispense_insufficient_stock_returns_409():
    token = client.post(
        "/api/auth/login", json={"email": "admin@medstock.local", "password": "MedStock!2026"}
    ).json()["access_token"]
    meds = client.get("/api/medicines", headers={"Authorization": f"Bearer {token}"}).json()
    res = client.post(
        "/api/batches/dispense",
        headers={"Authorization": f"Bearer {token}"},
        json={"medicine_id": meds[0]["id"], "quantity": 999999, "department": "ICU"},
    )
    assert res.status_code == 409


def test_expiry_alerts_returns_near_expiry_batches():
    token = client.post(
        "/api/auth/login", json={"email": "admin@medstock.local", "password": "MedStock!2026"}
    ).json()["access_token"]
    alerts = client.get("/api/alerts/expiry?window_days=60", headers={"Authorization": f"Bearer {token}"})
    assert alerts.status_code == 200
    assert len(alerts.json()) >= 2
