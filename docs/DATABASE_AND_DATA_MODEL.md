# Database and Data Model — MedStock: Medicine Supply Intelligence (H02)

**Verification Status:** `IMPLEMENTED AND VERIFIED`

## 1. Database Technology
- Infrastructure images: postgres:16-alpine, redis:7-alpine

## 2. Detected Entities / Tables
- `users`
- `suppliers`
- `medicines`
- `medicine_batches`
- `consumption_logs`
- `purchase_orders`
- `stock_reconciliations`

## 3. Entity Relationship Diagram
```mermaid
erDiagram
    users {
        int id PK
    }
    suppliers {
        int id PK
    }
    medicines {
        int id PK
    }
    medicine_batches {
        int id PK
    }
    consumption_logs {
        int id PK
    }
    purchase_orders {
        int id PK
    }
    stock_reconciliations {
        int id PK
    }
```

## 4. Migrations & Seed Data
- Schema creation and seed data are executed during service startup or via project migration commands documented in `DEVELOPMENT_AND_SETUP.md`.
