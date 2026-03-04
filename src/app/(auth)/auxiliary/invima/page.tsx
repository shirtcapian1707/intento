'use client';

import { useState, useMemo } from 'react';
import * as XLSX from 'xlsx';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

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
import { PlusCircle, Download } from "lucide-react";
import { InvimaItemDialog, Category } from '@/components/auxiliary/InvimaItemDialog';
import { InventoryItem, users, vehicles } from '@/lib/mock-data';
import { useInventory } from '@/contexts/InventoryContext';
import { useToast } from '@/hooks/use-toast';
import { getVencimientoInfo } from '@/lib/status-helper';
import { useMockAuth } from '@/contexts/MockAuthContext';

const tabsConfig = [
  { value: "dispositivos", label: "Dispositivos Médicos" },
  { value: "medicamentos", label: "Medicamentos" },
  { value: "varios", label: "Varios" },
  { value: "reactivos", label: "Reactivos" },
];

// Helper to convert 'yyyy-MM-dd' to a Date object that Excel can use.
// Excel stores dates as numbers. The library handles the conversion if we pass a JS Date object.
function dateToExcel(dateString: string) {
    if (!dateString || dateString === 'N/A') return null;
    // Dates in mock data are 'yyyy-MM-dd'. JS Date constructor handles this,
    // but it's UTC. Adding T00:00:00 makes it local time zone.
    return new Date(dateString + 'T00:00:00');
}


export default function InvimaPage() {
  const { inventory, addOrUpdateItem } = useInventory();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [currentCategory, setCurrentCategory] = useState<Category | null>(null);
  const [editingItem, setEditingItem] = useState<any | null>(null);
  const { toast } = useToast();
  const { role } = useMockAuth();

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
  
  const { currentUser, assignedVehicle } = useMemo(() => {
    if (role !== 'auxiliary') return { currentUser: null, assignedVehicle: null };
    
    // As in Header.tsx, we'll get the user by hardcoded name for the role
    const currentUserName = 'Maria Rojas'; 
    const user = users.find(u => u.name === currentUserName);
    
    if (!user) return { currentUser: null, assignedVehicle: null };

    const userLastName = user.name.split(' ')[1]?.toUpperCase();
    const vehicle = vehicles.find(v => v.personnel.includes(userLastName));
    
    return { currentUser: user, assignedVehicle: vehicle || null };
  }, [role]);


  const handleExportToExcel = () => {
    if (!currentUser || !assignedVehicle) {
      toast({
        variant: "destructive",
        title: "Error de Exportación",
        description: "No se pudieron cargar los datos del usuario o del vehículo.",
      });
      return;
    }

    // 1. Create a new workbook
    const wb = XLSX.utils.book_new();

    // 2. Create an empty worksheet
    const ws = XLSX.utils.aoa_to_sheet([[]]);
    
    // 3. Populate header data in specific cells
    XLSX.utils.sheet_add_aoa(ws, [[format(new Date(), 'MMMM', { locale: es }).toUpperCase()]], { origin: "B7" });
    XLSX.utils.sheet_add_aoa(ws, [[new Date().getFullYear()]], { origin: "E7" });
    XLSX.utils.sheet_add_aoa(ws, [[assignedVehicle.id]], { origin: "H7" });
    XLSX.utils.sheet_add_aoa(ws, [[currentUser.codSds]], { origin: "K7" });
    XLSX.utils.sheet_add_aoa(ws, [[assignedVehicle.plate]], { origin: "N7" });
    XLSX.utils.sheet_add_aoa(ws, [[currentUser.name]], { origin: "Q7" });
    XLSX.utils.sheet_add_aoa(ws, [[currentUser.docNumber]], { origin: "U7" });

    // 4. Populate item data
    let rowIndex = 13;
    const dispositivos = inventory.dispositivos as (InventoryItem & {
        fechaRegistro: string;
        marcaDispositivo: string;
        serie: string;
        presentacionComercial: string;
        registroInvima: string;
        claseRiesgo: string;
        vidaUtil: string;
    })[];
    
    dispositivos.forEach(item => {
        const lote = item.lotes[0] || {}; // Use first lot for simplicity
        
        XLSX.utils.sheet_add_aoa(ws, [[dateToExcel(item.fechaRegistro)]], { origin: `A${rowIndex}`, cellDates: true });
        XLSX.utils.sheet_add_aoa(ws, [[item.item]], { origin: `C${rowIndex}` });
        XLSX.utils.sheet_add_aoa(ws, [[item.marcaDispositivo]], { origin: `F${rowIndex}` });
        XLSX.utils.sheet_add_aoa(ws, [[item.serie]], { origin: `I${rowIndex}` });
        XLSX.utils.sheet_add_aoa(ws, [[item.presentacionComercial]], { origin: `L${rowIndex}` });
        XLSX.utils.sheet_add_aoa(ws, [[item.registroInvima]], { origin: `O${rowIndex}` });
        XLSX.utils.sheet_add_aoa(ws, [[item.claseRiesgo]], { origin: `Q${rowIndex}` });
        XLSX.utils.sheet_add_aoa(ws, [[item.vidaUtil]], { origin: `R${rowIndex}` });
        XLSX.utils.sheet_add_aoa(ws, [[lote.lote || '']], { origin: `S${rowIndex}` });
        XLSX.utils.sheet_add_aoa(ws, [[lote.cantidad || 0]], { origin: `U${rowIndex}` });
        XLSX.utils.sheet_add_aoa(ws, [[dateToExcel(lote.vencimiento)]], { origin: `V${rowIndex}`, cellDates: true });

        rowIndex += 2;
    });

    // 5. Append worksheet to workbook and download
    XLSX.utils.book_append_sheet(wb, ws, "Dispositivos Medicos");
    XLSX.writeFile(wb, "INVIMA.DISPOSITIVOS.MEDICOS.xlsx");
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
            <div className="flex justify-end mb-4 gap-2">
              {tab.value === 'dispositivos' && (
                <Button variant="outline" onClick={handleExportToExcel}>
                  <Download className="mr-2 h-4 w-4" />
                  Exportar a Excel
                </Button>
              )}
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
