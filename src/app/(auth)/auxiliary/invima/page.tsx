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


  const handleExportToExcel = async () => {
    if (!currentUser || !assignedVehicle) {
      toast({
        variant: "destructive",
        title: "Error de Exportación",
        description: "No se pudieron cargar los datos del usuario o del vehículo.",
      });
      return;
    }

    try {
      // 1. Fetch the Excel template from the public folder
      const response = await fetch('/templates/INVIMA.DISPOSITIVOS.MEDICOS.xlsx');
      if (!response.ok) {
        toast({
            variant: "destructive",
            title: "Plantilla no encontrada",
            description: "Asegúrese de que el archivo 'INVIMA.DISPOSITIVOS.MEDICOS.xlsx' exista en la carpeta 'public/templates'.",
        });
        return;
      }
      const arrayBuffer = await response.arrayBuffer();
      
      // 2. Read the workbook, ensuring styles are parsed. This is key to preserving formatting.
      const wb = XLSX.read(arrayBuffer, { type: 'array', cellStyles: true });
      const ws = wb.Sheets[wb.SheetNames[0]];

      // Helper function to update a cell's value without destroying its style.
      // This function finds an existing cell and updates its value (`v`) and type (`t`).
      // If the cell doesn't exist, it creates a new one. This preserves existing styles.
      const updateCell = (address: string, value: any, type: 's' | 'n' | 'd' = 's') => {
          if (value === null || value === undefined) return;

          const cell = ws[address] || {}; // Read the cell object if it exists.
          cell.v = value; // Update the value.
          cell.t = type;  // Update the type ('s' for string, 'n' for number, 'd' for date).

          // If it's a date and doesn't have a number format, apply one.
          if (type === 'd' && !cell.z) { 
              cell.z = 'dd-mm-yyyy'; // Or 'yyyy-mm-dd' or any other format.
          }
          ws[address] = cell; // Write the cell object back to the worksheet.
      };

      // 3. Populate header data into specific cells
      updateCell('B7', format(new Date(), 'MMMM', { locale: es }).toUpperCase());
      updateCell('E7', new Date().getFullYear(), 'n');
      updateCell('H7', assignedVehicle.id);
      updateCell('K7', currentUser.codSds);
      updateCell('N7', assignedVehicle.plate);
      updateCell('Q7', currentUser.name);
      updateCell('U7', currentUser.docNumber);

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
          
          updateCell(`A${rowIndex}`, dateToExcel(item.fechaRegistro), 'd');
          updateCell(`C${rowIndex}`, item.item);
          updateCell(`F${rowIndex}`, item.marcaDispositivo);
          updateCell(`I${rowIndex}`, item.serie);
          updateCell(`L${rowIndex}`, item.presentacionComercial);
          updateCell(`O${rowIndex}`, item.registroInvima);
          updateCell(`Q${rowIndex}`, item.claseRiesgo);
          updateCell(`R${rowIndex}`, item.vidaUtil);
          updateCell(`S${rowIndex}`, lote.lote || '');
          updateCell(`U${rowIndex}`, lote.cantidad || 0, 'n');
          updateCell(`V${rowIndex}`, dateToExcel(lote.vencimiento), 'd');

          rowIndex += 2; // Move to the next item row as per mapping (A13, A15, A17...)
      });

      // 5. Generate and download the modified workbook
      XLSX.writeFile(wb, `INVIMA-DISPOSITIVOS-${assignedVehicle.id}-${new Date().toISOString().split('T')[0]}.xlsx`);

      toast({
        title: "Exportación Exitosa",
        description: "El archivo de dispositivos médicos ha sido generado.",
      });

    } catch (error) {
        console.error("Error exporting to Excel:", error);
        toast({
            variant: "destructive",
            title: "Error de Exportación",
            description: "No se pudo generar el archivo Excel. Verifique la consola para más detalles.",
        });
    }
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
