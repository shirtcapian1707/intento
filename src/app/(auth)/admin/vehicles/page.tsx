'use client';

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { PlusCircle, Search, FileDown } from "lucide-react";
import { useState } from "react";
import { VehicleDialog } from "@/components/admin/VehicleDialog";
import { ReportDialog } from "@/components/admin/ReportDialog";

const vehicles = [
  { id: "TAB-1", type: "TAB", plate: "SGH-456", personnel: "J. PEREZ, L. GOMEZ", status: "Operativo" },
  { id: "TAM-2", type: "TAM", plate: "DFF-123", personnel: "M. ROJAS, C. DIAZ", status: "Operativo" },
  { id: "TAB-3", type: "TAB", plate: "AAS-789", personnel: "R. QUINTERO, F. SOLANO", status: "En Mantenimiento" },
  { id: "TAB-4", type: "TAB", plate: "JKL-101", personnel: "P. RAMIREZ, A. CASTRO", status: "Operativo" },
  { id: "TAM-5", type: "TAM", plate: "QWE-202", personnel: "S. VEGA, V. LUNA", status: "Fuera de Servicio" },
  { id: "TAB-6", type: "TAB", plate: "ZXC-303", personnel: "N. MORALES, I. PEÑA", status: "Operativo" },
];

export default function VehiclesPage() {
  const [isVehicleDialogOpen, setIsVehicleDialogOpen] = useState(false);
  const [isReportDialogOpen, setIsReportDialogOpen] = useState(false);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold font-headline">Gestión de Vehículos</h1>
          <p className="text-muted-foreground">Crea y administra la flota de vehículos.</p>
        </div>
        <div className="flex gap-2">
           <Button variant="outline" onClick={() => setIsReportDialogOpen(true)}>
            <FileDown className="mr-2 h-4 w-4" />
            Generar Reporte
          </Button>
          <Button onClick={() => setIsVehicleDialogOpen(true)}>
            <PlusCircle className="mr-2 h-4 w-4" />
            Añadir Vehículo
          </Button>
        </div>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input placeholder="Buscar por ID, placa o personal..." className="pl-10" />
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {vehicles.map((vehicle) => (
          <Card key={vehicle.id} className="flex flex-col">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>{vehicle.id}</CardTitle>
                <Badge variant={
                  vehicle.status === "Operativo" ? "secondary" : 
                  vehicle.status === "En Mantenimiento" ? "outline" : "destructive"
                }>{vehicle.status}</Badge>
              </div>
              <CardDescription>{vehicle.type} - {vehicle.plate}</CardDescription>
            </CardHeader>
            <CardContent className="flex-grow">
              <p className="text-sm font-medium">Personal Asignado:</p>
              <p className="text-sm text-muted-foreground">{vehicle.personnel}</p>
            </CardContent>
            <CardFooter>
              <Button variant="secondary" className="w-full" onClick={() => setIsVehicleDialogOpen(true)}>
                Editar
              </Button>
            </CardFooter>
          </Card>
        ))}
      </div>
      <VehicleDialog isOpen={isVehicleDialogOpen} onOpenChange={setIsVehicleDialogOpen} />
      <ReportDialog isOpen={isReportDialogOpen} onOpenChange={setIsReportDialogOpen} />
    </div>
  );
}
