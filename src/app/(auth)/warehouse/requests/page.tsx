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
import { Filter, Download, Loader2, RefreshCw } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useFirebase, useCollection, useMemoFirebase } from "@/firebase";
import { collection, collectionGroup, getDocs, query, doc, updateDoc, serverTimestamp, orderBy } from "firebase/firestore";
import type { Vehicle, UserProfile, SupplyItem, SupplyRequest, SupplyRequestItem as SupplyRequestItemType } from "@/lib/types";

type Status = "Requested" | "Fulfilled" | "Unavailable";

interface EnrichedRequestItem extends SupplyRequestItemType {
  // Enriched fields
  itemName: string;
  requesterName: string;
  vehicleIdentifier: string;
  requestDate: string; // Formatted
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

        return {
          ...item,
          itemName: supplyItemMap.get(item.supplyItemId) || 'Desconocido',
          requesterName: userMap.get(parentRequest.requestedByUserId) || 'Desconocido',
          vehicleIdentifier: vehicleMap.get(parentRequest.vehicleId) || 'N/A',
          requestDate: parentRequest.requestDate ? format(parentRequest.requestDate.toDate(), 'dd/MM/yyyy HH:mm') : 'N/A',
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
          status: 'Ready',
          updatedAt: serverTimestamp()
      });

      toast({
        title: "Solicitud actualizada",
        description: `El item ${itemToSave.itemName} ha sido guardado.`,
      });
      handleUpdateItem(id, 'isModified', false);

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

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedIds(new Set(filteredItems.map(item => item.id)));
    } else {
      setSelectedIds(new Set());
    }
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
      const workbook = new ExcelJS.Workbook();
      const worksheet = workbook.addWorksheet('Solicitudes');

      worksheet.columns = [
        { header: 'Fecha de Solicitud', key: 'requestDate', width: 20 },
        { header: 'Móvil', key: 'vehicleIdentifier', width: 15 },
        { header: 'Ítem Solicitado', key: 'itemName', width: 40 },
        { header: 'Solicitado por', key: 'requesterName', width: 25 },
        { header: 'Cant. Solicitada', key: 'requestedQuantity', width: 20 },
        { header: 'Estado', key: 'itemStatus', width: 15 },
        { header: 'Lote Entregado', key: 'loteEntregado', width: 20 },
        { header: 'Cant. Entregada', key: 'fulfilledQuantity', width: 20 },
      ];
      
      worksheet.getRow(1).font = { bold: true };

      itemsToExport.forEach(item => {
        worksheet.addRow({
          ...item,
          itemStatus: item.itemStatus === 'Requested' ? 'Pendiente' : item.itemStatus === 'Fulfilled' ? 'Entregado' : 'Desabastecido',
          loteEntregado: item.loteEntregado || '-',
          fulfilledQuantity: item.fulfilledQuantity ?? '-'
        });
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
        description: "No se pudo generar el archivo Excel.",
      });
    } finally {
      setIsGenerating(false);
    }
  };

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

      <div className="border rounded-lg overflow-x-auto">
        <Table className="min-w-max">
          <TableHeader>
            <TableRow>
              <TableHead className="w-[50px]">
                <Checkbox
                  aria-label="Seleccionar todo"
                  checked={filteredItems.length > 0 && selectedIds.size === filteredItems.length}
                  onCheckedChange={(checked) => handleSelectAll(Boolean(checked))}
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
              ) : filteredItems.length > 0 ? (
                filteredItems.map(item => (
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
                        <Input 
                          className="w-32"
                          placeholder="Lote..."
                          value={item.loteEntregado || ''}
                          onChange={(e) => handleUpdateItem(item.id, 'loteEntregado', e.target.value)}
                          disabled={item.itemStatus === 'Unavailable'}
                        />
                    </TableCell>
                    <TableCell>
                        <Input
                            type="number"
                            className="w-24"
                            placeholder="Cant..."
                            value={item.fulfilledQuantity ?? ''}
                            onChange={(e) => handleUpdateItem(item.id, 'fulfilledQuantity', e.target.value)}
                            disabled={item.itemStatus === 'Unavailable'}
                        />
                    </TableCell>
                    <TableCell className="text-right">
                        <Button variant="ghost" size="sm" onClick={() => handleSave(item)} disabled={!item.isModified}>
                          Guardar
                        </Button>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow><TableCell colSpan={10} className="h-24 text-center">No hay solicitudes pendientes.</TableCell></TableRow>
              )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
