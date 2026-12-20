# MedStock Architectural Decisions
- **ADR-001 (Ridge Regression with Pandas)**: Selected `scikit-learn` `Ridge` with trend + day-of-week features over heavy deep-learning time-series dependencies to keep model training deterministic, sub-millisecond per SKU, and the project folder well under 1 GB.
- **ADR-002 (Row-Locked FEFO Dispensing)**: Dispensing locks active unexpired batches with `FOR UPDATE` ordered by earliest `expiry_date` to prevent concurrent over-dispensing and minimize expiry wastage.
