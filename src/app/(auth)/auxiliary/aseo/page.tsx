'use client';

import { useState, useMemo } from 'react';
import * as ExcelJS from 'exceljs';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useMockAuth } from '@/contexts/MockAuthContext';
import { users } from '@/lib/mock-data';
import { useToast } from '@/hooks/use-toast';
import { Download } from 'lucide-react';

const cleaningTasks = [
    { id: "parcial", label: "Desinfección parcial" },
    { id: "diario", label: "Lavado diario" },
    { id: "semanal", label: "Lavado semanal" },
    { id: "terminal", label: "Desinfección terminal" },
];

export default function AseoPage() {
  const [fechaProgramada, setFechaProgramada] = useState('');
  const [fechaEjecucion, setFechaEjecucion] = useState('');
  const [observaciones, setObservaciones] = useState('');
  const [checkedTasks, setCheckedTasks] = useState<Record<string, boolean>>({});
  const { role } = useMockAuth();
  const { toast } = useToast();

  const { currentUser } = useMemo(() => {
    if (!role) return { currentUser: null };
    const userNames: Record<string, string> = {
      admin: 'Carlos Diaz',
      auxiliary: 'Maria Rojas',
      driver: 'Juan Perez',
      warehouse: 'Luisa Gomez',
    };
    const currentUserName = userNames[role as keyof typeof userNames];
    const user = users.find(u => u.name === currentUserName);
    return { currentUser: user || null };
  }, [role]);

  const handleCheckboxChange = (taskId: string) => {
    setCheckedTasks(prev => ({ ...prev, [taskId]: !prev[taskId] }));
  };
  
  const clearForm = () => {
    setFechaProgramada('');
    setFechaEjecucion('');
    setObservaciones('');
    setCheckedTasks({});
  }

  const handleSave = () => {
     if (!fechaEjecucion || !fechaProgramada || Object.keys(checkedTasks).length === 0) {
        toast({
            variant: "destructive",
            title: "Campos Incompletos",
            description: "Por favor, complete las fechas y seleccione al menos una tarea.",
        });
        return;
    }
    
    // In a real app, this would save to a database. Here, we just show a toast and clear the form.
    toast({
        title: "Registro Guardado",
        description: "El registro de aseo ha sido guardado exitosamente.",
    });

    clearForm();
  }

  const handleExport = async () => {
    if (!currentUser) {
        toast({ variant: "destructive", title: "Error", description: "No se puede cargar la información del usuario." });
        return;
    }
     if (!fechaEjecucion || !fechaProgramada || Object.keys(checkedTasks).length === 0) {
        toast({
            variant: "destructive",
            title: "Datos Faltantes para Exportar",
            description: "Por favor, complete la información del formulario antes de exportar.",
        });
        return;
    }

    const adminUser = users.find(u => u.role === 'Administrador');
    const supervisaName = adminUser ? adminUser.name : 'N/A';

    try {
      const response = await fetch(`/templates/Limpieza.y.desinfeccion.xlsx`);
      if (!response.ok) throw new Error(`Plantilla no encontrada: Limpieza.y.desinfeccion.xlsx`);
      
      const arrayBuffer = await response.arrayBuffer();
      const workbook = new ExcelJS.Workbook();
      await workbook.xlsx.load(arrayBuffer);
      const worksheet = workbook.worksheets[0];

      // Find the next empty row starting from row 7
      let nextRow = 7;
      while (worksheet.getCell(`A${nextRow}`).value) {
        nextRow++;
      }

      // Fill data
      worksheet.getCell(`A${nextRow}`).value = fechaProgramada ? new Date(fechaProgramada + 'T00:00:00') : null;
      worksheet.getCell(`B${nextRow}`).value = fechaEjecucion ? new Date(fechaEjecucion + 'T00:00:00') : null;
      
      worksheet.getCell(`C${nextRow}`).value = checkedTasks.parcial ? 'X' : '';
      worksheet.getCell(`D${nextRow}`).value = checkedTasks.diario ? 'X' : '';
      worksheet.getCell(`E${nextRow}`).value = checkedTasks.semanal ? 'X' : '';
      worksheet.getCell(`F${nextRow}`).value = checkedTasks.terminal ? 'X' : '';

      worksheet.getCell(`G${nextRow}`).value = observaciones;
      worksheet.getCell(`H${nextRow}`).value = currentUser.name;
      worksheet.getCell(`I${nextRow}`).value = supervisaName;

      // Download
      const buffer = await workbook.xlsx.writeBuffer();
      const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Limpieza_y_desinfeccion_${new Date().toISOString().split('T')[0]}.xlsx`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      a.remove();
      toast({ title: "Exportación Exitosa", description: `Se ha generado el reporte de limpieza y desinfección.` });

    } catch (error) {
      console.error("Error exporting cleaning report:", error);
      toast({ variant: "destructive", title: "Error de Exportación", description: `No se pudo generar el archivo Excel. ${error instanceof Error ? error.message : ''}` });
    }
  };


  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold font-headline">Registro de Aseo y Desinfección</h1>
          <p className="text-muted-foreground">Documente las tareas de limpieza y desinfección de la unidad.</p>
        </div>
         <Button onClick={handleExport}>
            <Download className="mr-2 h-4 w-4" />
            Exportar Reporte
          </Button>
      </div>

      <Card>
        <CardHeader>
            <CardTitle>Detalles del Registro</CardTitle>
            <CardDescription>Un nuevo registro se añadirá a la plantilla de Excel cada vez que exporte.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                    <Label htmlFor="fecha-programada">Fecha Programada</Label>
                    <Input id="fecha-programada" type="date" value={fechaProgramada} onChange={(e) => setFechaProgramada(e.target.value)} />
                </div>
                <div className="space-y-2">
                    <Label htmlFor="fecha-ejecucion">Fecha de Ejecución</Label>
                    <Input id="fecha-ejecucion" type="date" value={fechaEjecucion} onChange={(e) => setFechaEjecucion(e.target.value)} />
                </div>
            </div>

            <div className="space-y-4">
                <Label>Descripción del Proceso</Label>
                <div className="space-y-3 rounded-lg border p-4">
                    {cleaningTasks.map((task) => (
                        <div key={task.id} className="flex items-center space-x-3">
                            <Checkbox 
                              id={task.id} 
                              checked={!!checkedTasks[task.id]}
                              onCheckedChange={() => handleCheckboxChange(task.id)}
                            />
                            <Label htmlFor={task.id} className="font-normal normal-case">
                                {task.label}
                            </Label>
                        </div>
                    ))}
                </div>
            </div>
            
            <div className="space-y-2">
                <Label htmlFor="observaciones">Observaciones</Label>
                <Textarea 
                  id="observaciones" 
                  placeholder="Añada cualquier observación relevante sobre el proceso de aseo..." 
                  rows={4} 
                  className="normal-case"
                  value={observaciones}
                  onChange={(e) => setObservaciones(e.target.value)}
                />
            </div>

        </CardContent>
      </Card>
      
      <div className="flex justify-end mt-2">
        <Button size="lg" onClick={handleSave}>Guardar Registro</Button>
      </div>
    </div>
  );
}
