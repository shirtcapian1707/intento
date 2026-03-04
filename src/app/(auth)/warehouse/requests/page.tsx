'use client';
import { useMemo, useState } from "react";
import * as ExcelJS from 'exceljs';
import { format } from 'date-fns';
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Filter, Check, Download } from "lucide-react";
import { vehicles } from "@/lib/mock-data";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/hooks/use-toast";
import { useInventory } from "@/contexts/InventoryContext";
import { useAuth } from "@/contexts/AuthContext";


type Status = "Pendiente" | "Listo" | "Entregado" | "Desabastecido";

// Base request type from context
type BaseRequest = ReturnType<typeof useInventory>['requests'][0];

// Extended request type for UI state
type Request = BaseRequest & {
  status: Status;
  loteEntregado?: string;
  invimaEntregado?: string;
  vencimientoEntregado?: string;
  cantidadEntregada?: number | string;
  desabastecido?: boolean;
};

export default function RequestsPage() {
  const { requests: contextRequests } = useInventory();
  const [filterUnit, setFilterUnit] = useState<string>("all");
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const { toast } = useToast();
  const { userProfile } = useAuth(); // Auth context for user info

  // This state will only hold the fields that the user can edit on this page.
  const [editableState, setEditableState] = useState<Record<string, Partial<Request>>>({});

  const handleInputChange = (id: string, field: keyof Omit<Request, 'id' | 'item' | 'category' | 'quantity' | 'date' | 'reason' | 'lote' | 'invima' | 'history'>, value: any) => {
    setEditableState(prev => {
      const currentEdits = prev[id] || {};
      const newEdits = { ...currentEdits, [field]: value };
      
      if (field === 'desabastecido') {
        const originalRequest = contextRequests.find(r => r.id === id);
        if (value === true) {
          newEdits.status = 'Desabastecido';
        } else {
          // Revert to original status if it was Desabastecido
          newEdits.status = originalRequest?.status as Status || 'Pendiente';
        }
      }
      return { ...prev, [id]: newEdits };
    });
  };

  const handleUpdateStatus = (id: string) => {
    setEditableState(prev => {
      const currentEdits = prev[id] || {};
      const newStatus = currentEdits.desabastecido ? 'Desabastecido' : 'Entregado';
      return {
          ...prev,
          [id]: {
              ...currentEdits,
              status: newStatus
          }
      };
    });
  };

  // Combine the source of truth from context with the local edits
  const requests: Request[] = useMemo(() => {
    return contextRequests.map(req => {
      const edits = editableState[req.id] || {};
      return {
        ...req,
        status: edits.status || req.status as Status,
        loteEntregado: edits.loteEntregado ?? '',
        invimaEntregado: edits.invimaEntregado ?? '',
        vencimientoEntregado: edits.vencimientoEntregado ?? '',
        cantidadEntregada: edits.cantidadEntregada ?? req.quantity,
        desabastecido: edits.desabastecido ?? false,
      };
    });
  }, [contextRequests, editableState]);
  
  const filteredRequests = useMemo(() => {
    if (filterUnit === "all") {
      return requests;
    }
    return requests.filter((req) => req.unit === filterUnit);
  }, [requests, filterUnit]);
  
  const handleSelectRow = (id: string) => {
    setSelectedIds(prev => {
        const newSet = new Set(prev);
        if (newSet.has(id)) {
            newSet.delete(id);
        } else {
            newSet.add(id);
        }
        return newSet;
    });
  };

  const handleSelectAll = (checked: boolean | 'indeterminate') => {
      if (checked === true) {
          setSelectedIds(new Set(filteredRequests.map(req => req.id)));
      } else {
          setSelectedIds(new Set());
      }
  };
  
  const isAllSelected = filteredRequests.length > 0 && selectedIds.size === filteredRequests.length;


  const handleExport = async () => {
    if (selectedIds.size === 0) {
        toast({ variant: "destructive", title: "No hay solicitudes seleccionadas." });
        return;
    }

    const warehouseUser = userProfile;
    if (!warehouseUser || warehouseUser.role !== 'warehouse') {
        toast({ variant: "destructive", title: "Error", description: "No se encontró el usuario de almacén." });
        return;
    }
    
    // TODO: This part needs a robust way to find the auxiliary user for a vehicle.
    // For now, it's a placeholder. A query to the 'users' collection would be needed.
    const auxiliaryUser = { name: 'Auxiliar de Prueba', role: 'Auxiliar', codSds: 'SDS-AUX-001' };


    const selectedRequests = requests.filter(req => selectedIds.has(req.id));
    const firstUnit = selectedRequests[0].unit;

    if (selectedRequests.some(req => req.unit !== firstUnit)) {
        toast({ variant: "destructive", title: "Error de Exportación", description: "Por favor, seleccione solicitudes de una sola móvil para exportar." });
        return;
    }
    
    const vehicle = vehicles.find(v => v.id === firstUnit);
    if (!vehicle) {
        toast({ variant: "destructive", title: "Error", description: `No se encontró el vehículo ${firstUnit}.` });
        return;
    }
    
    try {
        const response = await fetch(`/templates/FORMATO.SOLICITUD.DE.INSUMOS.xlsx`);
        if (!response.ok) throw new Error('Plantilla no encontrada: FORMATO.SOLICITUD.DE.INSUMOS.xlsx');
        
        const arrayBuffer = await response.arrayBuffer();
        const workbook = new ExcelJS.Workbook();
        await workbook.xlsx.load(arrayBuffer);
        const worksheet = workbook.worksheets[0];

        const now = new Date();

        // HEADER
        worksheet.getCell('B4').value = now;
        worksheet.getCell('E4').value = vehicle.plate;
        worksheet.getCell('I4').value = auxiliaryUser.codSds;

        // DYNAMIC ROWS LOGIC
        const requestedItemsOffset = selectedRequests.length > 10 ? selectedRequests.length - 10 : 0;
        if (requestedItemsOffset > 0) {
            worksheet.spliceRows(17, 0, ...Array(requestedItemsOffset).fill(undefined).map(() => ([])));
        }

        // SOLICITADOS
        selectedRequests.forEach((req, index) => {
            const row = 7 + index;
            worksheet.getCell(`A${row}`).value = req.item;
            worksheet.getCell(`C${row}`).value = req.history || '';
            if(req.reason.toUpperCase() === 'CONSUMO') worksheet.getCell(`D${row}`).value = 'X';
            if(req.reason.toUpperCase() === 'VENCIMIENTO') worksheet.getCell(`E${row}`).value = 'X';
            worksheet.getCell(`G${row}`).value = req.lote;
            worksheet.getCell(`H${row}`).value = req.invima;
            worksheet.getCell(`J${row}`).value = req.quantity;
        });
        
        // SIGNATURES 1
        const sig1BaseRow = 19;
        const sig1Row = sig1BaseRow + requestedItemsOffset;
        worksheet.getCell(`A${sig1Row}`).value = auxiliaryUser.name;
        worksheet.getCell(`B${sig1Row + 1}`).value = auxiliaryUser.role;
        worksheet.getCell(`H${sig1Row}`).value = `${warehouseUser.firstName} ${warehouseUser.lastName}`;
        worksheet.getCell(`I${sig1Row + 1}`).value = warehouseUser.role;

        // DELIVERY INFO
        const deliveryInfoBaseRow = 26;
        const deliveryInfoRow = deliveryInfoBaseRow + requestedItemsOffset;
        worksheet.getCell(`A${deliveryInfoRow}`).value = now; // Fecha de entrega
        worksheet.getCell(`E${deliveryInfoRow - 1}`).value = format(now, 'HH:mm'); // Hora
        
        // ENTREGADOS
        const deliveredItemsBaseRow = 28;
        const deliveredItemsRow = deliveredItemsBaseRow + requestedItemsOffset;
        if (requestedItemsOffset > 0) { // Using same offset
            worksheet.spliceRows(deliveredItemsRow + 10, 0, ...Array(requestedItemsOffset).fill(undefined).map(() => ([])));
        }

        selectedRequests.forEach((req, index) => {
            const row = deliveredItemsRow + index;
            worksheet.getCell(`A${row}`).value = req.item;
            if (req.vencimientoEntregado) {
                worksheet.getCell(`F${row}`).value = new Date(req.vencimientoEntregado + 'T00:00:00');
            }
            worksheet.getCell(`G${row}`).value = req.loteEntregado || '';
            worksheet.getCell(`H${row}`).value = req.invimaEntregado || '';
            worksheet.getCell(`J${row}`).value = req.desabastecido ? 'DESABASTECIDO' : (Number(req.cantidadEntregada) || '');
        });

        // SIGNATURES 2
        const sig2BaseRow = 40;
        const sig2Row = sig2BaseRow + requestedItemsOffset * 2;
        worksheet.getCell(`A${sig2Row}`).value = `${warehouseUser.firstName} ${warehouseUser.lastName}`;
        worksheet.getCell(`B${sig2Row + 2}`).value = warehouseUser.role;
        worksheet.getCell(`H${sig2Row}`).value = auxiliaryUser.name;
        worksheet.getCell(`I${sig2Row + 2}`).value = auxiliaryUser.role;

        // DOWNLOAD
        const buffer = await workbook.xlsx.writeBuffer();
        const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `SOLICITUD_INSUMOS_${firstUnit}_${now.toISOString().split('T')[0]}.xlsx`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        a.remove();

        toast({ title: "Exportación Exitosa", description: `Se ha generado la solicitud para la móvil ${firstUnit}.` });

    } catch (error) {
        console.error("Error exporting request:", error);
        toast({ variant: "destructive", title: "Error de Exportación", description: (error as Error).message });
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
          <Button onClick={handleExport} disabled={selectedIds.size === 0}>
            <Download className="mr-2 h-4 w-4" />
            Exportar Solicitud
          </Button>
          <Filter className="h-4 w-4 text-muted-foreground" />
          <Select value={filterUnit} onValueChange={setFilterUnit}>
            <SelectTrigger className="w-full sm:w-[200px]">
              <SelectValue placeholder="Filtrar por móvil" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todas las móviles</SelectItem>
              {vehicles.map((v) => (
                <SelectItem key={v.id} value={v.id}>
                  {v.id}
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
                    onCheckedChange={handleSelectAll}
                    checked={isAllSelected}
                    aria-label="Seleccionar todo"
                />
              </TableHead>
              <TableHead>Ítem</TableHead>
              <TableHead>Unidad</TableHead>
              <TableHead>Cant. Gastada</TableHead>
              <TableHead>Info. del Gasto</TableHead>
              <TableHead>Estado</TableHead>
              <TableHead>Lote Entregado</TableHead>
              <TableHead>Invima Entregado</TableHead>
              <TableHead>Venc. Entregado</TableHead>
              <TableHead>Cant. Entregada</TableHead>
              <TableHead className="text-center">Desabastecido</TableHead>
              <TableHead className="text-right">Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredRequests.length > 0 ? (
              filteredRequests.map((req) => (
                <TableRow key={req.id}>
                  <TableCell>
                      <Checkbox
                          onCheckedChange={() => handleSelectRow(req.id)}
                          checked={selectedIds.has(req.id)}
                          aria-label={`Seleccionar solicitud ${req.id}`}
                      />
                  </TableCell>
                  <TableCell className="font-medium">
                    <div>{req.item}</div>
                    <div className="text-xs text-muted-foreground normal-case">{req.category}</div>
                  </TableCell>
                  <TableCell>{req.unit}</TableCell>
                  <TableCell>{req.quantity}</TableCell>
                  <TableCell className="text-xs">
                    <div><span className="font-medium">HC:</span> {req.history || 'N/A'}</div>
                    <div><span className="font-medium">Motivo:</span> {req.reason}</div>
                    <div><span className="font-medium">Lote:</span> {req.lote}</div>
                    <div><span className="font-medium">Invima:</span> {req.invima}</div>
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={
                        req.status === "Pendiente" ? "destructive" :
                        req.status === "Listo" ? "warning" :
                        req.status === "Desabastecido" ? "orange" :
                        "secondary"
                      }
                    >
                      {req.status}
                    </Badge>
                  </TableCell>
                  <TableCell>
                     <Input
                        className="w-28"
                        value={req.loteEntregado}
                        onChange={(e) => handleInputChange(req.id, 'loteEntregado', e.target.value)}
                        disabled={req.status === 'Entregado' || req.desabastecido}
                    />
                  </TableCell>
                  <TableCell>
                     <Input
                        className="w-28"
                        value={req.invimaEntregado}
                        onChange={(e) => handleInputChange(req.id, 'invimaEntregado', e.target.value)}
                        disabled={req.status === 'Entregado' || req.desabastecido}
                    />
                  </TableCell>
                  <TableCell>
                    <Input
                        className="w-36"
                        type="date"
                        value={req.vencimientoEntregado}
                        onChange={(e) => handleInputChange(req.id, 'vencimientoEntregado', e.target.value)}
                        disabled={req.status === 'Entregado' || req.desabastecido}
                    />
                  </TableCell>
                   <TableCell>
                    <Input
                        className="w-24"
                        type="number"
                        value={req.cantidadEntregada}
                        onChange={(e) => handleInputChange(req.id, 'cantidadEntregada', e.target.value)}
                        disabled={req.status === 'Entregado' || req.desabastecido}
                    />
                  </TableCell>
                  <TableCell className="text-center">
                    <Checkbox
                        checked={req.desabastecido}
                        onCheckedChange={(checked) => handleInputChange(req.id, 'desabastecido', !!checked)}
                        disabled={req.status === 'Entregado'}
                    />
                  </TableCell>
                  <TableCell className="text-right">
                    {req.status !== 'Entregado' ? (
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => handleUpdateStatus(req.id)}
                      >
                        Actualizar
                      </Button>
                    ) : (
                      <div className="flex items-center justify-end gap-2 text-green-600">
                        <Check className="h-4 w-4" />
                        <span>Completado</span>
                      </div>
                    )}
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={12} className="h-24 text-center">
                  No hay solicitudes para la móvil seleccionada.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
