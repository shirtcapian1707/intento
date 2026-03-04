'use client';

import { useState, useMemo } from 'react';
import * as ExcelJS from 'exceljs';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { useMockAuth } from '@/contexts/MockAuthContext';
import { users, vehicles } from '@/lib/mock-data';
import { Download } from 'lucide-react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

interface OxygenRecord {
  balaPortatil: string;
  balaCentral: string;
  observaciones: string;
  timestamp: Date;
  responsable: string;
}

export default function OxygenPage() {
  const [balaPortatil, setBalaPortatil] = useState('');
  const [balaCentral, setBalaCentral] = useState('');
  const [observaciones, setObservaciones] = useState('');
  const [savedRecords, setSavedRecords] = useState<OxygenRecord[]>([]);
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

    if (!currentUser) {
        toast({
            variant: "destructive",
            title: "Error de usuario",
            description: "No se pudo identificar al usuario actual.",
        });
        return;
    }

    const newRecord: OxygenRecord = {
        balaPortatil,
        balaCentral,
        observaciones,
        timestamp: new Date(),
        responsable: currentUser.name
    };

    setSavedRecords(prev => [...prev, newRecord]);

    toast({
      title: "Registro Guardado",
      description: "El registro de oxígeno ha sido añadido a la cola de exportación.",
    });
    clearForm();
  };

  const handleExport = async () => {
    if (!currentUser || !assignedVehicle) {
      toast({ variant: "destructive", title: "Error", description: "No se puede cargar la información del usuario o del vehículo." });
      return;
    }
     if (savedRecords.length === 0) {
        toast({
            variant: "destructive",
            title: "No hay registros para exportar",
            description: "Por favor, guarde al menos un registro antes de exportar.",
        });
        return;
    }

    try {
      const templateName = 'Control.Diario.de.Oxigeno.xlsx';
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
      
      savedRecords.forEach((record, index) => {
          const row = nextRow + index;
          worksheet.getCell(`A${row}`).value = record.timestamp;
          worksheet.getCell(`B${row}`).value = record.timestamp;
          worksheet.getCell(`C${row}`).value = Number(record.balaCentral);
          worksheet.getCell(`D${row}`).value = Number(record.balaPortatil);
          worksheet.getCell(`E${row}`).value = record.observaciones;
          worksheet.getCell(`G${row}`).value = record.responsable;
          
          worksheet.getCell(`A${row}`).numFmt = 'dd/mm/yyyy';
          worksheet.getCell(`B${row}`).numFmt = 'hh:mm AM/PM';
      });
      

      // Download
      const buffer = await workbook.xlsx.writeBuffer();
      const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.download = `Control_Oxigeno_${assignedVehicle.id}_${new Date().toISOString().split('T')[0]}.xlsx`;
      a.href = url;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      a.remove();
      
      setSavedRecords([]); // Clear records after export
      toast({ title: "Exportación Exitosa", description: `${savedRecords.length} registro(s) ha(n) sido exportado(s).` });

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

      {savedRecords.length > 0 && (
          <Card>
              <CardHeader>
                  <CardTitle>Registros Pendientes de Exportar</CardTitle>
                  <CardDescription>{`Hay ${savedRecords.length} registro(s) en la cola. Serán añadidos al archivo Excel al exportar.`}</CardDescription>
              </CardHeader>
              <CardContent>
                  <div className="border rounded-lg">
                      <Table>
                          <TableHeader>
                              <TableRow>
                                  <TableHead>Hora</TableHead>
                                  <TableHead>Bala Central (PSI)</TableHead>
                                  <TableHead>Bala Portátil (PSI)</TableHead>
                                  <TableHead>Observaciones</TableHead>
                              </TableRow>
                          </TableHeader>
                          <TableBody>
                              {savedRecords.map((record, index) => (
                                  <TableRow key={index}>
                                      <TableCell>{record.timestamp.toLocaleTimeString()}</TableCell>
                                      <TableCell>{record.balaCentral}</TableCell>
                                      <TableCell>{record.balaPortatil}</TableCell>
                                      <TableCell className="normal-case">{record.observaciones || '-'}</TableCell>
                                  </TableRow>
                              ))}
                          </TableBody>
                      </Table>
                  </div>
              </CardContent>
          </Card>
      )}
      
      <div className="flex justify-end mt-2">
        <Button size="lg" onClick={handleSave}>Guardar Registro</Button>
      </div>
    </div>
  );
}
