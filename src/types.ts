export type Role = 'admin' | 'auditor' | 'technician';

export interface User {
  id: number;
  username: string;
  role: Role | null;
  is_active: boolean;
  date_joined: string;
}

export interface Pallet {
  id: number;
  pallet_number: string;
  barcode: string;
  item_name: string;
  quantity: number;
  location: string;
  loaded_at: string;
  loaded_by: string | null;
}

export interface Cell {
  location: string;
  kind: 'transfer' | 'storage';
  occupied: boolean;
  pallet: Pallet | null;
}

export interface Warehouse {
  columns: string[];
  rows: number[];
  cells: Cell[];
  occupied: number;
  free: number;
  total_storage: number;
}

export interface Shuttle {
  identifier: string;
  status: string;
  battery: number;
  updated_at: string;
}

export interface HistoryPoint {
  date: string;
  occupied: number | null;
  free: number | null;
}

export interface Movement {
  id: number;
  action: 'load' | 'unload';
  location: string;
  pallet_number: string;
  item_name: string;
  by: string | null;
  at: string;
}

export interface Dashboard {
  occupied: number;
  free: number;
  total_storage: number;
  utilisation_pct: number;
  total_units: number;
  history: HistoryPoint[];
  pallets: Pallet[];
  recent_movements: Movement[];
}
