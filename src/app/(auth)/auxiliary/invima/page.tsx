'use client';

import { useState } from 'react';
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PlusCircle } from "lucide-react";
import { InvimaItemDialog, Category } from '@/components/auxiliary/InvimaItemDialog';

const inventoryData = {
  dispositivos: [
    { item: "GUANTES DE MANEJO", lote: "L-123", vencimiento: "2025-12-31", cantidad: 50, status: "OK" },
    { item: "JERINGAS 5CC", lote: "L-456", vencimiento: "2026-05-31", cantidad: 100, status: "OK" },
    { item: "MASCARILLA N95", lote: "L-789", vencimiento: "2024-10-31", cantidad: 5, status: "FALTANTE" },
  ],
  medicamentos: [
    { item: "ADRENALINA", lote: "M-AD-01", vencimiento: "2025-08-01", cantidad: 10, status: "OK" },
    { item: "AGUA DESTILADA", lote: "M-AD-02", vencimiento: "2024-09-15", cantidad: 2, status: "FALTANTE" },
    { item: "DIPIRONA", lote: "M-DP-03", vencimiento: "2026-01-01", cantidad: 20, status: "OK" },
  ],
  varios: [
    { item: "BOLSA ROJA", lote: "V-BR-01", vencimiento: "N/A", cantidad: 30, status: "OK" },
    { item: "GUARDIAN", lote: "V-G-02", vencimiento: "N/A", cantidad: 4, status: "OK" },
  ],
  reactivos: [
    { item: "PRUEBA COVID-19", lote: "R-CV-01", vencimiento: "2025-02-28", cantidad: 15, status: "OK" },
  ],
};

const tabsConfig = [
  { value: "dispositivos", label: "Dispositivos Médicos" },
  { value: "medicamentos", label: "Medicamentos" },
  { value: "varios", label: "Varios" },
  { value: "reactivos", label: "Reactivos" },
];

export default function InvimaPage() {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [currentCategory, setCurrentCategory] = useState<Category | null>(null);
  const [editingItem, setEditingItem] = useState<any | null>(null);

  const handleAddClick = (category: Category) => {
    setCurrentCategory(category);
    setEditingItem(null);
    setIsDialogOpen(true);
  };

  const handleEditClick = (item: any, category: Category) => {
    setCurrentCategory(category);
    setEditingItem(item);
    setIsDialogOpen(true);
  };

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold font-headline">Gestión de Insumos (INVIMA)</h1>
        <p className="text-muted-foreground">Administre el inventario de dispositivos, medicamentos y otros insumos.</p>
      </div>

      <Tabs defaultValue="dispositivos">
        <TabsList className="grid w-full grid-cols-2 md:grid-cols-4">
          {tabsConfig.map(tab => (
            <TabsTrigger key={tab.value} value={tab.value}>{tab.label}</TabsTrigger>
          ))}
        </TabsList>
        {tabsConfig.map(tab => (
          <TabsContent key={tab.value} value={tab.value}>
            <div className="flex justify-end mb-4">
              <Button onClick={() => handleAddClick(tab.value as Category)}>
                <PlusCircle className="mr-2 h-4 w-4" />
                Agregar Insumo
              </Button>
            </div>
            <div className="border rounded-lg overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Ítem</TableHead>
                    <TableHead>Lote</TableHead>
                    <TableHead>Vencimiento</TableHead>
                    <TableHead>Cantidad</TableHead>
                    <TableHead>Estado</TableHead>
                    <TableHead className="text-right">Acciones</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {inventoryData[tab.value as keyof typeof inventoryData].map((supply) => (
                    <TableRow key={supply.item}>
                      <TableCell className="font-medium">{supply.item}</TableCell>
                      <TableCell>{supply.lote}</TableCell>
                      <TableCell>{supply.vencimiento}</TableCell>
                      <TableCell>{supply.cantidad}</TableCell>
                      <TableCell>
                        <Badge variant={supply.status === "OK" ? "secondary" : "destructive"}>
                          {supply.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <Button variant="ghost" size="sm" onClick={() => handleEditClick(supply, tab.value as Category)}>Editar</Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </TabsContent>
        ))}
      </Tabs>
      <InvimaItemDialog 
        isOpen={isDialogOpen} 
        onOpenChange={(isOpen) => {
          setIsDialogOpen(isOpen);
          if (!isOpen) {
            setEditingItem(null);
          }
        }} 
        category={currentCategory} 
        itemToEdit={editingItem}
      />
    </div>
  );
}
