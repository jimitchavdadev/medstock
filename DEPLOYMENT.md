# MedStock Deployment Guide

- **Containers**: `postgres:16-alpine`, `redis:7-alpine`, Python 3.12 slim FastAPI + Celery worker images (non-root `medstock` user), and Nginx serving Vite static assets on port `4102`.
- **Healthcheck**: `GET /api/health` validates PostgreSQL `SELECT 1` and Redis `PING`.
- **Secrets**: Inject `JWT_SECRET` and `DATABASE_URL` via environment secrets in production; never commit `.env`.
