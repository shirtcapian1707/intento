import type { Timestamp } from 'firebase/firestore';
import type { UserProfile as BaseUserProfile } from '@/contexts/AuthContext';

// Main Vehicle type from Firestore
export interface Vehicle {
  id: string; // This is the document ID
  cardIdentifier: string;
  vehicleType: 'TAB' | 'TAM';
  licensePlate: string;
  assignedDriverIds?: string[];
  assignedAuxiliaryIds?: string[];
  description?: string;
  isActive: boolean;
  createdAt: Timestamp;
  updatedAt?: Timestamp;
}

// UserProfile might have more fields in the DB, but we only need these for the dropdowns
export type UserProfile = BaseUserProfile;

export interface DailySupplyUsage {
    id: string;
    inventoryLotId: string;
    quantityUsed: number;
    usageDate: string; // "YYYY-MM-DD"
    auxiliaryUserId: string;
    vehicleId: string;
    statusIndicator: 'OK' | 'FALTANTE' | 'EXPIRED' | 'REMOVED';
    notes?: string;
    createdAt: Timestamp;
}

export interface SupplyCategory {
  id: string;
  name: string;
  description: string;
}

export interface SupplyItem {
  id: string;
  name: string;
  description?: string;
  supplyCategoryId: string;
  unitOfMeasure: string;
  reorderLevel?: number;
  createdAt: Timestamp;
  updatedAt?: Timestamp;
  placa?: string;
  // Extra fields from dialog
  fechaRegistro?: string;
  marca?: string;
  serie?: string;
  presentacionComercial?: string;
  registroInvima?: string;
  claseRiesgo?: string;
  vidaUtil?: string;
  principioActivo?: string;
  formaFarmaceutica?: string;
  concentracion?: string;
  position?: number;
}

export interface InventoryLot {
  id: string;
  supplyItemId: string;
  lotNumber: string;
  expirationDate: string; // date format
  initialQuantity: number;
  currentQuantity: number;
  status: string; // 'In Stock', 'Expired', 'Removed'
  warehouseLocation?: string;
  createdAt: Timestamp;
  updatedAt?: Timestamp;
  placa?: string;
}

// UI combined type
export interface CombinedInventoryItem extends SupplyItem {
  lotes: InventoryLot[];
  category: string; // This will be the category NAME for the UI
}

export interface SupplyRequest {
  id: string;
  requestedByUserId: string;
  processedByUserId?: string;
  vehicleId: string;
  requestDate: Timestamp;
  processDate?: Timestamp;
  status: 'Pending' | 'Ready' | 'Fulfilled' | 'Rejected';
  notes?: string;
  createdAt: Timestamp;
  updatedAt?: Timestamp;
}

export interface SupplyRequestItem {
  id: string;
  supplyRequestId: string;
  supplyItemId: string;
  itemName?: string;
  requestedByUserId: string;
  requestedQuantity: number;
  fulfilledQuantity?: number;
  itemStatus: 'Requested' | 'Fulfilled' | 'Unavailable';
  notes?: string;
  createdAt: Timestamp;
  updatedAt?: Timestamp;
  loteEntregado?: string;
  vencimientoEntregado?: string;
  registroInvimaEntregado?: string;
}

export interface MonthlyInventorySnapshot {
  id: string;
  vehiclePlate: string;
  monthId: string;
  auxiliaryId: string;
  dailyEntries: {
    [day: number]: {
      items: { [supplyItemId: string]: number };
      timestamp: Timestamp;
      auxiliaryId: string;
    }
  };
  createdAt: Timestamp;
  updatedAt?: Timestamp;
}
