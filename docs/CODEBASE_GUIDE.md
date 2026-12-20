# Codebase Guide — MedStock: Medicine Supply Intelligence (H02)

**Verification Status:** `IMPLEMENTED AND VERIFIED`

## 1. Directory & File Inventory
Total tracked source/config files (excluding `node_modules`, `.next`, `.git`, build caches): **58**

```text
.dockerignore
.env
.env.example
.gitignore
API.md
CHANGELOG.md
DATABASE.md
DECISIONS.md
DEPLOYMENT.md
DEVELOPMENT.md
PROJECT_STATUS.md
README.md
ROADMAP.md
SYSTEM_DESIGN.md
TESTING.md
docker-compose.host.yml
docker-compose.yml
backend/Dockerfile
backend/pytest.ini
backend/requirements.txt
backend/app/main.py
backend/app/seed.py
backend/app/worker.py
backend/app/api/auth.py
backend/app/api/inventory.py
backend/app/api/procurement.py
backend/app/core/config.py
backend/app/core/database.py
backend/app/core/security.py
backend/app/models/inventory.py
backend/app/models/procurement.py
backend/app/schemas/inventory.py
backend/app/services/forecasting.py
backend/app/services/inventory_service.py
backend/app/services/procurement_service.py
backend/tests/test_api_integration.py
backend/tests/test_forecasting.py
frontend/Dockerfile
frontend/index.html
frontend/package-lock.json
frontend/package.json
frontend/playwright.config.ts
frontend/tsconfig.json
frontend/tsconfig.tsbuildinfo
frontend/vite.config.ts
frontend/e2e/medstock.spec.ts
frontend/src/App.tsx
frontend/src/index.css
frontend/src/main.tsx
frontend/src/vite-env.d.ts
frontend/src/components/Shell.tsx
frontend/src/lib/api.ts
frontend/src/lib/types.ts
frontend/src/pages/BatchesPage.tsx
frontend/src/pages/ForecastPage.tsx
frontend/src/pages/LoginPage.tsx
frontend/src/pages/ProcurementPage.tsx
frontend/src/pages/ReconciliationPage.tsx
```

## 2. Entry Points & Key Files
- **Frontend entry/pages:**
- `frontend/src/App.tsx`
- `frontend/src/pages/BatchesPage.tsx`
- `frontend/src/pages/ForecastPage.tsx`
- `frontend/src/pages/LoginPage.tsx`
- `frontend/src/pages/ProcurementPage.tsx`
- `frontend/src/pages/ReconciliationPage.tsx`
- **Test suites:**
- `backend/tests/test_api_integration.py`
- `backend/tests/test_forecasting.py`
- `frontend/e2e/medstock.spec.ts`

## 3. Dependency Management
- **Backend packages:** PyJWT, bcrypt, celery, fastapi, httpx, pandas, psycopg2-binary, pydantic-settings, pytest, redis, scikit-learn, sqlalchemy, uvicorn[standard]
- **Frontend packages:** @playwright/test, @tailwindcss/vite, @tanstack/react-query, @types/react, @types/react-dom, @vitejs/plugin-react, lucide-react, react, react-dom, tailwindcss, typescript, vite
