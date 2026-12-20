# MedStock Development Guide

## Environment
1. Copy `.env.example` to `.env`.
2. Start PostgreSQL (`5502`) and Redis (`6382`): `docker compose -f docker-compose.yml -f docker-compose.host.yml up -d postgres redis`.
3. Backend setup: `cd backend && python3 -m venv .venv && .venv/bin/pip install -r requirements.txt && .venv/bin/python -m app.seed`.
4. Run API: `.venv/bin/uvicorn app.main:app --reload --port 8102`.
5. Run Celery worker: `.venv/bin/celery -A app.worker.celery_app worker --loglevel=info`.
6. Frontend setup: `cd frontend && npm install && npm run dev`.
