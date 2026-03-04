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
import { InventoryItem } from '@/lib/mock-data';
import { useInventory } from '@/contexts/InventoryContext';
import { useToast } from '@/hooks/use-toast';
import { getVencimientoInfo } from '@/lib/status-helper';

const tabsConfig = [
  { value: "dispositivos", label: "Dispositivos Médicos" },
  { value: "medicamentos", label: "Medicamentos" },
  { value: "varios", label: "Varios" },
  { value: "reactivos", label: "Reactivos" },
];

export default function InvimaPage() {
  const { inventory, addOrUpdateItem } = useInventory();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [currentCategory, setCurrentCategory] = useState<Category | null>(null);
  const [editingItem, setEditingItem] = useState<any | null>(null);
  const { toast } = useToast();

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
      // Pasamos las propiedades del primer lote para edición simple
      ...(item.lotes[0] || { lote: '', cantidad: 0, vencimiento: '' }),
    };
    setEditingItem(flatItem);
    setIsDialogOpen(true);
  };

  const handleSaveItem = (itemData: any, category: Category, isEditing: boolean) => {
    addOrUpdateItem(category, itemData, isEditing);
    toast({
      title: `Insumo ${isEditing ? 'actualizado' : 'agregado'}`,
      description: `El stock de "${itemData.item || itemData.descripcionDispositivo}" ha sido guardado exitosamente.`,
    });
  };

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold font-headline">Gestión de Insumos (INVIMA)</h1>
        <p className="text-muted-foreground">Administre el inventario y controle las fechas de vencimiento.</p>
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
                    <TableHead>Vencimiento Próximo</TableHead>
                    <TableHead>Cantidad Total</TableHead>
                    <TableHead>Estado</TableHead>
                    <TableHead className="text-right">Acciones</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {inventory[tab.value as keyof typeof inventory].map((supply) => {
                    const totalStock = supply.lotes.reduce((sum, l) => sum + l.cantidad, 0);
                    const { variant, label, date } = getVencimientoInfo(supply.lotes);
                    
                    return (
                      <TableRow key={supply.id}>
                        <TableCell className="font-medium">{supply.item}</TableCell>
                        <TableCell>{supply.lotes.map(l => l.lote).join(', ')}</TableCell>
                        <TableCell>{date}</TableCell>
                        <TableCell>{totalStock}</TableCell>
                        <TableCell>
                          <Badge variant={totalStock <= 0 ? 'outline' : variant}>
                            {totalStock <= 0 ? 'FALTANTE' : label}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <Button variant="ghost" size="sm" onClick={() => handleEditClick(supply, tab.value as Category)}>Editar</Button>
                        </TableCell>
                      </TableRow>
                    );
                  })}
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
        onSave={handleSaveItem}
      />
    </div>
  );
}
