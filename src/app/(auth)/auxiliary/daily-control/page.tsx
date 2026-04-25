'use client';

import { useState, useMemo, useEffect, useCallback } from "react";
import * as ExcelJS from 'exceljs';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Check, MinusCircle, Download, Loader2, Calendar as CalendarIcon, AlertCircle, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { DailyControlDialog } from "@/components/auxiliary/DailyControlDialog";
import { Badge } from "@/components/ui/badge";
import { getVencimientoInfo, BadgeVariant } from "@/lib/status-helper";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import { useFirebase, useCollection, useMemoFirebase } from "@/firebase";
import { collection, doc, updateDoc, setDoc, serverTimestamp, query, where, getDocs, limit, deleteDoc, getDoc } from 'firebase/firestore';
import type { SupplyItem, InventoryLot, CombinedInventoryItem, MonthlyInventorySnapshot, SupplyRequest, SupplyRequestItem, UserProfile, Vehicle } from '@/lib/types';
import { tabItemRowMapping, tamItemRowMapping } from '@/lib/daily-inventory-mapping';
import { FirestorePermissionError, errorEmitter } from '@/firebase/errors';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { tabDailyControlList, tamDailyControlList } from "@/lib/daily-control-list";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";

const normalizeString = (name?: string) => {
  if (!name) return '';
  return name.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s/g, '');
}

export default function DailyControlPage() {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState<CombinedInventoryItem | null>(null);
  const [isSnapshotSaving, setIsSnapshotSaving] = useState(false);
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [isSnapshotSavedForDay, setIsSnapshotSavedForDay] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');


  const { firestore } = useFirebase();
  const { userProfile } = useAuth();
  const { toast } = useToast();

  const { data: vehicles, isLoading: isLoadingVehicles } = useCollection<Vehicle>(
    useMemoFirebase(() => (firestore ? collection(firestore, 'vehicles') : null), [firestore])
  );

  const assignedVehicle = useMemo(() => {
    if (!userProfile?.placa || !vehicles) {
        return { id: '', type: 'TAB' };
    }
    const vehicle = vehicles.find(v => v.licensePlate === userProfile.placa);
    return {
        id: userProfile.placa,
        type: vehicle?.vehicleType || 'TAB'
    };
  }, [userProfile, vehicles]);

  const itemsQuery = useMemoFirebase(() => {
    if (!firestore || !assignedVehicle.id) return null;
    return query(collection(firestore, 'supply_items'), where('placa', '==', assignedVehicle.id));
  }, [firestore, assignedVehicle.id]);
  const { data: supplyItems, isLoading: isLoadingItems } = useCollection<SupplyItem>(itemsQuery);

  const lotsQuery = useMemoFirebase(() => {
    if (!firestore || !assignedVehicle.id) return null;
    return query(collection(firestore, 'inventory_lots'), where('placa', '==', assignedVehicle.id));
  }, [firestore, assignedVehicle.id]);
  const { data: inventoryLots, isLoading: isLoadingLots } = useCollection<InventoryLot>(lotsQuery);

  const isLoading = isLoadingItems || isLoadingLots || isLoadingVehicles;

  const allItems = useMemo(() => {
    if (isLoading || !supplyItems || !inventoryLots) return [];
    
    const masterList = assignedVehicle.type === 'TAM' ? tamDailyControlList : tabDailyControlList;
    const allItemsMap = new Map<string, CombinedInventoryItem>();

    masterList.forEach(category => {
      category.items.forEach(masterItem => {
        const normalizedMasterName = normalizeString(masterItem.name);
        if (!allItemsMap.has(normalizedMasterName)) {
          allItemsMap.set(normalizedMasterName, {
            id: masterItem.name,
            name: masterItem.name,
            category: category.name,
            lotes: [],
            supplyCategoryId: '',
            unitOfMeasure: 'units',
            position: Infinity,
            placa: assignedVehicle.id,
          });
        }
      });
    });

    supplyItems.forEach(dbItem => {
      const normalizedDbName = normalizeString(dbItem.name);
      const itemLotes = inventoryLots.filter(lot => lot.supplyItemId === dbItem.id);

      if (allItemsMap.has(normalizedDbName)) {
        const existingItem = allItemsMap.get(normalizedDbName)!;
        existingItem.lotes.push(...itemLotes);
        if (!existingItem.supplyCategoryId) existingItem.supplyCategoryId = dbItem.supplyCategoryId;
        if (existingItem.unitOfMeasure === 'units') existingItem.unitOfMeasure = dbItem.unitOfMeasure || 'units';
        if (existingItem.position === Infinity) existingItem.position = dbItem.position ?? Infinity;
        if (!existingItem.description) existingItem.description = dbItem.description;
      } else {
        if (!allItemsMap.has(dbItem.name)) { 
             allItemsMap.set(dbItem.name, {
                id: dbItem.id, 
                name: dbItem.name,
                category: 'Otros Insumos Registrados',
                lotes: itemLotes,
                supplyCategoryId: dbItem.supplyCategoryId,
                unitOfMeasure: dbItem.unitOfMeasure,
                position: dbItem.position,
                description: dbItem.description,
                placa: assignedVehicle.id,
            });
        } else {
             const existing = allItemsMap.get(dbItem.name)!;
             existing.lotes.push(...itemLotes);
        }
      }
    });

    return Array.from(allItemsMap.values());
  }, [isLoading, supplyItems, inventoryLots, assignedVehicle.type, assignedVehicle.id]);

  const itemsByCategory = useMemo(() => {
    if (!allItems) return {};
    return allItems.reduce((acc, item) => {
        const category = item.category || 'Sin Categoría';
        if (!acc[category]) {
            acc[category] = [];
        }
        acc[category].push(item);
        return acc;
    }, {} as Record<string, CombinedInventoryItem[]>);
  }, [allItems]);
  
  const filteredItemsByCategory = useMemo(() => {
    if (!itemsByCategory) return {};
    if (!searchTerm) {
        return itemsByCategory;
    }

    const lowercasedTerm = searchTerm.toLowerCase();
    const filtered: Record<string, CombinedInventoryItem[]> = {};

    for (const category in itemsByCategory) {
        const items = itemsByCategory[category].filter(item =>
            item.name.toLowerCase().includes(lowercasedTerm)
        );
        if (items.length > 0) {
            filtered[category] = items;
        }
    }
    return filtered;
  }, [itemsByCategory, searchTerm]);

  const defaultAccordionOpen = useMemo(() => {
    if (searchTerm) {
      return Object.keys(filteredItemsByCategory);
    }
    return Object.keys(itemsByCategory).filter(category => itemsByCategory[category].some(item => item.lotes.length > 0));
  }, [itemsByCategory, filteredItemsByCategory, searchTerm]);
  
  const checkSnapshotStatus = useCallback(async () => {
      if (!firestore || !userProfile?.placa) return;
      setIsSnapshotSavedForDay(false);

      const day = selectedDate.getDate();
      const monthId = `${selectedDate.getFullYear()}-${String(selectedDate.getMonth() + 1).padStart(2, '0')}`;
      const docId = `${userProfile.placa}_${monthId}`;
      const docRef = doc(firestore, 'monthly_inventory_snapshots', docId);

      try {
        const docSnap = await getDoc(docRef);
        if (docSnap.exists() && docSnap.data().dailyEntries?.[day]) {
          setIsSnapshotSavedForDay(true);
        }
      } catch (error) {
        console.error("Error checking snapshot status:", error);
      }
    }, [selectedDate, firestore, userProfile?.placa]);

  useEffect(() => {
    checkSnapshotStatus();
  }, [checkSnapshotStatus]);


  const handleSaveSnapshot = async () => {
    if (!firestore || !userProfile?.placa || !supplyItems || !inventoryLots) {
      toast({ variant: 'destructive', title: 'Error', description: 'Datos no disponibles para guardar.' });
      return;
    }
    setIsSnapshotSaving(true);
    
    const day = selectedDate.getDate();
    const monthId = `${selectedDate.getFullYear()}-${String(selectedDate.getMonth() + 1).padStart(2, '0')}`;
    const docId = `${userProfile.placa}_${monthId}`;
    const docRef = doc(firestore, 'monthly_inventory_snapshots', docId);

    const stockSnapshot: { [supplyItemId: string]: number } = {};
    supplyItems.forEach(item => {
      const lotsForThisItem = inventoryLots.filter(l => l.supplyItemId === item.id);
      const totalStock = lotsForThisItem.reduce((sum, l) => sum + l.currentQuantity, 0);
      stockSnapshot[item.id] = totalStock;
    });

    const dailyEntry = {
        items: stockSnapshot,
        timestamp: serverTimestamp(),
        auxiliaryId: userProfile.id
    };

    try {
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
            await updateDoc(docRef, {
                [`dailyEntries.${day}`]: dailyEntry,
                auxiliaryId: userProfile.id,
                updatedAt: serverTimestamp(),
            });
        } else {
            await setDoc(docRef, {
                id: docId,
                vehiclePlate: userProfile.placa,
                monthId: monthId,
                auxiliaryId: userProfile.id,
                dailyEntries: {
                    [day]: dailyEntry
                },
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
            });
        }

        toast({ title: 'Control Guardado', description: `El inventario para el ${format(selectedDate, "PPP", { locale: es })} ha sido registrado.` });
        setIsSnapshotSavedForDay(true);
    } catch (error) {
        console.error("Error saving inventory snapshot:", error);
        errorEmitter.emit('permission-error', new FirestorePermissionError({
            path: docRef.path,
            operation: 'write',
            requestResourceData: { auxiliaryId: userProfile.id }
        }));
        toast({ variant: 'destructive', title: 'Error al Guardar', description: 'No se pudo registrar el control diario.' });
    } finally {
        setIsSnapshotSaving(false);
    }
  };


  const handleConfirmShortage = async (details: { loteId: string; quantity: number; reason: 'gasto' | 'vencimiento'; historyNumber: string; observation: string; }) => {
    if (!selectedItem || !userProfile?.placa || !firestore) {
      toast({ variant: "destructive", title: "Error", description: "No se pudo registrar el faltante. Faltan datos del item o vehículo." });
      return;
    }

    const lotToUpdate = selectedItem.lotes.find(l => l.id === details.loteId);

    if (!lotToUpdate) {
      toast({ variant: "destructive", title: "Error", description: "Lote seleccionado no encontrado." });
      return;
    }
    
    const originalItemRef = doc(firestore, 'supply_items', lotToUpdate.supplyItemId);
    const originalItemSnap = await getDoc(originalItemRef);
    if (!originalItemSnap.exists()) {
       toast({ variant: "destructive", title: "Error", description: "Insumo original no encontrado para este lote." });
       return;
    }
    const originalItemData = originalItemSnap.data() as SupplyItem;

    const newQuantity = lotToUpdate.currentQuantity - details.quantity;
    const lotRef = doc(firestore, 'inventory_lots', details.loteId);

    const vehiclesRef = collection(firestore, 'vehicles');
    const q = query(vehiclesRef, where('licensePlate', '==', userProfile.placa), limit(1));
    let vehicleSnap;
    try {
        vehicleSnap = await getDocs(q);
    } catch (error) {
        errorEmitter.emit('permission-error', new FirestorePermissionError({ path: 'vehicles', operation: 'list' }));
        return;
    }

    if (vehicleSnap.empty) {
      toast({ variant: "destructive", title: "Error", description: "Vehículo no encontrado para generar solicitud." });
      return;
    }
    const vehicleId = vehicleSnap.docs[0].id;

    const usageRef = doc(collection(firestore, 'daily_supply_usage'));
    const usageData = {
      id: usageRef.id,
      inventoryLotId: details.loteId,
      quantityUsed: details.quantity,
      usageDate: selectedDate.toISOString().split('T')[0],
      auxiliaryUserId: userProfile.id,
      vehicleId: vehicleId,
      statusIndicator: 'FALTANTE' as const,
      notes: `Reportado por ${details.reason}. HC: ${details.historyNumber || 'N/A'}. Obs: ${details.observation || 'Ninguna'}`,
      createdAt: serverTimestamp()
    };
    try {
        await setDoc(usageRef, usageData);
    } catch (error) {
        errorEmitter.emit('permission-error', new FirestorePermissionError({ path: usageRef.path, operation: 'create', requestResourceData: usageData }));
        return;
    }

    const requestRef = doc(collection(firestore, 'supply_requests'));
    const requestData: Partial<SupplyRequest> = {
        id: requestRef.id,
        requestedByUserId: userProfile.id,
        vehicleId: vehicleId,
        requestDate: serverTimestamp() as any,
        status: 'Pending',
        createdAt: serverTimestamp() as any,
        updatedAt: serverTimestamp() as any,
    };
    try {
        await setDoc(requestRef, requestData);
    } catch (error) {
         errorEmitter.emit('permission-error', new FirestorePermissionError({ path: requestRef.path, operation: 'create', requestResourceData: requestData }));
        return;
    }

    const noteForWarehouse = [
      details.observation,
      (details.reason === 'gasto' && details.historyNumber) ? `HC: ${details.historyNumber}` : `Motivo: ${details.reason}`
    ].filter(Boolean).join('; ');

    const requestItemRef = doc(collection(firestore, `supply_requests/${requestRef.id}/items`));
    const requestItemData: Partial<SupplyRequestItem> = {
      id: requestItemRef.id,
      supplyRequestId: requestRef.id,
      supplyItemId: lotToUpdate.supplyItemId,
      itemName: originalItemData.name, // Denormalize the name
      requestedQuantity: details.quantity,
      itemStatus: 'Requested' as const,
      notes: noteForWarehouse,
      createdAt: serverTimestamp() as any,
      requestedByUserId: userProfile.id,
    };
    try {
        await setDoc(requestItemRef, requestItemData);
    } catch (error) {
        errorEmitter.emit('permission-error', new FirestorePermissionError({ path: requestItemRef.path, operation: 'create', requestResourceData: requestItemData }));
        return;
    }
    
    if (newQuantity > 0) {
      const lotUpdateData = { currentQuantity: newQuantity, updatedAt: serverTimestamp() };
      try {
        await updateDoc(lotRef, lotUpdateData);
      } catch (error) {
          errorEmitter.emit('permission-error', new FirestorePermissionError({ path: lotRef.path, operation: 'update', requestResourceData: lotUpdateData }));
          return;
      }
      toast({ title: "Stock actualizado y solicitud generada", description: `Se han retirado ${details.quantity} unidad(es) de ${originalItemData.name}.` });
    } else {
      try {
        await deleteDoc(lotRef);
      } catch(error) {
          errorEmitter.emit('permission-error', new FirestorePermissionError({ path: lotRef.path, operation: 'delete' }));
          return;
      }
      toast({ title: "Lote Agotado", description: `El lote ${lotToUpdate.lotNumber} de ${originalItemData.name} ha sido agotado y eliminado.` });
    }
  };

  const handleExportDailyInventory = async () => {
    if (!userProfile || !assignedVehicle.id || !firestore) {
      toast({ variant: "destructive", title: "Error de Exportación", description: "No se pudieron cargar los datos del usuario o del vehículo." });
      return;
    }
    setIsExporting(true);

    const isTam = assignedVehicle.type === 'TAM';
    const templateName = isTam ? 'inventario_diario_medicalizada.xlsx' : 'inventario_diario_basico.xlsx';
    const itemMapping = isTam ? tamItemRowMapping : tabItemRowMapping;
    
    try {
      const selectedMonthId = `${selectedDate.getFullYear()}-${String(selectedDate.getMonth() + 1).padStart(2, '0')}`;
      const docId = `${userProfile.placa}_${selectedMonthId}`;
      const docRef = doc(firestore, 'monthly_inventory_snapshots', docId);
      const docSnap = await getDoc(docRef);

      if (!docSnap.exists()) {
          throw new Error(`No hay datos de control diario para ${format(selectedDate, "MMMM 'de' yyyy", { locale: es })}.`);
      }

      const monthlyData = docSnap.data() as MonthlyInventorySnapshot;

      const response = await fetch(`/templates/${templateName}`);
      if (!response.ok) throw new Error(`Plantilla no encontrada: ${templateName}`);
      const arrayBuffer = await response.arrayBuffer();
      
      const workbook = new ExcelJS.Workbook();
      await workbook.xlsx.load(arrayBuffer);
      const worksheet = workbook.worksheets[0];

      if (!worksheet) throw new Error("Hoja no encontrada en la plantilla.");

      const monthName = format(selectedDate, 'MMMM', { locale: es }).toUpperCase();
      const year = selectedDate.getFullYear();

      const headerUser = monthlyData.auxiliaryId ? (await getDoc(doc(firestore, 'users', monthlyData.auxiliaryId))).data() as UserProfile || userProfile : userProfile;

      if (isTam) {
        worksheet.getCell('D4').value = `${headerUser.firstName} ${headerUser.lastName}`;
        worksheet.getCell('Z4').value = monthName;
        worksheet.getCell('AE4').value = year;
        worksheet.getCell('D5').value = headerUser.codSds;
        worksheet.getCell('T5').value = assignedVehicle.id;
        worksheet.getCell('AG5').value = headerUser.codInt;
      } else {
        worksheet.getCell('C5').value = `${headerUser.firstName} ${headerUser.lastName}`;
        worksheet.getCell('Y5').value = monthName;
        worksheet.getCell('AD5').value = year;
        worksheet.getCell('C6').value = headerUser.codSds;
        worksheet.getCell('S6').value = assignedVehicle.id;
        worksheet.getCell('AF6').value = headerUser.codInt;
      }

      const tabColumns = ['D','E','F','G','H','I','J','K','L','M','N','O','P','Q','R','S','T','U','V','W','X','Y','Z','AA','AB','AC','AD','AE','AF','AG','AH'];
      const tamColumns = ['E','F','G','H','I','J','K','L','M','N','O','P','Q','R','S','T','U','V','W','X','Y','Z','AA','AB','AC','AD','AE','AF','AG','AH','AI'];
      const columns = isTam ? tamColumns : tabColumns;

      const supplyItemsQuery = query(collection(firestore, 'supply_items'), where('placa', '==', userProfile.placa));
      const supplyItemsSnap = await getDocs(supplyItemsQuery);
      const idToOriginalNameMap = new Map<string, string>();
      supplyItemsSnap.docs.forEach(doc => {
          const item = doc.data() as SupplyItem;
          idToOriginalNameMap.set(doc.id, item.name);
      });

      const findBestMatchRow = (itemName: string, mapping: { [key: string]: number }): number | null => {
        const normalize = (str: string) => str.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9#\s]/g, '').replace(/\s+/g, ' ').trim();
        const normalizedItemName = normalize(itemName);
        
        for (const [templateName, row] of Object.entries(mapping)) {
            if (normalize(templateName) === normalizedItemName) {
                return row;
            }
        }
    
        const itemWords = new Set(normalizedItemName.split(' '));
        for (const [templateName, row] of Object.entries(mapping)) {
            const templateWords = normalize(templateName).split(' ');
            const templateWordSet = new Set(templateWords);
            
            let allWordsFound = true;
            for (const word of itemWords) {
                if (!templateWordSet.has(word)) {
                    allWordsFound = false;
                    break;
                }
            }
            if (allWordsFound) {
                return row;
            }
        }
        
        let bestMatch = { row: null as number | null, score: -1 };
        for (const [templateName, row] of Object.entries(mapping)) {
            const normalizedTemplateName = normalize(templateName);
            const templateWords = new Set(normalizedTemplateName.split(' '));
            const intersection = new Set([...itemWords].filter(x => templateWords.has(x)));
            const union = new Set([...itemWords, ...templateWords]);
            const score = intersection.size / union.size;
            if (score > bestMatch.score) {
                bestMatch = { row, score };
            }
        }
        return bestMatch.score > 0.6 ? bestMatch.row : null;
      };

      const kitDePartoItems = ['Pinza de Maguil (estéril)', 'Pinza Rochester (estéril)', 'Clip Umbilical', 'Batas desechables', 'Tijeras de material (estéril)', 'Pañal para bebe etapa 0', 'Pañal Adulto', 'Par de Guantes Quirurgicos', 'Gasas Esteril Pre-cortada', 'Perilla de Succión'];
      const kitDeDerramesItems = ['Guantes de caucho', 'Gel solidificante de fluidos', 'Escobilla', 'Recogedor', 'Toallas de papel', 'Bolsas Rojas (Patógenos)', 'Precillas de Seguridad para sellar bolsas', 'monogafas para protección', 'Jeringa de 50 ml', 'Tapabocas'];

      for (let day = 1; day <= 31; day++) {
          const dailyEntry = monthlyData.dailyEntries?.[day];
          const column = columns[day - 1];
          if (!column || !dailyEntry || !dailyEntry.items) continue;

          const stockByExcelRow = new Map<number, number>();

          for (const [itemId, stock] of Object.entries(dailyEntry.items)) {
              const originalName = idToOriginalNameMap.get(itemId);
              if (!originalName) continue;

              let isKit = false;
              if (/kit de parto/i.test(originalName)) {
                  isKit = true;
                  kitDePartoItems.forEach(kitItem => {
                      const row = findBestMatchRow(kitItem, itemMapping);
                      if (row !== null) {
                          stockByExcelRow.set(row, (stockByExcelRow.get(row) || 0) + stock);
                      }
                  });
              }
              if (/kit de derrames/i.test(originalName)) {
                  isKit = true;
                  kitDeDerramesItems.forEach(kitItem => {
                      const row = findBestMatchRow(kitItem, itemMapping);
                      if (row !== null) {
                          stockByExcelRow.set(row, (stockByExcelRow.get(row) || 0) + stock);
                      }
                  });
              }

              if (!isKit) {
                const row = findBestMatchRow(originalName, itemMapping);
                if (row !== null) {
                    stockByExcelRow.set(row, (stockByExcelRow.get(row) || 0) + stock);
                }
              }
          }

          for (const [row, totalStock] of stockByExcelRow.entries()) {
              worksheet.getCell(`${column}${row}`).value = totalStock;
          }
      }

      const buffer = await workbook.xlsx.writeBuffer();
      const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${templateName.replace('.xlsx', '')}_${assignedVehicle.id}_${selectedMonthId}.xlsx`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      a.remove();

      toast({ title: "Exportación Exitosa", description: "El archivo de inventario diario ha sido generado." });

    } catch (error) {
        console.error("Error exporting daily inventory:", error);
        toast({ variant: "destructive", title: "Error de Exportación", description: "No se pudo generar el archivo Excel. " + (error instanceof Error ? error.message : '') });
    } finally {
        setIsExporting(false);
    }
  };

  const variantMap: Record<BadgeVariant, string> = {
    destructive: 'border-destructive',
    orange: 'border-chart-5',
    warning: 'border-chart-4',
    success: 'border-chart-2',
    secondary: 'border-border',
  };
  
  if (isLoading) {
    return (
      <div className="flex h-full w-full items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin" />
        <p className="ml-4 text-muted-foreground">Cargando inventario...</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold font-headline">Control Diario de Insumos - Móvil {userProfile?.placa}</h1>
          <p className="text-muted-foreground">
            Verifique el estado de cada insumo, su vencimiento, y registre los faltantes.
          </p>
        </div>
        <div className="flex items-center gap-4">
            <Popover>
                <PopoverTrigger asChild>
                    <Button
                    variant={"outline"}
                    className={cn(
                        "w-[240px] justify-start text-left font-normal",
                        !selectedDate && "text-muted-foreground"
                    )}
                    >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {selectedDate ? format(selectedDate, "PPP", { locale: es }) : <span>Seleccione fecha</span>}
                    </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0">
                    <Calendar
                    mode="single"
                    selected={selectedDate}
                    onSelect={(date) => date && setSelectedDate(date)}
                    disabled={(date) => date > new Date() || date < new Date("2000-01-01")}
                    initialFocus
                    />
                </PopoverContent>
            </Popover>
            <Button variant="outline" onClick={handleExportDailyInventory} disabled={isExporting}>
              {isExporting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Download className="mr-2 h-4 w-4" />}
              Exportar Inventario Diario
            </Button>
        </div>
      </div>
      
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
            placeholder="Buscar insumo..."
            className="pl-10"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Registro de Control para el {format(selectedDate, "PPP", { locale: es })}</CardTitle>
          <CardDescription>
            Para generar los reportes mensuales, es crucial guardar un registro del inventario de cada día. Use este botón para guardar una "foto" del estado actual de su stock. Este registro se usa para llenar el archivo Excel.
          </CardDescription>
        </CardHeader>
        <CardContent>
            {isSnapshotSavedForDay ? (
                <Alert variant="success">
                    <Check className="h-4 w-4" />
                    <AlertTitle>Control Registrado</AlertTitle>
                    <AlertDescription>
                        Ya se ha guardado un control para este día. Puede volver a guardarlo para actualizarlo si es necesario.
                    </AlertDescription>
                </Alert>
            ) : (
                <Alert>
                    <AlertCircle className="h-4 w-4" />
                    <AlertTitle>Pendiente de Registro</AlertTitle>
                    <AlertDescription>
                        No se ha guardado ningún control de inventario para este día. Haga clic en el botón de abajo para registrarlo.
                    </AlertDescription>
                </Alert>
            )}
        </CardContent>
        <CardFooter>
             <Button onClick={handleSaveSnapshot} disabled={isSnapshotSaving || isLoading}>
                {isSnapshotSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Check className="mr-2 h-4 w-4" />}
                {isSnapshotSavedForDay ? 'Actualizar Control del Día' : 'Registrar Control del Día'}
            </Button>
        </CardFooter>
      </Card>
      
      <Accordion type="multiple" defaultValue={defaultAccordionOpen} key={searchTerm} className="w-full space-y-4">
        {Object.entries(filteredItemsByCategory).map(([category, items]) => (
          <AccordionItem value={category} key={category} className="border-none">
            <AccordionTrigger className="text-lg font-headline px-4 py-3 bg-muted/50 rounded-md hover:no-underline">
              {category}
            </AccordionTrigger>
            <AccordionContent className="pt-4">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {items.map((item) => {
                  const totalStock = item.lotes.reduce((sum, l) => sum + l.currentQuantity, 0);
                  const { variant, label } = getVencimientoInfo(item.lotes);
                  
                  return (
                  <Card key={item.id} className={cn(
                      'flex flex-col border-l-4',
                      totalStock <= 0 ? 'border-destructive' : variantMap[variant]
                  )}>
                    <CardHeader>
                        <div className="flex items-start justify-between gap-2">
                            <div className="flex flex-col">
                                <CardTitle className="text-base">{item.name}</CardTitle>
                            </div>
                            <Badge variant={totalStock <= 0 ? 'destructive' : variant} className="shrink-0">
                                {totalStock <= 0 ? 'FALTANTE' : label}
                            </Badge>
                        </div>
                    </CardHeader>
                    <CardContent className="flex items-center justify-between mt-auto">
                      <div className="text-sm text-muted-foreground">
                        <p>Stock Total: {totalStock}</p>
                      </div>
                      <div className="flex gap-2">
                        <Button size="icon" variant="destructive" onClick={() => handleMissingClick(item)} disabled={totalStock <= 0} className="h-9 w-9">
                          <MinusCircle className="h-4 w-4" />
                          <span className="sr-only">Faltante</span>
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                )})}
              </div>
            </AccordionContent>
          </AccordionItem>
        ))}
         {Object.keys(filteredItemsByCategory).length === 0 && searchTerm && (
            <div className="text-center py-8 text-muted-foreground">
                <p>No se encontraron resultados para &quot;{searchTerm}&quot;.</p>
            </div>
        )}
      </Accordion>


      <DailyControlDialog 
        isOpen={isDialogOpen}
        onOpenChange={setIsDialogOpen}
        item={selectedItem}
        onConfirm={handleConfirmShortage}
      />
    </div>
  );
}
