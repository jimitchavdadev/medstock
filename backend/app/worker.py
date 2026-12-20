from celery import Celery
from sqlalchemy import select
from app.core.config import settings
from app.core.database import SessionLocal
from app.models.inventory import Medicine
from app.services.forecasting import forecast_medicine_demand
from app.services.inventory_service import get_expiry_alerts

celery_app = Celery("medstock", broker=settings.celery_broker_url, backend=settings.celery_result_backend)
celery_app.conf.task_serializer = "json"
celery_app.conf.result_serializer = "json"


@celery_app.task(name="medstock.run_intelligence_sweep")
def run_intelligence_sweep() -> dict:
    db = SessionLocal()
    try:
        meds = db.scalars(select(Medicine)).all()
        forecasts = [forecast_medicine_demand(db, m.id) for m in meds]
        alerts = get_expiry_alerts(db)
        return {
            "medicines_analyzed": len(forecasts),
            "critical_stock_count": sum(1 for f in forecasts if f["risk_level"] in ("CRITICAL", "REORDER")),
            "expiry_alerts_count": len(alerts),
        }
    finally:
        db.close()
