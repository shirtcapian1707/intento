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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import { useCollection, useFirebase, useMemoFirebase } from "@/firebase";
import { collection } from "firebase/firestore";
import type { Vehicle } from "@/lib/types";


type Status = "Pendiente" | "Listo" | "Entregado" | "Desabastecido";


export default function RequestsPage() {
  const [filterUnit, setFilterUnit] = useState<string>("all");
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const { toast } = useToast();
  const { userProfile } = useAuth(); // Auth context for user info
  const { firestore } = useFirebase();

  const { data: vehicles } = useCollection<Vehicle>(
    useMemoFirebase(() => firestore ? collection(firestore, 'vehicles') : null, [firestore])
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
          <Button onClick={() => {}} disabled={selectedIds.size === 0}>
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
                />
              </TableHead>
              <TableHead>Ítem</TableHead>
              <TableHead>Unidad</TableHead>
              <TableHead>Cant. Solicitada</TableHead>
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
              <TableRow>
                <TableCell colSpan={12} className="h-24 text-center">
                  No hay solicitudes para la móvil seleccionada.
                </TableCell>
              </TableRow>
          </TableBody>
        </Table>
      </div>
    </div>
  );
}

    