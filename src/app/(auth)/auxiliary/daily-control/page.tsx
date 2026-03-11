'use client';

import { useState, useMemo } from "react";
import * as ExcelJS from 'exceljs';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Check, MinusCircle, Download, Loader2 } from "lucide-react";
import { DailyControlDialog } from "@/components/auxiliary/DailyControlDialog";
import { Badge } from "@/components/ui/badge";
import { getVencimientoInfo, BadgeVariant } from "@/lib/status-helper";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import { useFirebase, useCollection, useMemoFirebase } from "@/firebase";
import { collection, doc, updateDoc, setDoc, serverTimestamp, query, where, getDocs, limit, deleteDoc, getDoc } from 'firebase/firestore';
import type { SupplyCategory, SupplyItem, InventoryLot, CombinedInventoryItem } from '@/lib/types';
import { tabItemRowMapping, tamItemRowMapping } from '@/lib/daily-inventory-mapping';
import { FirestorePermissionError, errorEmitter } from '@/firebase/errors';

type ShortageDetails = {
  loteId: string; // This is the Document ID of the lot
  quantity: number;
  reason: 'gasto' | 'vencimiento';
  historyNumber: string;
};

export default function DailyControlPage() {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState<CombinedInventoryItem | null>(null);
  const [isSnapshotSaving, setIsSnapshotSaving] = useState(false);

  const { firestore } = useFirebase();
  const { userProfile } = useAuth();
  const { toast } = useToast();

  // Fetch data
  const itemsQuery = useMemoFirebase(() => {
    if (!firestore || !userProfile?.placa) return null;
    return query(collection(firestore, 'supply_items'), where('placa', '==', userProfile.placa))
  }, [firestore, userProfile?.placa]);
  const { data: supplyItems, isLoading: isLoadingItems } = useCollection<SupplyItem>(itemsQuery);

  const lotsQuery = useMemoFirebase(() => {
    if (!firestore || !userProfile?.placa) return null;
    return query(collection(firestore, 'inventory_lots'), where('placa', '==', userProfile.placa))
  }, [firestore, userProfile?.placa]);
  const { data: inventoryLots, isLoading: isLoadingLots } = useCollection<InventoryLot>(lotsQuery);

  const categoriesQuery = useMemoFirebase(() => firestore ? collection(firestore, 'supply_categories') : null, [firestore]);
  const { data: categories, isLoading: isLoadingCategories } = useCollection<SupplyCategory>(categoriesQuery);


  const isLoading = isLoadingItems || isLoadingLots || isLoadingCategories;
  
  const assignedVehicle = useMemo(() => ({
      id: userProfile?.placa || '',
      type: userProfile?.placa?.startsWith('TAM') ? 'TAM' : 'BÁSICA'
  }), [userProfile]);

  const allItems: CombinedInventoryItem[] = useMemo(() => {
    if (isLoading || !supplyItems || !inventoryLots || !categories) return [];
    
    const categoryMap = new Map(categories.map(c => [c.id, c.name]));

    return supplyItems.map(item => ({
        ...item,
        lotes: inventoryLots.filter(lot => lot.supplyItemId === item.id),
        category: categoryMap.get(item.supplyCategoryId) || 'Desconocido'
    })).filter(item => item.lotes.length > 0);
  }, [isLoading, supplyItems, inventoryLots, categories]);

  const categoryLabels: Record<string, string> = useMemo(() => {
      if (!categories) return {};
      return Object.fromEntries(categories.map(c => [c.name, c.name]));
  }, [categories]);

  const handleSaveSnapshot = async () => {
    if (!firestore || !userProfile?.placa || !allItems) {
      toast({ variant: 'destructive', title: 'Error', description: 'Datos no disponibles para guardar.' });
      return;
    }
    setIsSnapshotSaving(true);
    
    const today = new Date();
    const day = today.getDate();
    const monthId = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;
    const docId = `${userProfile.placa}_${monthId}`;
    const docRef = doc(firestore, 'monthly_inventory_snapshots', docId);

    const stockSnapshot = Object.fromEntries(
        allItems.map(item => [item.id, item.lotes.reduce((sum, l) => sum + l.currentQuantity, 0)])
    );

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
                updatedAt: serverTimestamp(),
                auxiliaryId: userProfile.id, // Ensure auxiliaryId is updated
            });
        } else {
            const docData = {
                id: docId,
                vehiclePlate: userProfile.placa,
                monthId: monthId,
                auxiliaryId: userProfile.id,
                dailyEntries: {
                    [day]: dailyEntry
                },
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp()
            };
            await setDoc(docRef, docData);
        }
        toast({ title: 'Control Guardado', description: "El inventario de hoy ha sido registrado exitosamente." });
    } catch (error) {
        console.error("Error saving inventory snapshot:", error);
        errorEmitter.emit('permission-error', new FirestorePermissionError({
            path: docRef.path,
            operation: 'write', // Simplified operation for rules
            requestResourceData: { auxiliaryId: userProfile.id } // Key data for rules
        }));
        toast({ variant: 'destructive', title: 'Error al Guardar', description: 'No se pudo registrar el control diario.' });
    } finally {
        setIsSnapshotSaving(false);
    }
};


  const handleMissingClick = (item: CombinedInventoryItem) => {
    setSelectedItem(item);
    setIsDialogOpen(true);
  };
  
  const handleConfirmShortage = async (details: ShortageDetails) => {
    if (!selectedItem || !userProfile?.placa || !firestore) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "No se pudo registrar el faltante. Faltan datos del item o vehículo.",
      });
      return;
    }

    const lotToUpdate = selectedItem.lotes.find(l => l.id === details.loteId);

    if (!lotToUpdate) {
      toast({ variant: "destructive", title: "Error", description: "Lote seleccionado no encontrado." });
      return;
    }

    const newQuantity = lotToUpdate.currentQuantity - details.quantity;
    const lotRef = doc(firestore, 'inventory_lots', details.loteId);

    // Find vehicle to create supply request
    const vehiclesRef = collection(firestore, 'vehicles');
    const q = query(vehiclesRef, where('licensePlate', '==', userProfile.placa), limit(1));
    let vehicleSnap;
    try {
        vehicleSnap = await getDocs(q);
    } catch (error) {
        errorEmitter.emit(
            'permission-error',
            new FirestorePermissionError({ path: 'vehicles', operation: 'list' })
        );
        return;
    }

    if (vehicleSnap.empty) {
      toast({ variant: "destructive", title: "Error", description: "Vehículo no encontrado para generar solicitud." });
      return;
    }
    const vehicleId = vehicleSnap.docs[0].id;

    // Create DailySupplyUsage record
    const usageRef = doc(collection(firestore, 'daily_supply_usage'));
    const usageData = {
      id: usageRef.id,
      inventoryLotId: details.loteId,
      quantityUsed: details.quantity,
      usageDate: new Date().toISOString().split('T')[0],
      auxiliaryUserId: userProfile.id,
      vehicleId: vehicleId,
      statusIndicator: 'FALTANTE' as const,
      notes: `Reportado por ${details.reason}. HC: ${details.historyNumber || 'N/A'}.`,
      createdAt: serverTimestamp()
    };
    try {
        await setDoc(usageRef, usageData);
    } catch (error) {
        errorEmitter.emit('permission-error', new FirestorePermissionError({
            path: usageRef.path,
            operation: 'create',
            requestResourceData: usageData
        }));
        return;
    }

    // Create SupplyRequest
    const requestRef = doc(collection(firestore, 'supply_requests'));
    const requestData = {
        id: requestRef.id,
        requestedByUserId: userProfile.id,
        vehicleId: vehicleId,
        requestDate: serverTimestamp(),
        status: 'Pending',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
    };
    try {
        await setDoc(requestRef, requestData);
    } catch (error) {
         errorEmitter.emit('permission-error', new FirestorePermissionError({
            path: requestRef.path,
            operation: 'create',
            requestResourceData: requestData
        }));
        return;
    }

    // Create SupplyRequestItem
    const requestItemRef = doc(collection(firestore, `supply_requests/${requestRef.id}/items`));
    const requestItemData = {
      id: requestItemRef.id,
      supplyRequestId: requestRef.id,
      supplyItemId: selectedItem.id,
      requestedQuantity: details.quantity,
      itemStatus: 'Requested' as const,
      notes: details.reason === 'gasto' && details.historyNumber ? `HC: ${details.historyNumber}` : `Motivo: ${details.reason}`,
      createdAt: serverTimestamp(),
      requestedByUserId: userProfile.id,
    };
    try {
        await setDoc(requestItemRef, requestItemData);
    } catch (error) {
        errorEmitter.emit('permission-error', new FirestorePermissionError({
            path: requestItemRef.path,
            operation: 'create',
            requestResourceData: requestItemData
        }));
        return;
    }
    
    // Now, handle the inventory update/deletion
    if (newQuantity > 0) {
      const lotUpdateData = {
        currentQuantity: newQuantity,
        updatedAt: serverTimestamp()
      };
      try {
        await updateDoc(lotRef, lotUpdateData);
      } catch (error) {
          errorEmitter.emit('permission-error', new FirestorePermissionError({
              path: lotRef.path,
              operation: 'update',
              requestResourceData: lotUpdateData
          }));
          return;
      }
      toast({
        title: "Stock actualizado y solicitud generada",
        description: `Se han retirado ${details.quantity} unidad(es) de ${selectedItem.name}.`,
      });
    } else {
      // Quantity is 0 or less, so delete the lot.
      try {
        await deleteDoc(lotRef);
      } catch(error) {
          errorEmitter.emit('permission-error', new FirestorePermissionError({
              path: lotRef.path,
              operation: 'delete'
          }));
          return;
      }
      
      const wasLastLot = selectedItem.lotes.length === 1;
      if (wasLastLot) {
        // This was the last lot, so delete the parent supply item as well.
        const itemRef = doc(firestore, 'supply_items', selectedItem.id);
        try {
            await deleteDoc(itemRef);
        } catch(error) {
            errorEmitter.emit('permission-error', new FirestorePermissionError({
                path: itemRef.path,
                operation: 'delete'
            }));
            return;
        }
        toast({
          title: "Insumo Agotado y Eliminado",
          description: `${selectedItem.name} ahora tiene 0 stock y ha sido eliminado de la lista.`,
        });
      } else {
        toast({
          title: "Lote Agotado",
          description: `El lote ${lotToUpdate.lotNumber} de ${selectedItem.name} ha sido agotado y eliminado.`,
        });
      }
    }
  };

  const handleExportDailyInventory = async () => {
    if (!userProfile || !assignedVehicle.id) {
      toast({
        variant: "destructive",
        title: "Error de Exportación",
        description: "No se pudieron cargar los datos del usuario o del vehículo.",
      });
      return;
    }

    const isTam = assignedVehicle.type === 'TAM';
    const templateName = isTam ? 'inventario_diario_medicalizada.xlsx' : 'inventario_diario_basico.xlsx';
    const itemMapping = isTam ? tamItemRowMapping : tabItemRowMapping;
    
    try {
      const response = await fetch(`/templates/${templateName}`);
      if (!response.ok) throw new Error(`Plantilla no encontrada: ${templateName}`);
      const arrayBuffer = await response.arrayBuffer();
      
      const workbook = new ExcelJS.Workbook();
      await workbook.xlsx.load(arrayBuffer);
      const worksheet = workbook.worksheets[0];

      if (!worksheet) throw new Error("Hoja no encontrada en la plantilla.");

      const now = new Date();
      const month = now.toLocaleString('es-CO', { month: 'long' }).toUpperCase();
      const year = now.getFullYear();
      const day = now.getDate();

      // Header
      if (isTam) {
        worksheet.getCell('D4').value = `${userProfile.firstName} ${userProfile.lastName}`;
        worksheet.getCell('Z4').value = month;
        worksheet.getCell('AE4').value = year;
        worksheet.getCell('D5').value = userProfile.codSds;
        worksheet.getCell('T5').value = assignedVehicle.id;
        worksheet.getCell('AG5').value = userProfile.codInt;
      } else { // TAB
        worksheet.getCell('C5').value = `${userProfile.firstName} ${userProfile.lastName}`;
        worksheet.getCell('Y5').value = month;
        worksheet.getCell('AD5').value = year;
        worksheet.getCell('C6').value = userProfile.codSds;
        worksheet.getCell('S6').value = assignedVehicle.id;
        worksheet.getCell('AF6').value = userProfile.codInt;
      }

      // Body
      const tabColumns = ['D','E','F','G','H','I','J','K','L','M','N','O','P','Q','R','S','T','U','V','W','X','Y','Z','AA','AB','AC','AD','AE','AF','AG','AH'];
      const tamColumns = ['E','F','G','H','I','J','K','L','M','N','O','P','Q','R','S','T','U','V','W','X','Y','Z','AA','AB','AC','AD','AE','AF','AG','AH','AI'];
      const columns = isTam ? tamColumns : tabColumns;
      const column = columns[day - 1];

      if (column) {
          const normalize = (str: string) => str ? str.toLowerCase().replace(/[^a-z0-9]/g, '') : '';
          
          for (const [itemName, row] of Object.entries(itemMapping)) {
              const normalizedItemName = normalize(itemName);
              const inventoryItem = allItems.find(i => normalize(i.name) === normalizedItemName);
              const stock = inventoryItem ? inventoryItem.lotes.reduce((sum, l) => sum + l.currentQuantity, 0) : 0;
              worksheet.getCell(`${column}${row}`).value = stock;
          }
      }

      // Download
      const buffer = await workbook.xlsx.writeBuffer();
      const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${templateName.replace('.xlsx', '')}_${assignedVehicle.id}_${now.toISOString().split('T')[0]}.xlsx`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      a.remove();

      toast({
        title: "Exportación Exitosa",
        description: "El archivo de inventario diario ha sido generado.",
      });

    } catch (error) {
        console.error("Error exporting daily inventory:", error);
        toast({
            variant: "destructive",
            title: "Error de Exportación",
            description: "No se pudo generar el archivo Excel. Verifique la consola.",
        });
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
          <h1 className="text-2xl font-bold font-headline">Control Diario de Insumos</h1>
          <p className="text-muted-foreground">
            Verifique el estado de cada insumo, su vencimiento, y registre los faltantes.
          </p>
        </div>
        <div className="flex items-center gap-2">
            <Button variant="outline" onClick={handleSaveSnapshot} disabled={isSnapshotSaving || isLoading}>
                {isSnapshotSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Check className="mr-2 h-4 w-4" />}
                Registrar Control de Hoy
            </Button>
            <Button variant="outline" onClick={handleExportDailyInventory}>
              <Download className="mr-2 h-4 w-4" />
              Exportar Inventario Diario
            </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {allItems.map((item) => {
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
                        <p className="text-xs text-muted-foreground pt-1">{item.category}</p>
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

      <DailyControlDialog 
        isOpen={isDialogOpen}
        onOpenChange={setIsDialogOpen}
        item={selectedItem}
        onConfirm={handleConfirmShortage}
      />
    </div>
  );
}
