'use client';

import { useState, useMemo } from 'react';
import * as ExcelJS from 'exceljs';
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
import { tabItemRowMapping, tamItemRowMapping } from '@/lib/daily-inventory-mapping';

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
      
      const workbook = new ExcelJS.Workbook();
      await workbook.xlsx.load(arrayBuffer);
      const worksheet = workbook.worksheets[0];

      if (!worksheet) {
          toast({
              variant: "destructive",
              title: "Hoja de cálculo no encontrada",
              description: "El archivo de plantilla no puede ser procesado.",
          });
          return;
      }

      const parseDate = (dateStr: string) => {
        if (!dateStr || dateStr === 'N/A') return null;
        const date = new Date(dateStr + 'T00:00:00'); // Use local timezone
        return isNaN(date.getTime()) ? null : date;
      };

      worksheet.getCell('B7').value = format(new Date(), 'MMMM', { locale: es }).toUpperCase();
      worksheet.getCell('E7').value = new Date().getFullYear();
      worksheet.getCell('H7').value = assignedVehicle.id;
      worksheet.getCell('K7').value = currentUser.codSds;
      worksheet.getCell('N7').value = assignedVehicle.plate;
      worksheet.getCell('Q7').value = currentUser.name;
      worksheet.getCell('U7').value = currentUser.docNumber;

      const dispositivos = inventory.dispositivos as (InventoryItem & {
          fechaRegistro: string;
          marcaDispositivo: string;
          serie: string;
          presentacionComercial: string;
          registroInvima: string;
          claseRiesgo: string;
          vidaUtil: string;
      })[];
      
      dispositivos.forEach((item, index) => {
          const row = 13 + (index * 2);
          const lote = item.lotes[0] || {};
          
          worksheet.getCell(`A${row}`).value = parseDate(item.fechaRegistro);
          worksheet.getCell(`C${row}`).value = item.item;
          worksheet.getCell(`F${row}`).value = item.marcaDispositivo;
          worksheet.getCell(`I${row}`).value = item.serie;
          worksheet.getCell(`L${row}`).value = item.presentacionComercial;
          worksheet.getCell(`O${row}`).value = item.registroInvima;
          worksheet.getCell(`Q${row}`).value = item.claseRiesgo;
          worksheet.getCell(`R${row}`).value = item.vidaUtil;
          worksheet.getCell(`S${row}`).value = lote.lote || '';
          worksheet.getCell(`U${row}`).value = lote.cantidad !== undefined ? Number(lote.cantidad) : null;
          worksheet.getCell(`V${row}`).value = parseDate(lote.vencimiento);
      });

      const buffer = await workbook.xlsx.writeBuffer();
      const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `INVIMA-DISPOSITIVOS-${assignedVehicle.id}-${new Date().toISOString().split('T')[0]}.xlsx`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      a.remove();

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

  const handleExportDailyInventory = async () => {
    if (!currentUser || !assignedVehicle) {
      toast({
        variant: "destructive",
        title: "Error de Exportación",
        description: "No se pudieron cargar los datos del usuario o del vehículo.",
      });
      return;
    }

    const isTam = assignedVehicle.type === 'TAM';
    const templateName = isTam ? 'inventario_diario_medicalizada.xlsx' : 'inventario_diario_basico.xlsx';
    const itemMapping = isTam ? tamItemRowMapping : tabItemRowMapping;
    
    try {
      const response = await fetch(`/templates/${templateName}`);
      if (!response.ok) {
        toast({ variant: "destructive", title: "Plantilla no encontrada", description: `No se encontró el archivo ${templateName}` });
        return;
      }
      const arrayBuffer = await response.arrayBuffer();
      
      const workbook = new ExcelJS.Workbook();
      await workbook.xlsx.load(arrayBuffer);
      const worksheet = workbook.worksheets[0];

      if (!worksheet) {
        toast({ variant: "destructive", title: "Hoja no encontrada", description: "El archivo de plantilla no contiene hojas." });
        return;
      }

      const now = new Date();
      const month = now.toLocaleString('es-CO', { month: 'long' }).toUpperCase();
      const year = now.getFullYear();
      const day = now.getDate();

      // Header
      if (isTam) {
        worksheet.getCell('D4').value = currentUser.name;
        worksheet.getCell('Z4').value = month;
        worksheet.getCell('AE4').value = year;
        worksheet.getCell('D5').value = currentUser.codSds;
        worksheet.getCell('T5').value = assignedVehicle.plate;
        worksheet.getCell('AG5').value = currentUser.codInt;
      } else { // TAB
        worksheet.getCell('C5').value = currentUser.name;
        worksheet.getCell('Y5').value = month;
        worksheet.getCell('AD5').value = year;
        worksheet.getCell('C6').value = currentUser.codSds;
        worksheet.getCell('S6').value = assignedVehicle.plate;
        worksheet.getCell('AF6').value = currentUser.codInt;
      }

      // Body
      const tabColumns = ['D','E','F','G','H','I','J','K','L','M','N','O','P','Q','R','S','T','U','V','W','X','Y','Z','AA','AB','AC','AD','AE','AF','AG','AH'];
      const tamColumns = ['E','F','G','H','I','J','K','L','M','N','O','P','Q','R','S','T','U','V','W','X','Y','Z','AA','AB','AC','AD','AE','AF','AG','AH','AI'];
      const columns = isTam ? tamColumns : tabColumns;
      const column = columns[day - 1];

      if (column) {
          const normalize = (str: string) => str ? str.toLowerCase().replace(/[^a-z0-9]/g, '') : '';
          
          const flatInventory: { name: string, stock: number }[] = [];
           Object.values(inventory).forEach(category => {
              category.forEach(item => {
                flatInventory.push({
                  name: normalize(item.item),
                  stock: item.lotes.reduce((sum, l) => sum + l.cantidad, 0)
                });
              });
           });
          
          for (const [itemName, row] of Object.entries(itemMapping)) {
              const normalizedItemName = normalize(itemName);
              const inventoryItem = flatInventory.find(i => i.name === normalizedItemName);
              const stock = inventoryItem ? inventoryItem.stock : 0;
              worksheet.getCell(`${column}${row}`).value = stock;
          }
      }

      // Download
      const buffer = await workbook.xlsx.writeBuffer();
      const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${templateName.replace('.xlsx', '')}_${assignedVehicle.id}_${now.toISOString().split('T')[0]}.xlsx`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      a.remove();

      toast({
        title: "Exportación Exitosa",
        description: "El archivo de inventario diario ha sido generado.",
      });

    } catch (error) {
        console.error("Error exporting daily inventory:", error);
        toast({
            variant: "destructive",
            title: "Error de Exportación",
            description: "No se pudo generar el archivo Excel. Verifique la consola.",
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
                  Exportar INVIMA
                </Button>
              )}
               <Button variant="outline" onClick={handleExportDailyInventory}>
                <Download className="mr-2 h-4 w-4" />
                Exportar Inventario Diario
              </Button>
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
