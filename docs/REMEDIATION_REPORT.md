# Remediation Report — MedStock

1. Added `with_for_update()` row locking in `procurement_service.py` (`decide_purchase_order`, `receive_purchase_order`) and `inventory_service.py` (`reconcile_batch`).
2. Replaced collision-prone `po_number` and frontend receive lot generators with UUIDs (`uuid4` / `crypto.randomUUID`).
3. Trimmed `lot_number` before duplicate checks and bounded `window_days` (`1..365`) in `inventory.py`.
4. Expanded `test_api_integration.py` (`409`/`404`/`422`) and `medstock.spec.ts` (full CRUD + reload + 3 viewports).
