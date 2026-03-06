import type { Timestamp } from 'firebase/firestore';
import type { UserProfile as BaseUserProfile } from '@/contexts/AuthContext';

// Main Vehicle type from Firestore
export interface Vehicle {
  id: string; // This is the document ID
  cardIdentifier: string;
  vehicleType: 'TAB' | 'TAM';
  licensePlate: string;
  assignedDriverId?: string;
  assignedAuxiliaryId?: string;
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
