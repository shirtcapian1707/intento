'use client';
import { useMemo, useState, useEffect, useCallback } from "react";
import { format } from 'date-fns';
import * as ExcelJS from 'exceljs';
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Filter, Download, Loader2, RefreshCw, Trash2, Edit } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useFirebase, useCollection, useMemoFirebase } from "@/firebase";
import { collection, collectionGroup, getDocs, query, doc, updateDoc, serverTimestamp, orderBy, deleteDoc, where } from "firebase/firestore";
import type { Vehicle, UserProfile, SupplyItem, SupplyRequest, SupplyRequestItem as SupplyRequestItemType, DeliveredLote } from "@/lib/types";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/contexts/AuthContext";
import { Label } from "@/components/ui/label";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { ManageRequestItemDialog } from "@/components/warehouse/ManageRequestItemDialog";
import { Badge } from "@/components/ui/badge";

interface EnrichedRequestItem extends SupplyRequestItemType {
  requesterName: string;
  requesterCodSds?: string;
  requesterRole?: string;
  vehicleIdentifier: string;
  requestDate: string; 
  requestDateObject?: Date;
  registroInvima?: string;
}

export default function RequestsPage() {
  const [filterUnit, setFilterUnit] = useState<string>("all");
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const { toast } = useToast();
  const { firestore } = useFirebase();
  const { userProfile: warehouseProfile } = useAuth();
  const [isLoading, setIsLoading] = useState(true);
  const [isGenerating, setIsGenerating] = useState(false);
  const [items, setItems] = useState<EnrichedRequestItem[]>([]);
  const [activeTab, setActiveTab] = useState('pending');
  const [temperatura, setTemperatura] = useState('');
  const [humedad, setHumedad] = useState('');
  const [deleteAlert, setDeleteAlert] = useState<{ isOpen: boolean; item: EnrichedRequestItem | null }>({ isOpen: false, item: null });

  // States for the management dialog
  const [isManageDialogOpen, setIsManageDialogOpen] = useState(false);
  const [currentItemToManage, setCurrentItemToManage] = useState<EnrichedRequestItem | null>(null);

  const [loteSuggestions, setLoteSuggestions] = useState<string[]>([]);
  const [invimaSuggestions, setInvimaSuggestions] = useState<string[]>([]);

  const { data: vehicles } = useCollection<Vehicle>(
    useMemoFirebase(() => firestore ? collection(firestore, 'vehicles') : null, [firestore])
  );

  const fetchData = useCallback(async () => {
    if (!firestore) return;
    setIsLoading(true);

    try {
      const [requestsSnap, itemsSnap, supplyItemsSnap, usersSnap, vehiclesSnap] = await Promise.all([
        getDocs(query(collection(firestore, 'supply_requests'), orderBy('requestDate', 'desc'))),
        getDocs(query(collectionGroup(firestore, 'items'))),
        getDocs(collection(firestore, 'supply_items')),
        getDocs(collection(firestore, 'users')),
        getDocs(collection(firestore, 'vehicles')),
      ]);

      const requests = requestsSnap.docs.map(d => ({ ...d.data(), id: d.id })) as SupplyRequest[];
      const requestItems = itemsSnap.docs.map(d => ({ ...d.data(), id: d.id })) as SupplyRequestItemType[];
      const localVehicles = vehiclesSnap.docs.map(d => ({ ...d.data(), id: d.id })) as Vehicle[];
      
      const requestMap = new Map(requests.map(r => [r.id, r]));
      const supplyItemMap = new Map(supplyItemsSnap.docs.map(i => [i.id, i.data() as SupplyItem]));
      const userMap = new Map(usersSnap.docs.map(u => [u.id, u.data() as UserProfile]));
      const vehicleMap = new Map(localVehicles.map(v => [v.id, v.cardIdentifier]));

      const enriched = requestItems.map(item => {
        const parentRequest = requestMap.get(item.supplyRequestId);
        if (!parentRequest) return null;

        const requestDate = parentRequest.requestDate?.toDate();
        const requesterProfile = userMap.get(parentRequest.requestedByUserId);
        const supplyItemData = supplyItemMap.get(item.supplyItemId);

        return {
          ...item,
          itemName: item.itemName || supplyItemData?.name || 'Desconocido',
          registroInvima: supplyItemData?.registroInvima || '',
          requesterName: requesterProfile ? `${requesterProfile.firstName} ${requesterProfile.lastName}` : 'Desconocido',
          requesterCodSds: requesterProfile?.codSds || '',
          requesterRole: requesterProfile?.role || 'auxiliary',
          vehicleIdentifier: vehicleMap.get(parentRequest.vehicleId) || 'N/A',
          requestDate: requestDate ? format(requestDate, 'dd/MM/yyyy HH:mm') : 'N/A',
          requestDateObject: requestDate,
        };
      }).filter(Boolean) as EnrichedRequestItem[];

      setItems(enriched);
    } catch (error) {
      console.error("Error fetching requests:", error);
      toast({ variant: "destructive", title: "Error", description: "No se pudieron cargar las solicitudes." });
    } finally {
      setIsLoading(false);
    }
  }, [firestore, toast]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  useEffect(() => {
    const loteSet = new Set<string>();
    const invimaSet = new Set<string>();
    items.forEach(item => {
      if(item.deliveredLotes) {
        item.deliveredLotes.forEach(lote => {
          if (lote.loteEntregado) loteSet.add(lote.loteEntregado);
          if (lote.registroInvimaEntregado) invimaSet.add(lote.registroInvimaEntregado);
        });
      }
    });
    setLoteSuggestions(Array.from(loteSet));
    setInvimaSuggestions(Array.from(invimaSet));
  }, [items]);


  useEffect(() => {
    setSelectedIds(new Set());
  }, [filterUnit]);


  const handleManageClick = (item: EnrichedRequestItem) => {
    setCurrentItemToManage(item);
    setIsManageDialogOpen(true);
  }

  const handleSaveDelivery = async (itemId: string, deliveredLotes: DeliveredLote[]) => {
    if (!firestore) return;
    
    const itemToUpdate = items.find(i => i.id === itemId);
    if (!itemToUpdate) return;
    
    const itemRef = doc(firestore, `supply_requests/${itemToUpdate.supplyRequestId}/items`, itemId);
    
    const totalFulfilled = deliveredLotes.reduce((sum, lote) => sum + Number(lote.fulfilledQuantity || 0), 0);
    let newStatus: SupplyRequestItemType['itemStatus'] = 'Requested';

    if (totalFulfilled >= itemToUpdate.requestedQuantity) {
      newStatus = 'Fulfilled';
    } else if (totalFulfilled > 0) {
      newStatus = 'Partially Fulfilled';
    }

    try {
      await updateDoc(itemRef, {
        deliveredLotes: deliveredLotes,
        fulfilledQuantity: totalFulfilled,
        itemStatus: newStatus,
        updatedAt: serverTimestamp(),
      });

      // Update parent request status to Ready if something was delivered
      const requestRef = doc(firestore, 'supply_requests', itemToUpdate.supplyRequestId);
      await updateDoc(requestRef, {
          status: 'Ready',
          updatedAt: serverTimestamp()
      });

      toast({ title: "Cambios guardados", description: "La gestión de entrega ha sido actualizada." });
      fetchData(); 

    } catch (error) {
      console.error("Error saving delivery:", error);
      toast({ variant: "destructive", title: "Error", description: "No se pudo guardar la entrega." });
    }
  };
  
  
  const filteredItems = useMemo(() => {
    return items.filter(item => {
      if (filterUnit === 'all') return true;
      const vehicle = vehicles?.find(v => v.id === filterUnit);
      return item.vehicleIdentifier === vehicle?.cardIdentifier;
    });
  }, [items, filterUnit, vehicles]);

  const pendingItems = useMemo(() => {
    return filteredItems.filter(item => item.itemStatus === 'Requested' || item.itemStatus === 'Partially Fulfilled');
  }, [filteredItems]);

  const completedItems = useMemo(() => {
    return filteredItems.filter(item => item.itemStatus === 'Fulfilled' || item.itemStatus === 'Unavailable');
  }, [filteredItems]);


  const handleItemSelection = (checked: boolean, item: EnrichedRequestItem) => {
    const newSet = new Set(selectedIds);
    if (checked) {
      if (newSet.size >= 10) {
        toast({ variant: "destructive", title: "Límite alcanzado", description: "Máximo 10 insumos por exportación." });
        return;
      }
      if (newSet.size > 0) {
        const firstSelectedId = newSet.values().next().value;
        const firstSelectedItem = items.find(i => i.id === firstSelectedId);
        if (firstSelectedItem && firstSelectedItem.vehicleIdentifier !== item.vehicleIdentifier) {
          toast({ variant: "destructive", title: "Error", description: "Deben ser del mismo móvil." });
          return;
        }
      }
      newSet.add(item.id);
    } else {
      newSet.delete(item.id);
    }
    setSelectedIds(newSet);
  };

  const handleSelectAll = (checked: boolean, list: 'pending' | 'completed') => {
    const itemsToSelect = list === 'pending' ? pendingItems : completedItems;
    if (checked) {
      if (filterUnit === 'all' && itemsToSelect.length > 0) {
        const firstVehicle = itemsToSelect[0].vehicleIdentifier;
        if (!itemsToSelect.every(item => item.vehicleIdentifier === firstVehicle)) {
          toast({ variant: 'destructive', title: 'Filtro necesario', description: 'Filtre por una móvil primero.' });
          return;
        }
      }
      const itemsToAdd = itemsToSelect.slice(0, 10);
      setSelectedIds(new Set(itemsToAdd.map(item => item.id)));
    } else {
      setSelectedIds(new Set());
    }
  };

  const handleExport = async () => {
    if (selectedIds.size === 0) return;
    const itemsToExport = items.filter(item => selectedIds.has(item.id));
    if (!warehouseProfile) return;

    setIsGenerating(true);

    try {
        const response = await fetch(`/templates/FORMATO.SOLICITUD.DE.INSUMOS.xlsx`);
        if (!response.ok) throw new Error('Plantilla no encontrada.');
        
        const arrayBuffer = await response.arrayBuffer();
        const workbook = new ExcelJS.Workbook();
        await workbook.xlsx.load(arrayBuffer);
        const worksheet = workbook.worksheets[0];

        const firstItem = itemsToExport[0];
        const requesterName = firstItem.requesterName;
        const warehouseName = `${warehouseProfile.firstName} ${warehouseProfile.lastName}`;
        const now = new Date();

        // Header
        worksheet.getCell('B4').value = format(firstItem.requestDateObject || now, 'dd/MM/yyyy');
        worksheet.getCell('E4').value = firstItem.vehicleIdentifier;
        worksheet.getCell('I4').value = firstItem.requesterCodSds || '';
        
        // 1. REQUESTED SECTION (Starts at row 7, has 10 spaces)
        const N_req = itemsToExport.length;
        const shift_req = Math.max(0, N_req - 10);
        if (shift_req > 0) {
            worksheet.insertRows(17, shift_req); // Insert before signatures
        }

        itemsToExport.forEach((item, idx) => {
            const row = 7 + idx;
            worksheet.getCell(`A${row}`).value = item.itemName;
            
            // Extract HC from auxiliary notes if present
            const hcMatch = item.notes?.match(/HC:\s*([\w\d]+)/);
            worksheet.getCell(`C${row}`).value = hcMatch ? hcMatch[1] : '';
            
            const isVenc = item.notes?.toLowerCase().includes("vencimiento");
            worksheet.getCell(`E${row}`).value = !isVenc ? 'X' : ''; // Consumo
            worksheet.getCell(`F${row}`).value = isVenc ? 'X' : '';  // Vencimiento o Daño
            
            // Note: Since multi-lot is for delivery, we use requested quantity and info for this section
            worksheet.getCell(`G${row}`).value = ''; // In the provided mapping G7 is Lote (Requested)
            worksheet.getCell(`H${row}`).value = item.registroInvima || '';
            worksheet.getCell(`J${row}`).value = item.requestedQuantity;
        });

        const signature1Base = 19 + shift_req;
        worksheet.getCell(`A${signature1Base}`).value = requesterName;
        worksheet.getCell(`B${signature1Base + 1}`).value = 'Auxiliar de Enfermería';
        worksheet.getCell(`H${signature1Base}`).value = warehouseName;
        worksheet.getCell(`I${signature1Base + 1}`).value = 'Encargada de Almacén';

        // Delivery Header
        const deliveryHeaderBase = 25 + shift_req;
        worksheet.getCell(`A${deliveryHeaderBase + 1}`).value = format(now, 'dd/MM/yyyy');
        worksheet.getCell(`E${deliveryHeaderBase}`).value = format(now, 'HH:mm');
        worksheet.getCell(`G${deliveryHeaderBase + 1}`).value = temperatura ? `${temperatura}°C` : '';
        worksheet.getCell(`I${deliveryHeaderBase + 1}`).value = humedad ? `${humedad}%` : '';

        // 2. DELIVERED SECTION (Starts at row 28 + shift_req)
        // Flatten all delivered lots from all items to export
        const deliveredRows: any[] = [];
        itemsToExport.forEach(item => {
            if (item.deliveredLotes && item.deliveredLotes.length > 0) {
                item.deliveredLotes.forEach(lot => {
                    deliveredRows.push({
                        name: item.itemName,
                        venc: lot.vencimientoEntregado,
                        lote: lot.loteEntregado,
                        invima: lot.registroInvimaEntregado,
                        qty: lot.fulfilledQuantity
                    });
                });
            } else if (item.itemStatus === 'Fulfilled' || item.itemStatus === 'Partially Fulfilled') {
                // Fallback for single lot if present
                deliveredRows.push({
                    name: item.itemName,
                    venc: item.vencimientoEntregado,
                    lote: item.loteEntregado,
                    invima: item.registroInvimaEntregado,
                    qty: item.fulfilledQuantity
                });
            }
        });

        const N_del = deliveredRows.length;
        const shift_del = Math.max(0, N_del - 10);
        const deliveredBaseRow = 28 + shift_req;
        
        if (shift_del > 0) {
            worksheet.insertRows(deliveredBaseRow + 10, shift_del);
        }

        deliveredRows.forEach((row, idx) => {
            const r = deliveredBaseRow + idx;
            worksheet.getCell(`A${r}`).value = row.name;
            if (row.venc) worksheet.getCell(`F${r}`).value = new Date(row.venc + 'T00:00:00');
            worksheet.getCell(`G${r}`).value = row.lote || '';
            worksheet.getCell(`H${r}`).value = row.invima || '';
            worksheet.getCell(`J${r}`).value = row.qty || 0;
        });

        // Final Signatures
        const totalShift = shift_req + shift_del;
        const signature2Base = 40 + totalShift;
        worksheet.getCell(`A${signature2Base}`).value = warehouseName;
        worksheet.getCell(`B${signature2Base + 2}`).value = 'Encargada de Almacén';
        worksheet.getCell(`H${signature2Base}`).value = requesterName;
        worksheet.getCell(`I${signature2Base + 2}`).value = 'Auxiliar de Enfermería';

        const buffer = await workbook.xlsx.writeBuffer();
        const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `Solicitud_${firstItem.vehicleIdentifier}_${format(now, 'yyyy-MM-dd')}.xlsx`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        a.remove();
        toast({ title: "Exportación Exitosa" });

    } catch (error) {
        console.error(error);
        toast({ variant: "destructive", title: "Error", description: "No se pudo generar el Excel." });
    } finally {
        setIsGenerating(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!firestore || !deleteAlert.item) return;
    const { supplyRequestId, id } = deleteAlert.item;
    try {
        await deleteDoc(doc(firestore, `supply_requests/${supplyRequestId}/items`, id));
        toast({ title: "Eliminado", description: "El insumo ha sido eliminado del historial." });
        fetchData(); 
    } catch (error) {
        toast({ variant: "destructive", title: "Error", description: "No se pudo eliminar." });
    } finally {
        setDeleteAlert({ isOpen: false, item: null });
    }
  };

  const renderTable = (listItems: EnrichedRequestItem[], type: 'pending' | 'completed') => (
    <div className="border rounded-lg overflow-x-auto">
      <Table className="min-w-max">
        <TableHeader>
          <TableRow>
            <TableHead className="w-[50px]">
              <Checkbox
                checked={listItems.length > 0 && listItems.every(item => selectedIds.has(item.id))}
                onCheckedChange={(checked) => handleSelectAll(Boolean(checked), type)}
              />
            </TableHead>
            <TableHead>Fecha</TableHead>
            <TableHead>Ítem</TableHead>
            <TableHead>Móvil</TableHead>
            <TableHead>Solicitó</TableHead>
            <TableHead>Cant. Solicitada</TableHead>
            <TableHead>Cant. Entregada</TableHead>
            <TableHead>Estado</TableHead>
            <TableHead>Notas Auxiliar</TableHead>
            <TableHead className="text-right">Acciones</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
            {isLoading ? (
              <TableRow><TableCell colSpan={10} className="h-24 text-center"><Loader2 className="mx-auto h-6 w-6 animate-spin" /></TableCell></TableRow>
            ) : listItems.length > 0 ? (
              listItems.map(item => (
                <TableRow key={item.id}>
                  <TableCell>
                    <Checkbox
                      checked={selectedIds.has(item.id)}
                      onCheckedChange={(checked) => handleItemSelection(Boolean(checked), item)}
                    />
                  </TableCell>
                  <TableCell>{item.requestDate}</TableCell>
                  <TableCell className="font-medium">{item.itemName}</TableCell>
                  <TableCell>{item.vehicleIdentifier}</TableCell>
                  <TableCell>{item.requesterName}</TableCell>
                  <TableCell className="font-mono text-center">{item.requestedQuantity}</TableCell>
                  <TableCell className="font-mono text-center">{item.fulfilledQuantity || 0}</TableCell>
                  <TableCell>
                    <Badge variant={
                      item.itemStatus === 'Fulfilled' ? 'success' :
                      item.itemStatus === 'Partially Fulfilled' ? 'warning' :
                      item.itemStatus === 'Unavailable' ? 'destructive' :
                      'secondary'
                    }>{
                      item.itemStatus === 'Requested' ? 'Pendiente' :
                      item.itemStatus === 'Partially Fulfilled' ? 'Parcial' :
                      item.itemStatus === 'Fulfilled' ? 'Entregado' : 'Agotado'
                    }</Badge>
                  </TableCell>
                  <TableCell className="max-w-xs truncate text-xs text-muted-foreground">{item.notes || '-'}</TableCell>
                  <TableCell className="text-right">
                    {type === 'pending' ? (
                      <Button variant="ghost" size="sm" onClick={() => handleManageClick(item)}>
                        <Edit className="mr-2 h-4 w-4" />
                        Gestionar
                      </Button>
                    ) : (
                      <Button variant="ghost" size="icon" onClick={() => setDeleteAlert({ isOpen: true, item })}>
                          <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow><TableCell colSpan={10} className="h-24 text-center">No hay registros.</TableCell></TableRow>
            )}
        </TableBody>
      </Table>
    </div>
  );

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold font-headline">Solicitudes de Suministros</h1>
          <p className="text-muted-foreground">Gestión de entregas y reporte de almacén.</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1">
              <Label htmlFor="temperatura" className="text-xs shrink-0">Temp(°C)</Label>
              <Input id="temperatura" type="number" placeholder="°C" className="w-16 h-9" value={temperatura} onChange={e => setTemperatura(e.target.value)} />
          </div>
          <div className="flex items-center gap-1">
              <Label htmlFor="humedad" className="text-xs shrink-0">Hum(%)</Label>
              <Input id="humedad" type="number" placeholder="%" className="w-16 h-9" value={humedad} onChange={e => setHumedad(e.target.value)} />
          </div>
          <Button variant="outline" size="icon" onClick={fetchData} disabled={isLoading}>
            <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
          </Button>
          <Button onClick={handleExport} disabled={selectedIds.size === 0 || isGenerating}>
            {isGenerating ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Download className="mr-2 h-4 w-4" />}
            Exportar
          </Button>
          <Select value={filterUnit} onValueChange={setFilterUnit}>
            <SelectTrigger className="w-full sm:w-[180px]">
              <SelectValue placeholder="Móvil" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todas</SelectItem>
              {vehicles?.map((v) => (
                <SelectItem key={v.id} value={v.id}>{v.cardIdentifier}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
      
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="pending">Solicitudes Pendientes</TabsTrigger>
            <TabsTrigger value="completed">Insumos Entregados</TabsTrigger>
        </TabsList>
        <TabsContent value="pending">{renderTable(pendingItems, 'pending')}</TabsContent>
        <TabsContent value="completed">{renderTable(completedItems, 'completed')}</TabsContent>
      </Tabs>
      
      <ManageRequestItemDialog 
        isOpen={isManageDialogOpen}
        onOpenChange={setIsManageDialogOpen}
        item={currentItemToManage}
        onSave={handleSaveDelivery}
        loteSuggestions={loteSuggestions}
        invimaSuggestions={invimaSuggestions}
      />

      <AlertDialog open={deleteAlert.isOpen} onOpenChange={(isOpen) => setDeleteAlert({ ...deleteAlert, isOpen })}>
        <AlertDialogContent>
            <AlertDialogHeader>
                <AlertDialogTitle>¿Está seguro?</AlertDialogTitle>
                <AlertDialogDescription>Esta acción eliminará el registro del historial.</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
                <AlertDialogCancel onClick={() => setDeleteAlert({ isOpen: false, item: null })}>Cancelar</AlertDialogCancel>
                <AlertDialogAction onClick={handleConfirmDelete} className="bg-destructive hover:bg-destructive/90">Eliminar</AlertDialogAction>
            </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
