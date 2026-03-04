'use client';

import { createContext, useContext, useState, ReactNode, useCallback, useEffect } from 'react';
import { 
    inventoryData as initialInventoryData, 
    requests as initialRequests,
    InventoryCategory, 
    InventoryItem 
} from '@/lib/mock-data';

const deepCopy = <T,>(data: T): T => JSON.parse(JSON.stringify(data));

type RequestData = (typeof initialRequests)[0];

interface InventoryContextType {
  inventory: typeof initialInventoryData;
  requests: RequestData[];
  updateItemQuantity: (itemId: string, loteId: string, quantityToRemove: number) => void;
  addOrUpdateItem: (category: InventoryCategory, itemData: any, isEditing: boolean) => void;
  addRequest: (newRequest: RequestData) => void;
}

const InventoryContext = createContext<InventoryContextType | undefined>(undefined);

const INVENTORY_STORAGE_KEY = 'vom_inventory';
const REQUESTS_STORAGE_KEY = 'vom_requests';


export function InventoryProvider({ children }: { children: ReactNode }) {
  const [inventory, setInventory] = useState(() => {
    try {
      if (typeof window !== 'undefined') {
        const storedInventory = localStorage.getItem(INVENTORY_STORAGE_KEY);
        return storedInventory ? JSON.parse(storedInventory) : deepCopy(initialInventoryData);
      }
    } catch (error) {
      console.error('Failed to read inventory from localStorage', error);
    }
    return deepCopy(initialInventoryData);
  });

  const [requests, setRequests] = useState(() => {
    try {
      if (typeof window !== 'undefined') {
        const storedRequests = localStorage.getItem(REQUESTS_STORAGE_KEY);
        return storedRequests ? JSON.parse(storedRequests) : deepCopy(initialRequests);
      }
    } catch (error) {
      console.error('Failed to read requests from localStorage', error);
    }
    return deepCopy(initialRequests);
  });

  useEffect(() => {
    try {
      localStorage.setItem(INVENTORY_STORAGE_KEY, JSON.stringify(inventory));
    } catch (error) {
      console.error('Failed to save inventory to localStorage', error);
    }
  }, [inventory]);

  useEffect(() => {
    try {
      localStorage.setItem(REQUESTS_STORAGE_KEY, JSON.stringify(requests));
    } catch (error) {
      console.error('Failed to save requests to localStorage', error);
    }
  }, [requests]);


  const updateItemQuantity = useCallback((itemId: string, loteId: string, quantityToRemove: number) => {
    setInventory(prevInventory => {
      const newInventory = JSON.parse(JSON.stringify(prevInventory));
      let itemUpdated = false;
      for (const category in newInventory) {
        if (itemUpdated) break;
        const cat = category as InventoryCategory;
        const itemIndex = newInventory[cat].findIndex((i: InventoryItem) => i.id === itemId);
        if (itemIndex !== -1) {
          const loteIndex = newInventory[cat][itemIndex].lotes.findIndex((l: { lote: string; }) => l.lote === loteId);
          if (loteIndex !== -1) {
            newInventory[cat][itemIndex].lotes[loteIndex].cantidad -= quantityToRemove;
            if (newInventory[cat][itemIndex].lotes[loteIndex].cantidad <= 0) {
              newInventory[cat][itemIndex].lotes.splice(loteIndex, 1);
            }
            itemUpdated = true;
          }
        }
      }
      return newInventory;
    });
  }, []);
  
  const addOrUpdateItem = useCallback((category: InventoryCategory, itemData: any, isEditing: boolean) => {
    setInventory(prevInventory => {
        const newInventory = JSON.parse(JSON.stringify(prevInventory));
        const categoryItems = newInventory[category];
        
        if (isEditing) {
            const itemIndex = categoryItems.findIndex((i: InventoryItem) => i.id === itemData.id);
            if (itemIndex !== -1) {
                const item = categoryItems[itemIndex];
                const loteIndex = item.lotes.findIndex((l: { lote: any; }) => l.lote === itemData.lote);
                
                if (item.lotes.length > 0) {
                    item.lotes[0].cantidad = Number(itemData.cantidad);
                    item.lotes[0].vencimiento = itemData.vencimiento;
                    item.lotes[0].lote = itemData.lote;
                } else {
                     item.lotes.push({
                        lote: itemData.lote,
                        cantidad: Number(itemData.cantidad),
                        vencimiento: itemData.vencimiento,
                    });
                }
                item.item = itemData.item;
            }
        } else {
            const newItem: InventoryItem = {
                id: itemData.id || `${category.substring(0, 3)}-${Date.now()}`,
                item: itemData.item,
                status: 'OK',
                lotes: [{
                    lote: itemData.lote,
                    cantidad: Number(itemData.cantidad),
                    vencimiento: itemData.vencimiento,
                }],
            };
            categoryItems.push(newItem);
        }
        return newInventory;
    });
  }, []);

  const addRequest = useCallback((newRequest: RequestData) => {
    setRequests(prevRequests => [newRequest, ...prevRequests]);
  }, []);


  return (
    <InventoryContext.Provider value={{ inventory, requests, updateItemQuantity, addOrUpdateItem, addRequest }}>
      {children}
    </InventoryContext.Provider>
  );
}

export function useInventory() {
  const context = useContext(InventoryContext);
  if (context === undefined) {
    throw new Error('useInventory must be used within an InventoryProvider');
  }
  return context;
}
