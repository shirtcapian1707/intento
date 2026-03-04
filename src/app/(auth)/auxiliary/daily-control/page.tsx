'use client';

import { useState, useMemo } from "react";
import * as ExcelJS from 'exceljs';
import { InventoryCategory, InventoryItem, users, vehicles } from "@/lib/mock-data";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Check, MinusCircle, Download } from "lucide-react";
import { DailyControlDialog } from "@/components/auxiliary/DailyControlDialog";
import { Badge } from "@/components/ui/badge";
import { useInventory } from "@/contexts/InventoryContext";
import { getVencimientoInfo, BadgeVariant } from "@/lib/status-helper";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { useMockAuth } from "@/contexts/MockAuthContext";
import { tabItemRowMapping, tamItemRowMapping } from '@/lib/daily-inventory-mapping';

type ShortageDetails = {
  loteId: string;
  quantity: number;
  reason: 'gasto' | 'vencimiento';
  historyNumber: string;
};

export default function DailyControlPage() {
  const { inventory, updateItemQuantity, addRequest } = useInventory();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState<InventoryItem | null>(null);
  const { toast } = useToast();
  const { role } = useMockAuth();

  const handleMissingClick = (item: InventoryItem) => {
    setSelectedItem(item);
    setIsDialogOpen(true);
  };

  const { currentUser, assignedVehicle } = useMemo(() => {
    if (role !== 'auxiliary') return { currentUser: null, assignedVehicle: null };
    
    const currentUserName = 'Maria Rojas'; 
    const user = users.find(u => u.name === currentUserName);
    
    if (!user) return { currentUser: null, assignedVehicle: null };

    const userLastName = user.name.split(' ')[1]?.toUpperCase();
    const vehicle = vehicles.find(v => v.personnel.includes(userLastName));
    
    return { currentUser: user, assignedVehicle: vehicle || null };
  }, [role]);

  const allItems: (InventoryItem & { category: InventoryCategory })[] = Object.entries(inventory)
    .flatMap(([category, items]) => 
      items.map(item => ({ ...item, category: category as InventoryCategory }))
    );

  const categoryLabels: Record<InventoryCategory, string> = {
    dispositivos: "Dispositivo Médico",
    medicamentos: "Medicamento",
    varios: "Vario",
    reactivos: "Reactivo"
  };

  const handleConfirmShortage = (details: ShortageDetails) => {
    if (!selectedItem || !assignedVehicle) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "No se pudo registrar el faltante. Faltan datos del item o vehículo.",
      });
      return;
    }
    
    // 1. Update inventory
    updateItemQuantity(selectedItem.id, details.loteId, details.quantity);

    // 2. Create and add request
    const lote = selectedItem.lotes.find(l => l.lote === details.loteId);

    const newRequest = {
      id: `req-${Date.now()}`,
      unit: assignedVehicle.id,
      item: selectedItem.item,
      category: categoryLabels[selectedItem.category as InventoryCategory],
      quantity: details.quantity,
      date: new Date().toISOString().split('T')[0],
      status: "Pendiente" as const,
      reason: details.reason === 'gasto' ? 'Consumo' : 'Vencimiento',
      lote: lote?.lote || 'N/A',
      invima: (selectedItem as any).registroInvima || 'N/A',
      history: details.reason === 'gasto' ? details.historyNumber : null,
    };
    
    addRequest(newRequest);

    toast({
      title: "Stock actualizado y solicitud generada",
      description: `Se han retirado ${details.quantity} unidad(es) de ${selectedItem.item}. Se ha enviado una solicitud de reposición a almacén.`,
    });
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

  const variantMap: Record<BadgeVariant, string> = {
    destructive: 'border-destructive',
    orange: 'border-chart-5',
    warning: 'border-chart-4',
    success: 'border-chart-2',
    secondary: 'border-border',
  };
  
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold font-headline">Control Diario de Insumos</h1>
          <p className="text-muted-foreground">
            Verifique el estado de cada insumo, su vencimiento, y registre los faltantes.
          </p>
        </div>
        <Button variant="outline" onClick={handleExportDailyInventory}>
          <Download className="mr-2 h-4 w-4" />
          Exportar Inventario Diario
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {allItems.map((item) => {
          const totalStock = item.lotes.reduce((sum, l) => sum + l.cantidad, 0);
          const { variant, label } = getVencimientoInfo(item.lotes);
          
          return (
          <Card key={item.id} className={cn(
              'flex flex-col',
              totalStock <= 0 ? 'opacity-50' : 'border-l-4',
              totalStock > 0 && variantMap[variant]
          )}>
            <CardHeader>
                <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-col">
                        <CardTitle className="text-base">{item.item}</CardTitle>
                        <p className="text-xs text-muted-foreground normal-case pt-1">{categoryLabels[item.category]}</p>
                    </div>
                    <Badge variant={totalStock <= 0 ? 'outline' : variant} className="shrink-0">
                        {totalStock <= 0 ? 'FALTANTE' : label}
                    </Badge>
                </div>
            </CardHeader>
            <CardContent className="flex items-center justify-between mt-auto">
              <div className="text-sm text-muted-foreground">
                <p>Stock Total: {totalStock}</p>
              </div>
              <div className="flex gap-2">
                 <Button size="icon" variant="outline" disabled={totalStock <= 0} className="h-9 w-9">
                  <Check className="h-4 w-4" />
                  <span className="sr-only">OK</span>
                </Button>
                <Button size="icon" variant="destructive" onClick={() => handleMissingClick(item)} disabled={totalStock <= 0} className="h-9 w-9">
                  <MinusCircle className="h-4 w-4" />
                  <span className="sr-only">Faltante</span>
                </Button>
              </div>
            </CardContent>
          </Card>
        )})}
      </div>

      <DailyControlDialog 
        isOpen={isDialogOpen}
        onOpenChange={setIsDialogOpen}
        item={selectedItem}
        onConfirm={handleConfirmShortage}
      />
    </div>
  );
}
