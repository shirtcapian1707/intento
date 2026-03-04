'use client';
import { useMemo, useState } from "react";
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
import { Filter, Check } from "lucide-react";
import { requests as initialRequests, vehicles } from "@/lib/mock-data";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";

type Status = "Pendiente" | "Listo" | "Entregado" | "Desabastecido";

type Request = (typeof initialRequests)[0] & {
  loteEntregado?: string;
  invimaEntregado?: string;
  vencimientoEntregado?: string;
  cantidadEntregada?: number | string;
  desabastecido?: boolean;
  status: Status;
};


export default function RequestsPage() {
  const [requests, setRequests] = useState<Request[]>(
    initialRequests.map(req => ({
      ...req,
      status: req.status as Status,
      loteEntregado: '',
      invimaEntregado: '',
      vencimientoEntregado: '',
      cantidadEntregada: req.quantity,
      desabastecido: false,
    }))
  );
  const [filterUnit, setFilterUnit] = useState<string>("all");

  const filteredRequests = useMemo(() => {
    if (filterUnit === "all") {
      return requests;
    }
    return requests.filter((req) => req.unit === filterUnit);
  }, [requests, filterUnit]);

  const handleInputChange = (id: string, field: keyof Request, value: any) => {
    setRequests(prev => prev.map(req => {
      if (req.id === id) {
        const updatedReq = { ...req, [field]: value };
        if (field === 'desabastecido' && value === true) {
          updatedReq.status = 'Desabastecido';
        } else if (field === 'desabastecido' && value === false) {
            // Revert status if it was Desabastecido
            updatedReq.status = 'Pendiente';
        }
        return updatedReq;
      }
      return req;
    }));
  };

  const handleUpdateStatus = (id: string) => {
    setRequests(prev => prev.map(req => {
      if (req.id === id) {
        if (req.desabastecido) {
          return { ...req, status: "Desabastecido" as Status };
        }
        return { ...req, status: "Entregado" as Status };
      }
      return req;
    }));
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
                    {req.status === 'Pendiente' || req.status === 'Listo' || req.status === 'Desabastecido' ? (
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
                <TableCell colSpan={11} className="h-24 text-center">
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
