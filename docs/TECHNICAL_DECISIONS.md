# Technical Decisions — MedStock: Medicine Supply Intelligence (H02)

**Verification Status:** `IMPLEMENTED AND VERIFIED`

## Recorded Architectural & Implementation Decisions
# MedStock Architectural Decisions
- **ADR-001 (Ridge Regression with Pandas)**: Selected `scikit-learn` `Ridge` with trend + day-of-week features over heavy deep-learning time-series dependencies to keep model training deterministic, sub-millisecond per SKU, and the project folder well under 1 GB.
- **ADR-002 (Row-Locked FEFO Dispensing)**: Dispensing locks active unexpired batches with `FOR UPDATE` ordered by earliest `expiry_date` to prevent concurrent over-dispensing and minimize expiry wastage.

- Local Docker networking uses `docker-compose.host.yml` alongside `docker-compose.yml` on hosts where bridge `veth` creation is restricted.
