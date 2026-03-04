'use client';

import { createContext, useContext, useState, ReactNode, useCallback } from 'react';
import { inventoryData as initialInventoryData, InventoryCategory, InventoryItem } from '@/lib/mock-data';

const deepCopy = () => JSON.parse(JSON.stringify(initialInventoryData));

interface InventoryContextType {
  inventory: typeof initialInventoryData;
  updateItemQuantity: (itemId: string, loteId: string, quantityToRemove: number) => void;
  addOrUpdateItem: (category: InventoryCategory, itemData: any, isEditing: boolean) => void;
}

const InventoryContext = createContext<InventoryContextType | undefined>(undefined);

export function InventoryProvider({ children }: { children: ReactNode }) {
  const [inventory, setInventory] = useState(deepCopy());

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
                
                // For simplicity, this POC edits a single lot. 
                // A full implementation would need UI to manage multiple lots.
                if (item.lotes.length > 0) {
                    item.lotes[0].cantidad = Number(itemData.cantidad);
                    item.lotes[0].vencimiento = itemData.vencimiento;
                    item.lotes[0].lote = itemData.lote;
                } else {
                    // If no lots, add one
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

  return (
    <InventoryContext.Provider value={{ inventory, updateItemQuantity, addOrUpdateItem }}>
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
