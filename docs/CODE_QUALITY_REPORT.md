# Code Quality & Architecture Report — MedStock

MedStock separates FastAPI routers (`app/api/*`), Pydantic schemas (`app/schemas/*`), SQLAlchemy models (`app/models/*`), domain services (`app/services/*`), and Celery worker (`app/worker.py`), paired with a React 19 + TanStack Query v5 frontend. Every non-generated source file is strictly under 200 lines (max backend: `inventory.py` 141 lines; max frontend: `ForecastPage.tsx` 124 lines).
