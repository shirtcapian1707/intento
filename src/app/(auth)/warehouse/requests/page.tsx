'use client';
import { useMemo, useState, useEffect, useCallback } from "react";
import { addHours, format } from 'date-fns';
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
import { Filter, Download, Loader2, RefreshCw } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useFirebase, useCollection, useMemoFirebase } from "@/firebase";
import { collection, collectionGroup, getDocs, query, doc, updateDoc, serverTimestamp, orderBy } from "firebase/firestore";
import type { Vehicle, UserProfile, SupplyItem, SupplyRequest, SupplyRequestItem as SupplyRequestItemType } from "@/lib/types";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

type Status = "Requested" | "Fulfilled" | "Unavailable";

interface EnrichedRequestItem extends SupplyRequestItemType {
  // Enriched fields
  itemName: string;
  requesterName: string;
  vehicleIdentifier: string;
  requestDate: string; // Formatted
  requestDateObject?: Date;
  // for local state management
  isModified?: boolean;
}

export default function RequestsPage() {
  const [filterUnit, setFilterUnit] = useState<string>("all");
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const { toast } = useToast();
  const { firestore } = useFirebase();
  const [isLoading, setIsLoading] = useState(true);
  const [isGenerating, setIsGenerating] = useState(false);
  const [items, setItems] = useState<EnrichedRequestItem[]>([]);
  const [activeTab, setActiveTab] = useState('pending');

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
      const supplyItems = supplyItemsSnap.docs.map(d => ({ ...d.data(), id: d.id })) as SupplyItem[];
      const users = usersSnap.docs.map(d => ({ ...d.data(), id: d.id })) as UserProfile[];
      const localVehicles = vehiclesSnap.docs.map(d => ({ ...d.data(), id: d.id })) as Vehicle[];
      
      const requestMap = new Map(requests.map(r => [r.id, r]));
      const supplyItemMap = new Map(supplyItems.map(i => [i.id, i.name]));
      const userMap = new Map(users.map(u => [u.id, `${u.firstName} ${u.lastName}`]));
      const vehicleMap = new Map(localVehicles.map(v => [v.id, v.cardIdentifier]));

      const enriched = requestItems.map(item => {
        const parentRequest = requestMap.get(item.supplyRequestId);
        if (!parentRequest) return null;

        const requestDate = parentRequest.requestDate?.toDate();
        return {
          ...item,
          itemName: supplyItemMap.get(item.supplyItemId) || 'Desconocido',
          requesterName: userMap.get(parentRequest.requestedByUserId) || 'Desconocido',
          vehicleIdentifier: vehicleMap.get(parentRequest.vehicleId) || 'N/A',
          requestDate: requestDate ? format(requestDate, 'dd/MM/yyyy HH:mm') : 'N/A',
          requestDateObject: requestDate,
        };
      }).filter(Boolean) as EnrichedRequestItem[];

      setItems(enriched);
    } catch (error) {
      console.error("Error fetching requests:", error);
      toast({
        variant: "destructive",
        title: "Error al cargar",
        description: "No se pudieron cargar las solicitudes.",
      });
    } finally {
      setIsLoading(false);
    }
  }, [firestore, toast]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleUpdateItem = (id: string, field: keyof EnrichedRequestItem, value: any) => {
    setItems(currentItems =>
      currentItems.map(item =>
        item.id === id ? { ...item, [field]: value, isModified: true } : item
      )
    );
  };

  const handleSave = async (itemToSave: EnrichedRequestItem) => {
    if (!firestore) return;
    
    const { id, supplyRequestId, fulfilledQuantity, loteEntregado, itemStatus } = itemToSave;
    const itemRef = doc(firestore, `supply_requests/${supplyRequestId}/items`, id);

    try {
      await updateDoc(itemRef, {
        fulfilledQuantity: Number(fulfilledQuantity) || 0,
        loteEntregado: loteEntregado || '',
        itemStatus: itemStatus,
        updatedAt: serverTimestamp(),
      });
      
      const requestRef = doc(firestore, 'supply_requests', supplyRequestId);
      await updateDoc(requestRef, {
          status: itemStatus === 'Requested' ? 'Pending' : 'Ready',
          updatedAt: serverTimestamp()
      });

      toast({
        title: "Solicitud actualizada",
        description: `El item ${itemToSave.itemName} ha sido guardado.`,
      });
      fetchData();

    } catch (error) {
      console.error("Error updating item:", error);
      let description = "No se pudo guardar el item.";
      if ((error as any)?.code === 'permission-denied') {
        description = "No tiene permiso para actualizar las solicitudes."
      }
      toast({ variant: "destructive", title: "Error", description });
    }
  };
  
  const filteredItems = useMemo(() => {
    if (filterUnit === 'all') return items;
    return items.filter(item => {
      const vehicle = vehicles?.find(v => v.id === filterUnit);
      return vehicle?.cardIdentifier === item.vehicleIdentifier;
    });
  }, [items, filterUnit, vehicles]);

  const pendingItems = useMemo(() => {
    return filteredItems.filter(item => item.itemStatus === 'Requested');
  }, [filteredItems]);

  const completedItems = useMemo(() => {
    return filteredItems.filter(item => item.itemStatus !== 'Requested');
  }, [filteredItems]);

  const handleSelectAll = (checked: boolean, list: 'pending' | 'completed') => {
    const itemsToSelect = list === 'pending' ? pendingItems : completedItems;
    const itemIds = itemsToSelect.map(item => item.id);
    
    const newSet = new Set(selectedIds);
    if (checked) {
      itemIds.forEach(id => newSet.add(id));
    } else {
      itemIds.forEach(id => newSet.delete(id));
    }
    setSelectedIds(newSet);
  };

  const handleExport = async () => {
    if (selectedIds.size === 0) {
      toast({
        variant: "destructive",
        title: "No hay items seleccionados",
        description: "Por favor, seleccione al menos una solicitud para exportar.",
      });
      return;
    }

    setIsGenerating(true);
    const itemsToExport = items.filter(item => selectedIds.has(item.id));

    try {
      const response = await fetch(`/templates/FORMATO.SOLICITUD.DE.INSUMOS.xlsx`);
      if (!response.ok) {
        throw new Error('Plantilla FORMATO.SOLICITUD.DE.INSUMOS.xlsx no encontrada.');
      }
      const arrayBuffer = await response.arrayBuffer();
      const workbook = new ExcelJS.Workbook();
      await workbook.xlsx.load(arrayBuffer);
      const worksheet = workbook.worksheets[0];

      if (!worksheet) {
        throw new Error('La plantilla de Excel parece estar vacía.');
      }

      const startRow = worksheet.lastRow ? worksheet.lastRow.number + 1 : 2;

      itemsToExport.forEach((item, index) => {
        const dueDate = item.requestDateObject ? addHours(item.requestDateObject, 24) : null;
        const row = worksheet.getRow(startRow + index);
        row.values = [
            item.requestDate,
            item.vehicleIdentifier,
            item.itemName,
            item.requesterName,
            item.requestedQuantity,
            item.itemStatus === 'Requested' ? 'Pendiente' : item.itemStatus === 'Fulfilled' ? 'Entregado' : 'Desabastecido',
            item.loteEntregado || '-',
            item.fulfilledQuantity ?? '-',
            dueDate ? format(dueDate, 'dd/MM/yyyy HH:mm') : 'N/A'
        ];
      });

      const buffer = await workbook.xlsx.writeBuffer();
      const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      const formattedDate = format(new Date(), 'yyyy-MM-dd');
      a.href = url;
      a.download = `Reporte_Solicitudes_Almacen_${formattedDate}.xlsx`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      a.remove();

      toast({
        title: "Exportación Exitosa",
        description: "El reporte de solicitudes ha sido generado.",
      });

    } catch (error) {
      console.error("Error exporting requests:", error);
      toast({
        variant: "destructive",
        title: "Error de Exportación",
        description: `No se pudo generar el archivo Excel. ${(error as Error).message}`,
      });
    } finally {
      setIsGenerating(false);
    }
  };

  const renderTable = (listItems: EnrichedRequestItem[], type: 'pending' | 'completed') => (
    <div className="border rounded-lg overflow-x-auto">
      <Table className="min-w-max">
        <TableHeader>
          <TableRow>
            <TableHead className="w-[50px]">
              <Checkbox
                aria-label="Seleccionar todo en esta pestaña"
                checked={listItems.length > 0 && listItems.every(item => selectedIds.has(item.id))}
                onCheckedChange={(checked) => handleSelectAll(Boolean(checked), type)}
              />
            </TableHead>
            <TableHead>Fecha</TableHead>
            <TableHead>Ítem</TableHead>
            <TableHead>Móvil</TableHead>
            <TableHead>Solicitó</TableHead>
            <TableHead>Cant. Solicitada</TableHead>
            <TableHead>Estado</TableHead>
            <TableHead>Lote Entregado</TableHead>
            <TableHead>Cant. Entregada</TableHead>
            <TableHead className="text-right">Acciones</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
            {isLoading ? (
              <TableRow><TableCell colSpan={10} className="h-24 text-center"><Loader2 className="mx-auto h-6 w-6 animate-spin" /></TableCell></TableRow>
            ) : listItems.length > 0 ? (
              listItems.map(item => (
                <TableRow key={item.id}>
                  <TableCell><Checkbox
                      checked={selectedIds.has(item.id)}
                      onCheckedChange={(checked) => {
                          const newSet = new Set(selectedIds);
                          if (checked) newSet.add(item.id);
                          else newSet.delete(item.id);
                          setSelectedIds(newSet);
                      }}
                  /></TableCell>
                  <TableCell>{item.requestDate}</TableCell>
                  <TableCell className="font-medium">{item.itemName}</TableCell>
                  <TableCell>{item.vehicleIdentifier}</TableCell>
                  <TableCell>{item.requesterName}</TableCell>
                  <TableCell>{item.requestedQuantity}</TableCell>
                  <TableCell>
                      <Select value={item.itemStatus} onValueChange={(value: Status) => handleUpdateItem(item.id, 'itemStatus', value)}>
                          <SelectTrigger className="w-36"><SelectValue /></SelectTrigger>
                          <SelectContent>
                              <SelectItem value="Requested">Pendiente</SelectItem>
                              <SelectItem value="Fulfilled">Entregado</SelectItem>
                              <SelectItem value="Unavailable">Desabastecido</SelectItem>
                          </SelectContent>
                      </Select>
                  </TableCell>
                  <TableCell>
                      {type === 'pending' ? (
                        <Input 
                          className="w-32"
                          placeholder="Lote..."
                          value={item.loteEntregado || ''}
                          onChange={(e) => handleUpdateItem(item.id, 'loteEntregado', e.target.value)}
                          disabled={item.itemStatus === 'Unavailable'}
                        />
                      ) : (
                        item.loteEntregado || '-'
                      )}
                  </TableCell>
                  <TableCell>
                      {type === 'pending' ? (
                        <Input
                            type="number"
                            className="w-24"
                            placeholder="Cant..."
                            value={item.fulfilledQuantity ?? ''}
                            onChange={(e) => handleUpdateItem(item.id, 'fulfilledQuantity', e.target.value)}
                            disabled={item.itemStatus === 'Unavailable'}
                        />
                      ) : (
                        item.fulfilledQuantity ?? '-'
                      )}
                  </TableCell>
                  <TableCell className="text-right">
                      {type === 'pending' ? (
                        <Button variant="ghost" size="sm" onClick={() => handleSave(item)} disabled={!item.isModified}>
                          Guardar
                        </Button>
                      ) : '-'}
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow><TableCell colSpan={10} className="h-24 text-center">{type === 'pending' ? 'No hay solicitudes pendientes.' : 'No hay items entregados.'}</TableCell></TableRow>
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
          <p className="text-muted-foreground">
            Gestione las solicitudes automáticas generadas por las unidades tras un reporte de faltante.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="icon" onClick={fetchData} disabled={isLoading}>
            <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
          </Button>
          <Button onClick={handleExport} disabled={selectedIds.size === 0 || isGenerating}>
            {isGenerating ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Download className="mr-2 h-4 w-4" />}
            Exportar
          </Button>
          <Filter className="h-4 w-4 text-muted-foreground" />
          <Select value={filterUnit} onValueChange={setFilterUnit}>
            <SelectTrigger className="w-full sm:w-[200px]">
              <SelectValue placeholder="Filtrar por móvil" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todas las móviles</SelectItem>
              {vehicles?.map((v) => (
                <SelectItem key={v.id} value={v.id}>
                  {v.cardIdentifier} ({v.licensePlate})
                </SelectItem>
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
        <TabsContent value="pending">
          {renderTable(pendingItems, 'pending')}
        </TabsContent>
        <TabsContent value="completed">
          {renderTable(completedItems, 'completed')}
        </TabsContent>
      </Tabs>
    </div>
  );
}
