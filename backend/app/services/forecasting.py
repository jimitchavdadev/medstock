from datetime import date, timedelta
import numpy as np
import pandas as pd
from sklearn.linear_model import Ridge
from sqlalchemy import select
from sqlalchemy.orm import Session
from app.models.inventory import ConsumptionLog, Medicine, MedicineBatch, Supplier


def forecast_medicine_demand(db: Session, medicine_id: str, horizon_days: int = 14) -> dict:
    medicine = db.get(Medicine, medicine_id)
    if not medicine:
        raise ValueError("Medicine not found")
    supplier = db.get(Supplier, medicine.supplier_id)
    lead_time = supplier.lead_time_days if supplier else 5

    today = date.today()
    batches = db.scalars(
        select(MedicineBatch).where(
            MedicineBatch.medicine_id == medicine_id,
            MedicineBatch.status == "ACTIVE",
            MedicineBatch.expiry_date >= today,
        )
    ).all()
    usable_stock = sum(b.quantity_on_hand for b in batches)

    logs = db.scalars(
        select(ConsumptionLog)
        .where(ConsumptionLog.medicine_id == medicine_id)
        .order_by(ConsumptionLog.consumed_on.asc())
    ).all()

    if len(logs) < 3:
        avg_daily = float(sum(l.quantity for l in logs) / max(len(logs), 1))
        predicted_horizon = round(avg_daily * horizon_days, 1)
    else:
        df = pd.DataFrame([{"ds": l.consumed_on, "qty": l.quantity} for l in logs])
        daily = df.groupby("ds", as_index=False)["qty"].sum()
        full_range = pd.date_range(daily["ds"].min(), max(daily["ds"].max(), today - timedelta(days=1)), freq="D")
        daily = daily.set_index("ds").reindex(full_range, fill_value=0).rename_axis("ds").reset_index()
        daily["day_idx"] = np.arange(len(daily))
        daily["dow"] = pd.to_datetime(daily["ds"]).dt.dayofweek

        X = daily[["day_idx", "dow"]].to_numpy()
        y = daily["qty"].to_numpy()
        model = Ridge(alpha=1.0).fit(X, y)

        future_idx = np.arange(len(daily), len(daily) + horizon_days)
        future_dates = [today + timedelta(days=i) for i in range(horizon_days)]
        future_dow = np.array([d.weekday() for d in future_dates])
        preds = np.clip(model.predict(np.column_stack([future_idx, future_dow])), a_min=0.0, a_max=None)
        predicted_horizon = round(float(preds.sum()), 1)
        avg_daily = round(float(preds.mean()), 2)

    days_of_supply = round(usable_stock / avg_daily, 1) if avg_daily > 0 else 999.0
    lead_demand = avg_daily * lead_time
    reorder_point = round(lead_demand + medicine.safety_stock)
    recommended_order = max(0, round((avg_daily * (lead_time + 14)) + medicine.safety_stock - usable_stock))

    risk_level = "OK"
    if usable_stock == 0 or days_of_supply < lead_time:
        risk_level = "CRITICAL"
    elif usable_stock < reorder_point:
        risk_level = "REORDER"

    return {
        "medicine_id": medicine.id,
        "sku": medicine.sku,
        "name": medicine.name,
        "usable_stock": usable_stock,
        "safety_stock": medicine.safety_stock,
        "lead_time_days": lead_time,
        "predicted_daily_burn": round(avg_daily, 2),
        "predicted_14d_demand": predicted_horizon,
        "days_of_supply": days_of_supply,
        "reorder_point": reorder_point,
        "recommended_order_qty": recommended_order,
        "risk_level": risk_level,
    }
