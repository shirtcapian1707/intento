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
import { inventoryData, InventoryItem } from '@/lib/mock-data';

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

  const handleEditClick = (item: InventoryItem, category: Category) => {
    setCurrentCategory(category);
    // Aplanamos el item para que el dialogo de edición (que espera una estructura simple) funcione
    const flatItem = {
      ...item,
      ...(item.lotes[0] || {}), // Pasamos las propiedades del primer lote
    };
    setEditingItem(flatItem);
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
                    <TableHead>Lotes</TableHead>
                    <TableHead>Vencimientos</TableHead>
                    <TableHead>Cantidad Total</TableHead>
                    <TableHead>Estado</TableHead>
                    <TableHead className="text-right">Acciones</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {inventoryData[tab.value as keyof typeof inventoryData].map((supply) => (
                    <TableRow key={supply.id}>
                      <TableCell className="font-medium">{supply.item}</TableCell>
                      <TableCell>{supply.lotes.map(l => l.lote).join(', ')}</TableCell>
                      <TableCell>{supply.lotes.map(l => l.vencimiento).join(', ')}</TableCell>
                      <TableCell>{supply.lotes.reduce((sum, l) => sum + l.cantidad, 0)}</TableCell>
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
