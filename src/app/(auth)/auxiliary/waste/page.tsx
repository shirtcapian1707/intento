'use client';

import { useState, useMemo } from 'react';
import * as ExcelJS from 'exceljs';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Download } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useMockAuth } from '@/contexts/MockAuthContext';
import { users, vehicles } from '@/lib/mock-data';

const wasteCategories = {
  "Residuos no Peligrosos": [
    { id: "biodegradable", label: "Biodegradables (KG)", column: "C" },
    { id: "reciclable", label: "Reciclables (KG)", column: "D" },
    { id: "inerte", label: "Inertes (KG)", column: "E" },
  ],
  "Residuos Infecciosos o de Riesgo Biológico": [
    { id: "biosanitarios", label: "Biosanitarios (KG)", column: "F" },
    { id: "cortopunzante", label: "Cortopunzantes (KG)", column: "G" },
  ],
  "Residuos Químicos": [
    { id: "farmacos", label: "Fármacos (KG)", column: "H" },
    { id: "reactivos", label: "Reactivos (KG)", column: "I" },
  ],
};

type WasteValues = {
  [key: string]: string;
};

export default function WastePage() {
  const [wasteValues, setWasteValues] = useState<WasteValues>({});
  const { toast } = useToast();
  const { role } = useMockAuth();

  const handleInputChange = (id: string, value: string) => {
    setWasteValues(prev => ({ ...prev, [id]: value }));
  };

  const { currentUser, assignedVehicle } = useMemo(() => {
    if (!role) return { currentUser: null, assignedVehicle: null };
    const userNames: Record<string, string> = {
      admin: 'Carlos Diaz',
      auxiliary: 'Maria Rojas',
      driver: 'Juan Perez',
      warehouse: 'Luisa Gomez',
    };
    const currentUserName = userNames[role as keyof typeof userNames];
    const user = users.find(u => u.name === currentUserName);
    if (!user) return { currentUser: null, assignedVehicle: null };
    const userLastName = currentUserName.split(' ')[1]?.toUpperCase();
    const vehicle = vehicles.find(v => v.personnel.includes(userLastName));
    return { currentUser: user, assignedVehicle: vehicle || null };
  }, [role]);

  const handleExport = async () => {
    if (!currentUser || !assignedVehicle) {
      toast({ variant: "destructive", title: "Error", description: "No se pueden cargar los datos del usuario o del vehículo." });
      return;
    }
    
    try {
      const response = await fetch(`/templates/Residuo.RH1.xlsx`);
      if (!response.ok) throw new Error(`Plantilla no encontrada: Residuo.RH1.xlsx`);
      
      const arrayBuffer = await response.arrayBuffer();
      const workbook = new ExcelJS.Workbook();
      await workbook.xlsx.load(arrayBuffer);
      const worksheet = workbook.worksheets[0];

      const now = new Date();
      const monthName = format(now, 'MMMM', { locale: es }).toUpperCase();
      const year = now.getFullYear();
      const dayOfMonth = now.getDate();

      // Header
      worksheet.getCell('C7').value = monthName;
      worksheet.getCell('C8').value = year;
      worksheet.getCell('G7').value = assignedVehicle.id;
      worksheet.getCell('G8').value = currentUser.name;

      // Data
      const dayRow = 14 + (dayOfMonth - 1);
      
      if (dayRow >= 14 && dayRow <= 44) {
          Object.values(wasteCategories).flat().forEach(item => {
              const value = wasteValues[item.id];
              if (value) {
                  const cell = worksheet.getCell(`${item.column}${dayRow}`);
                  cell.value = parseFloat(value) || 0;
              }
          });
      }

      // Download
      const buffer = await workbook.xlsx.writeBuffer();
      const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Residuos_RH1_${assignedVehicle.id}_${now.toISOString().split('T')[0]}.xlsx`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      a.remove();
      toast({ title: "Exportación Exitosa", description: `Se ha generado el reporte de residuos.` });

    } catch (error) {
      console.error("Error exporting waste report:", error);
      toast({ variant: "destructive", title: "Error de Exportación", description: `No se pudo generar el archivo Excel. ${error instanceof Error ? error.message : ''}` });
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold font-headline">Registro de Residuos</h1>
          <p className="text-muted-foreground">Registre el peso en kilogramos para cada tipo de residuo generado.</p>
        </div>
         <Button onClick={handleExport}>
            <Download className="mr-2 h-4 w-4" />
            Exportar Reporte
          </Button>
      </div>

      <div className="space-y-6">
        {Object.entries(wasteCategories).map(([category, items]) => (
          <Card key={category}>
            <CardHeader>
              <CardTitle>{category}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {items.map(item => (
                  <div key={item.id} className="space-y-2">
                    <Label htmlFor={item.id}>{item.label}</Label>
                    <Input 
                      id={item.id} 
                      type="number" 
                      placeholder="0.0" 
                      value={wasteValues[item.id] || ''}
                      onChange={(e) => handleInputChange(item.id, e.target.value)}
                    />
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
      
      <div className="flex justify-end mt-4">
        <Button size="lg">Guardar Registro de Residuos</Button>
      </div>
    </div>
  );
}