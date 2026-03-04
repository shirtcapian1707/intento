'use client';

import { useState, useMemo, useEffect } from 'react';
import * as ExcelJS from 'exceljs';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { Download, Save, Loader2 } from 'lucide-react';
import { useFirestore } from '@/firebase';
import { doc, getDoc, setDoc, serverTimestamp, Timestamp } from 'firebase/firestore';

const cleaningTasks = [
    { id: "parcial", label: "Desinfección parcial" },
    { id: "diario", label: "Lavado diario" },
    { id: "semanal", label: "Lavado semanal" },
    { id: "terminal", label: "Desinfección terminal" },
];

interface DailyCleaningEntry {
  fechaProgramada: string;
  fechaEjecucion: string;
  tasks: Record<string, boolean>;
  observaciones: string;
  responsableId: string;
  responsableName: string;
  timestamp: Timestamp;
}

interface MonthlyCleaningDoc {
  id: string;
  vehiclePlate: string;
  monthId: string;
  auxiliaryId: string;
  dailyEntries: {
    [day: number]: DailyCleaningEntry;
  };
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}


export default function AseoPage() {
  const [fechaProgramada, setFechaProgramada] = useState('');
  const [fechaEjecucion, setFechaEjecucion] = useState('');
  const [observaciones, setObservaciones] = useState('');
  const [checkedTasks, setCheckedTasks] = useState<Record<string, boolean>>({});
  
  const { userProfile } = useAuth();
  const { toast } = useToast();
  const firestore = useFirestore();

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  
  const today = useMemo(() => new Date(), []);
  const currentDay = today.getDate();
  const currentMonthId = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;
  
  const getDocId = (plate: string) => plate ? `${plate}_${currentMonthId}` : null;

  useEffect(() => {
    async function fetchDailyData() {
      if (!firestore || !userProfile?.placa) {
        setIsLoading(false);
        return;
      }
      setIsLoading(true);
      const docId = getDocId(userProfile.placa);
      if (!docId) {
        setIsLoading(false);
        return;
      }

      const docRef = doc(firestore, 'monthly_cleaning_reports', docId);
      const docSnap = await getDoc(docRef);

      if (docSnap.exists()) {
        const data = docSnap.data() as MonthlyCleaningDoc;
        const todayEntry = data.dailyEntries?.[currentDay];
        if (todayEntry) {
          setFechaProgramada(todayEntry.fechaProgramada || '');
          setFechaEjecucion(todayEntry.fechaEjecucion || '');
          setObservaciones(todayEntry.observaciones || '');
          setCheckedTasks(todayEntry.tasks || {});
        }
      }
      setIsLoading(false);
    }
    fetchDailyData();
  }, [firestore, userProfile, currentDay, currentMonthId]);


  const handleCheckboxChange = (taskId: string) => {
    setCheckedTasks(prev => ({ ...prev, [taskId]: !prev[taskId] }));
  };

  const handleSave = async () => {
     if (!fechaEjecucion || !fechaProgramada || Object.keys(checkedTasks).length === 0) {
        toast({
            variant: "destructive",
            title: "Campos Incompletos",
            description: "Por favor, complete las fechas y seleccione al menos una tarea.",
        });
        return;
    }
    if (!firestore || !userProfile || !userProfile.placa) {
      toast({ variant: "destructive", title: "Error", description: "No se puede guardar, falta información de usuario o vehículo." });
      return;
    }
    setIsSaving(true);
    const docId = getDocId(userProfile.placa);
    if (!docId) {
        setIsSaving(false);
        return;
    }
    
    const docRef = doc(firestore, 'monthly_cleaning_reports', docId);

    try {
      const docSnap = await getDoc(docRef);
      const existingData = docSnap.exists() ? docSnap.data() as MonthlyCleaningDoc : null;

      const dailyEntry: DailyCleaningEntry = {
        fechaProgramada,
        fechaEjecucion,
        tasks: checkedTasks,
        observaciones,
        responsableId: userProfile.id,
        responsableName: `${userProfile.firstName} ${userProfile.lastName}`,
        timestamp: serverTimestamp() as Timestamp
      };

      const dataToSave: Partial<MonthlyCleaningDoc> = {
        id: docId,
        vehiclePlate: userProfile.placa,
        monthId: currentMonthId,
        auxiliaryId: userProfile.id,
        updatedAt: serverTimestamp(),
        dailyEntries: {
          ...(existingData?.dailyEntries || {}),
          [currentDay]: dailyEntry
        }
      };

      if (!existingData) {
        dataToSave.createdAt = serverTimestamp();
      }

      await setDoc(docRef, dataToSave, { merge: true });
      toast({ title: "Registro Guardado", description: "El registro de aseo del día ha sido guardado." });
    } catch(error) {
      console.error("Error saving cleaning report:", error);
      toast({ variant: "destructive", title: "Error al Guardar", description: "No se pudo guardar el registro." });
    } finally {
      setIsSaving(false);
    }
  }

  const handleExport = async () => {
    if (!firestore || !userProfile || !userProfile.placa) {
        toast({ variant: "destructive", title: "Error", description: "No se puede cargar la información del usuario o del vehículo." });
        return;
    }
    setIsExporting(true);
    const docId = getDocId(userProfile.placa);
    if (!docId) {
        setIsExporting(false);
        return;
    };

    try {
      const docRef = doc(firestore, 'monthly_cleaning_reports', docId);
      const docSnap = await getDoc(docRef);

      if (!docSnap.exists()) {
        toast({ variant: "destructive", title: "No hay datos", description: "No hay registros guardados para este mes para exportar." });
        setIsExporting(false);
        return;
      }
      
      const monthlyData = docSnap.data() as MonthlyCleaningDoc;

      const response = await fetch(`/templates/Limpieza.y.desinfeccion.xlsx`);
      if (!response.ok) throw new Error(`Plantilla no encontrada: Limpieza.y.desinfeccion.xlsx`);
      
      const arrayBuffer = await response.arrayBuffer();
      const workbook = new ExcelJS.Workbook();
      await workbook.xlsx.load(arrayBuffer);
      const worksheet = workbook.worksheets[0];

      // Clear existing data rows to prevent duplicates
      for (let i = worksheet.rowCount; i >= 7; i--) {
        worksheet.spliceRows(i, 1);
      }

      const sortedEntries = Object.values(monthlyData.dailyEntries).sort((a, b) => new Date(a.fechaEjecucion).getTime() - new Date(b.fechaEjecucion).getTime());

      sortedEntries.forEach((entry, index) => {
        const row = 7 + index;
        worksheet.getCell(`A${row}`).value = entry.fechaProgramada ? new Date(entry.fechaProgramada + 'T00:00:00') : null;
        worksheet.getCell(`B${row}`).value = entry.fechaEjecucion ? new Date(entry.fechaEjecucion + 'T00:00:00') : null;
        
        worksheet.getCell(`C${row}`).value = entry.tasks.parcial ? 'X' : '';
        worksheet.getCell(`D${row}`).value = entry.tasks.diario ? 'X' : '';
        worksheet.getCell(`E${row}`).value = entry.tasks.semanal ? 'X' : '';
        worksheet.getCell(`F${row}`).value = entry.tasks.terminal ? 'X' : '';

        worksheet.getCell(`G${row}`).value = entry.observaciones;
        worksheet.getCell(`H${row}`).value = entry.responsableName;
        worksheet.getCell(`I${row}`).value = 'ADMINISTRADOR'; // Placeholder
      });


      const buffer = await workbook.xlsx.writeBuffer();
      const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Limpieza_y_desinfeccion_${userProfile.placa}_${currentMonthId}.xlsx`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      a.remove();
      toast({ title: "Exportación Exitosa", description: `Se ha generado el reporte mensual de limpieza.` });

    } catch (error) {
      console.error("Error exporting cleaning report:", error);
      toast({ variant: "destructive", title: "Error de Exportación", description: `No se pudo generar el archivo Excel. ${error instanceof Error ? error.message : ''}` });
    } finally {
        setIsExporting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex h-full w-full items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin" />
        <p className="ml-4 text-muted-foreground">Cargando datos de aseo...</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold font-headline">Registro de Aseo y Desinfección</h1>
          <p className="text-muted-foreground">Documente las tareas de limpieza y desinfección de la unidad.</p>
        </div>
         <Button onClick={handleExport} disabled={isExporting}>
            {isExporting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Download className="mr-2 h-4 w-4" />}
            Exportar Reporte Mensual
          </Button>
      </div>

      <Card>
        <CardHeader>
            <CardTitle>Detalles del Registro del Día</CardTitle>
            <CardDescription>Los datos guardados se agregarán al reporte mensual.</CardDescription>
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
        <Button size="lg" onClick={handleSave} disabled={isSaving}>
            {isSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
            Guardar Registro del Día
        </Button>
      </div>
    </div>
  );
}
