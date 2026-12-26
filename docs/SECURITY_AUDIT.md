# Security Audit — MedStock

## Verified Controls
- **Passwords & JWT:** `bcrypt` password hashing (`security.py`), PyJWT Bearer tokens with expiration, `401` on missing/invalid/inactive users, `require_roles` RBAC (`403` verified).
- **Injection & Validation:** SQLAlchemy 2 ORM parameterized queries; Pydantic `Field` constraints on all request schemas and query bounds on `window_days`.
- **CORS:** Explicit `CORS_ORIGINS` list from config (no wildcard).

## Unresolved Risks & Recommendations
- **JWT Secret & Storage (P2):** `config.py` has a development fallback for `JWT_SECRET` and frontend stores JWT in `localStorage`. Enforce non-default `JWT_SECRET` in production and migrate to HttpOnly cookies.
- **Rate Limiting:** No login brute-force rate limiter on `/api/auth/login`.
