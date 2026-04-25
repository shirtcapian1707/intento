import type { Timestamp } from 'firebase/firestore';
import type { UserProfile as BaseUserProfile } from '@/contexts/AuthContext';
import type { InvimaMasterItem as IMT } from './invima-master-list';

// Re-exporting from invima-master-list to have a single point of truth
export type InvimaMasterItem = IMT;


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

// Represents the core data of a supply item variant
export interface SupplyItem {
  id: string; // Document ID
  name: string; // The master name from the list, e.g., "BVM Adulto"
  supplyCategoryId: string;
  categoryName?: string; // Denormalized name, can be resolved at runtime
  placa?: string;
  
  // Variant-specific details
  marca?: string;
  serie?: string;
  presentacionComercial?: string;
  registroInvima?: string;
  claseRiesgo?: string;
  vidaUtil?: string;
  principioActivo?: string;
  formaFarmaceutica?: string;
  concentracion?: string;
  fechaRegistro?: string; // YYYY-MM-DD

  createdAt: any;
  updatedAt?: any;
}

export interface InventoryLot {
  id: string; // Document ID
  supplyItemId: string; // ID of the parent SupplyItem
  lotNumber: string;
  expirationDate: string; // YYYY-MM-DD
  initialQuantity: number;
  currentQuantity: number;
  status: string; // 'In Stock', 'Expired', 'Removed'
  placa?: string;
}

// Type for UI representation of a variant with its lots
export interface SupplyVariant extends SupplyItem {
  lotes: InventoryLot[];
}


// UI combined type for aggregated view in Daily Control
export interface CombinedInventoryItem {
  id: string; // Master item name
  name: string; // Master item name
  category: string;
  lotes: InventoryLot[];
  supplyCategoryId: string;
  unitOfMeasure: string;
  position?: number;
  description?: string;
  placa?: string;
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

export interface DeliveredLote {
  id: string; // unique id for react key
  loteEntregado?: string;
  vencimientoEntregado?: string;
  registroInvimaEntregado?: string;
  fulfilledQuantity?: number;
  nota?: string;
}

export interface SupplyRequestItem {
  id: string;
  supplyRequestId: string;
  supplyItemId: string;
  itemName?: string;
  requestedByUserId: string;
  requestedQuantity: number;
  fulfilledQuantity?: number; // This will now be the SUM of delivered lots
  itemStatus: 'Requested' | 'Fulfilled' | 'Partially Fulfilled' | 'Unavailable'; // Added 'Partially Fulfilled'
  notes?: string; // This will hold the auxiliary's note
  createdAt: Timestamp;
  updatedAt?: Timestamp;

  // For single-lot backwards compatibility and simple exports
  loteEntregado?: string;
  vencimientoEntregado?: string;
  registroInvimaEntregado?: string;

  // New field for multi-lot
  deliveredLotes?: DeliveredLote[];
}


export interface MonthlyInventorySnapshot {
  id: string;
  vehiclePlate: string;
  monthId: string;
  auxiliaryId: string;
  dailyEntries: {
    [day: number]: {
      items: { [supplyItemId: string]: number }; // Maps SupplyItem ID to stock quantity
      timestamp: Timestamp;
      auxiliaryId: string;
    }
  };
  createdAt: any;
  updatedAt?: any;
}
