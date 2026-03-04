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
import { Filter } from "lucide-react";
import { requests as initialRequests, vehicles } from "@/lib/mock-data";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

type Request = (typeof initialRequests)[0];
type Status = "Pendiente" | "Listo" | "Entregado";

export default function RequestsPage() {
  const [requests, setRequests] = useState<Request[]>(initialRequests);
  const [filterUnit, setFilterUnit] = useState<string>("all");

  const filteredRequests = useMemo(() => {
    if (filterUnit === "all") {
      return requests;
    }
    return requests.filter((req) => req.unit === filterUnit);
  }, [requests, filterUnit]);

  const handleStatusChange = (requestId: string) => {
    setRequests((prevRequests) =>
      prevRequests.map((req) => {
        if (req.id === requestId && req.status === "Pendiente") {
          return { ...req, status: "Listo" as Status };
        }
        return req;
      })
    );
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

      <div className="border rounded-lg overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Ítem</TableHead>
              <TableHead>Unidad</TableHead>
              <TableHead>Cant. Gastada</TableHead>
              <TableHead>Historia Clínica</TableHead>
              <TableHead>Motivo</TableHead>
              <TableHead>Info. del Gasto</TableHead>
              <TableHead>Estado</TableHead>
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
                  <TableCell>{req.history || "N/A"}</TableCell>
                  <TableCell>{req.reason}</TableCell>
                  <TableCell className="text-xs">
                    <div><span className="font-medium">Lote:</span> {req.lote}</div>
                    <div><span className="font-medium">Invima:</span> {req.invima}</div>
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={
                        req.status === "Pendiente"
                          ? "destructive"
                          : req.status === "Listo"
                          ? "warning"
                          : "secondary"
                      }
                    >
                      {req.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    {req.status === "Pendiente" && (
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => handleStatusChange(req.id)}
                      >
                        Marcar como Listo
                      </Button>
                    )}
                    {req.status === "Listo" && (
                      <p className="text-sm text-muted-foreground text-right">Pedido en espera</p>
                    )}
                     {req.status === "Entregado" && (
                      <p className="text-sm text-muted-foreground text-right">Completado</p>
                    )}
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={8} className="h-24 text-center">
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
