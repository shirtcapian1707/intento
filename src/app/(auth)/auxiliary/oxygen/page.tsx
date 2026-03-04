'use client';

import { useState, useMemo } from 'react';
import * as ExcelJS from 'exceljs';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { useMockAuth } from '@/contexts/MockAuthContext';
import { users, vehicles } from '@/lib/mock-data';
import { Download } from 'lucide-react';

export default function OxygenPage() {
  const [balaPortatil, setBalaPortatil] = useState('');
  const [balaCentral, setBalaCentral] = useState('');
  const [observaciones, setObservaciones] = useState('');
  const { toast } = useToast();
  const { role } = useMockAuth();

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

  const clearForm = () => {
    setBalaPortatil('');
    setBalaCentral('');
    setObservaciones('');
  };

  const handleSave = () => {
    if (!balaPortatil || !balaCentral) {
      toast({
        variant: "destructive",
        title: "Campos Incompletos",
        description: "Por favor, ingrese los valores de presión para ambas balas.",
      });
      return;
    }
    toast({
      title: "Registro Guardado",
      description: "El registro de oxígeno ha sido guardado exitosamente.",
    });
    clearForm();
  };

  const handleExport = async () => {
    if (!currentUser || !assignedVehicle) {
      toast({ variant: "destructive", title: "Error", description: "No se puede cargar la información del usuario o del vehículo." });
      return;
    }
     if (!balaPortatil || !balaCentral) {
        toast({
            variant: "destructive",
            title: "Datos Faltantes para Exportar",
            description: "Por favor, complete los valores de presión antes de exportar.",
        });
        return;
    }

    try {
      const templateName = 'control_oxigeno.xlsx';
      const response = await fetch(`/templates/${templateName}`);
      if (!response.ok) throw new Error(`Plantilla no encontrada: ${templateName}. Asegúrese de que el archivo exista en la carpeta 'public/templates'.`);
      
      const arrayBuffer = await response.arrayBuffer();
      const workbook = new ExcelJS.Workbook();
      await workbook.xlsx.load(arrayBuffer);
      const worksheet = workbook.worksheets[0];

      // Fill header
      worksheet.getCell('C8').value = assignedVehicle.type === 'TAM' ? 'MEDICALIZADA' : 'BÁSICA';
      worksheet.getCell('E8').value = assignedVehicle.plate;
      worksheet.getCell('G8').value = currentUser.codSds;

      // Find next empty row starting from 11
      let nextRow = 11;
      while (worksheet.getCell(`A${nextRow}`).value) {
        nextRow++;
      }
      
      const now = new Date();
      
      // Fill data
      worksheet.getCell(`A${nextRow}`).value = now;
      worksheet.getCell(`B${nextRow}`).value = now;
      worksheet.getCell(`C${nextRow}`).value = Number(balaCentral);
      worksheet.getCell(`D${nextRow}`).value = Number(balaPortatil);
      worksheet.getCell(`E${nextRow}`).value = observaciones;
      worksheet.getCell(`G${nextRow}`).value = currentUser.name;
      
      // Formatting for date and time
      worksheet.getCell(`A${nextRow}`).numFmt = 'dd/mm/yyyy';
      worksheet.getCell(`B${nextRow}`).numFmt = 'hh:mm AM/PM';

      // Download
      const buffer = await workbook.xlsx.writeBuffer();
      const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Control_Oxigeno_${assignedVehicle.id}_${now.toISOString().split('T')[0]}.xlsx`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      a.remove();
      toast({ title: "Exportación Exitosa", description: `Se ha generado el reporte de control de oxígeno.` });

    } catch (error) {
      console.error("Error exporting oxygen report:", error);
      toast({ variant: "destructive", title: "Error de Exportación", description: `No se pudo generar el archivo Excel. ${error instanceof Error ? error.message : ''}` });
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold font-headline">Control de Oxígeno</h1>
          <p className="text-muted-foreground">Registre la presión en PSI de las balas de oxígeno.</p>
        </div>
        <Button onClick={handleExport}>
          <Download className="mr-2 h-4 w-4" />
          Exportar Reporte
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Niveles de Oxígeno</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <Label htmlFor="o2-central">Bala Central (PSI)</Label>
              <Input id="o2-central" type="number" placeholder="Ej: 2000" value={balaCentral} onChange={e => setBalaCentral(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="o2-portable">Bala Portátil (PSI)</Label>
              <Input id="o2-portable" type="number" placeholder="Ej: 1500" value={balaPortatil} onChange={e => setBalaPortatil(e.target.value)} />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="observaciones">Observaciones</Label>
            <Textarea id="observaciones" placeholder="Añada cualquier observación relevante sobre los niveles de oxígeno..." rows={4} className="normal-case" value={observaciones} onChange={e => setObservaciones(e.target.value)} />
          </div>
        </CardContent>
      </Card>
      
      <div className="flex justify-end mt-2">
        <Button size="lg" onClick={handleSave}>Guardar Registro</Button>
      </div>
    </div>
  );
}
