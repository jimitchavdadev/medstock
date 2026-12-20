export interface AuthUser {
  id: string;
  email: string;
  full_name: string;
  role: 'PHARMACY_ADMIN' | 'APPROVER' | 'INVENTORY_CLERK';
}

export interface MedicineForecast {
  id: string;
  sku: string;
  name: string;
  category: string;
  unit: string;
  safety_stock: number;
  unit_cost_cents: number;
  storage_temp: string;
  supplier_name: string;
  lead_time_days: number;
  usable_stock: number;
  predicted_daily_burn: number;
  predicted_14d_demand: number;
  days_of_supply: number;
  reorder_point: number;
  recommended_order_qty: number;
  risk_level: 'OK' | 'REORDER' | 'CRITICAL';
}

export interface Batch {
  id: string;
  medicine_id: string;
  medicine_name: string;
  sku: string;
  lot_number: string;
  quantity_on_hand: number;
  expiry_date: string;
  status: string;
}

export interface ExpiryAlert {
  batch_id: string;
  lot_number: string;
  medicine_name: string;
  sku: string;
  quantity_on_hand: number;
  expiry_date: string;
  days_until_expiry: number;
  severity: 'EXPIRED' | 'CRITICAL' | 'WARNING';
  value_at_risk_cents: number;
}

export interface PurchaseOrder {
  id: string;
  po_number: string;
  medicine_id: string;
  medicine_name: string;
  supplier_name: string;
  lead_time_days: number;
  requested_qty: number;
  total_cost_cents: number;
  status: 'PENDING_APPROVAL' | 'APPROVED' | 'REJECTED' | 'RECEIVED';
  reason: string;
  requested_by: string;
  approved_by?: string | null;
}

export interface Reconciliation {
  id: string;
  batch_id: string;
  system_qty: number;
  counted_qty: number;
  variance: number;
  reason: string;
  reconciled_by: string;
  created_at: string;
}
