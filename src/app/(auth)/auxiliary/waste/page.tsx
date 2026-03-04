'use client';

import { useState, useMemo, useEffect } from 'react';
import * as ExcelJS from 'exceljs';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Download, Save, Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { useFirestore } from '@/firebase';
import { doc, getDoc, setDoc, serverTimestamp, Timestamp } from 'firebase/firestore';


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

interface DailyWasteEntry {
    values: WasteValues;
    timestamp: Timestamp;
}

interface MonthlyWasteDoc {
    id: string;
    vehiclePlate: string;
    monthId: string;
    auxiliaryId: string;
    headerData: any;
    dailyEntries: {
        [day: number]: DailyWasteEntry;
    };
    createdAt?: Timestamp;
    updatedAt?: Timestamp;
}

export default function WastePage() {
  const [wasteValues, setWasteValues] = useState<WasteValues>({});
  const { toast } = useToast();
  const { userProfile } = useAuth();
  const firestore = useFirestore();

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  
  const today = useMemo(() => new Date(), []);
  const currentDay = today.getDate();
  const currentMonthId = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;
  
  const getDocId = (plate: string) => plate ? `${plate}_${currentMonthId}` : null;

  const assignedVehicle = useMemo(() => ({
      id: userProfile?.placa || ''
  }), [userProfile]);

  useEffect(() => {
    async function fetchDailyData() {
        if (!firestore || !assignedVehicle.id) {
            setIsLoading(false);
            return;
        }
        setIsLoading(true);
        const docId = getDocId(assignedVehicle.id);
        if (!docId) {
            setIsLoading(false);
            return;
        }

        const docRef = doc(firestore, 'monthly_waste_reports', docId);
        const docSnap = await getDoc(docRef);

        if (docSnap.exists()) {
            const data = docSnap.data() as MonthlyWasteDoc;
            const todayEntry = data.dailyEntries?.[currentDay];
            if (todayEntry) {
                setWasteValues(todayEntry.values);
            }
        }
        setIsLoading(false);
    }
    fetchDailyData();
  }, [firestore, assignedVehicle.id, currentDay, currentMonthId]);


  const handleInputChange = (id: string, value: string) => {
    setWasteValues(prev => ({ ...prev, [id]: value }));
  };

  const handleSave = async () => {
    if (!firestore || !userProfile || !assignedVehicle.id) {
      toast({ variant: 'destructive', title: 'Error', description: 'Faltan datos de usuario o vehículo.' });
      return;
    }
    setIsSaving(true);
    const docId = getDocId(assignedVehicle.id);
    if (!docId) {
        setIsSaving(false);
        return;
    }

    const docRef = doc(firestore, 'monthly_waste_reports', docId);
    
    try {
        const docSnap = await getDoc(docRef);
        const existingData = docSnap.exists() ? docSnap.data() as MonthlyWasteDoc : null;
        
        const dailyEntry: DailyWasteEntry = { values: wasteValues, timestamp: serverTimestamp() as Timestamp };

        const dataToSave: Partial<MonthlyWasteDoc> = {
            id: docId,
            vehiclePlate: assignedVehicle.id,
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
            dataToSave.headerData = { 
                vehicleId: assignedVehicle.id,
                responsableName: `${userProfile.firstName} ${userProfile.lastName}`
            };
        }
        
        await setDoc(docRef, dataToSave, { merge: true });
        toast({ title: 'Datos Guardados', description: 'El registro de residuos del día ha sido guardado.' });
    } catch (error) {
        console.error("Error saving waste data:", error);
        toast({ variant: 'destructive', title: 'Error al Guardar' });
    } finally {
        setIsSaving(false);
    }
  };


  const handleExport = async () => {
    if (!firestore || !userProfile || !assignedVehicle.id) {
      toast({ variant: "destructive", title: "Error", description: "No se pueden cargar los datos del usuario o del vehículo." });
      return;
    }
    setIsExporting(true);
    
    try {
      const docId = getDocId(assignedVehicle.id);
      if(!docId) throw new Error("No se pudo generar el ID del documento");
      
      const docRef = doc(firestore, 'monthly_waste_reports', docId);
      const docSnap = await getDoc(docRef);
      if (!docSnap.exists()) {
        toast({ variant: "destructive", title: "No hay datos", description: "Guarde al menos un registro este mes para poder exportar." });
        setIsExporting(false);
        return;
      }
      
      const monthlyData = docSnap.data() as MonthlyWasteDoc;

      const response = await fetch(`/templates/Residuo.RH1.xlsx`);
      if (!response.ok) throw new Error(`Plantilla no encontrada: Residuo.RH1.xlsx`);
      
      const arrayBuffer = await response.arrayBuffer();
      const workbook = new ExcelJS.Workbook();
      await workbook.xlsx.load(arrayBuffer);
      const worksheet = workbook.worksheets[0];

      const now = new Date();
      const monthName = format(now, 'MMMM', { locale: es }).toUpperCase();
      const year = now.getFullYear();

      worksheet.getCell('C7').value = monthName;
      worksheet.getCell('C8').value = year;
      worksheet.getCell('G7').value = monthlyData.headerData?.vehicleId || assignedVehicle.id;
      worksheet.getCell('G8').value = monthlyData.headerData?.responsableName || `${userProfile.firstName} ${userProfile.lastName}`;

      for(const day in monthlyData.dailyEntries) {
          const dayOfMonth = parseInt(day);
          const dayRow = 14 + (dayOfMonth - 1);
          if (dayRow >= 14 && dayRow <= 44) {
              const entry = monthlyData.dailyEntries[dayOfMonth];
              Object.values(wasteCategories).flat().forEach(item => {
                  const value = entry.values[item.id];
                  if (value) {
                      const cell = worksheet.getCell(`${item.column}${dayRow}`);
                      cell.value = parseFloat(value) || 0;
                  }
              });
          }
      }

      const buffer = await workbook.xlsx.writeBuffer();
      const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Residuos_RH1_${assignedVehicle.id}_${currentMonthId}.xlsx`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      a.remove();
      toast({ title: "Exportación Exitosa", description: `Se ha generado el reporte mensual de residuos.` });

    } catch (error) {
      console.error("Error exporting waste report:", error);
      toast({ variant: "destructive", title: "Error de Exportación", description: `No se pudo generar el archivo Excel. ${error instanceof Error ? error.message : ''}` });
    } finally {
        setIsExporting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex h-full w-full items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin" />
        <p className="ml-4 text-muted-foreground">Cargando datos de residuos...</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold font-headline">Registro de Residuos</h1>
          <p className="text-muted-foreground">Registre el peso en kilogramos para cada tipo de residuo generado hoy.</p>
        </div>
         <Button onClick={handleExport} disabled={isExporting}>
            {isExporting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Download className="mr-2 h-4 w-4" />}
            Exportar Reporte Mensual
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
        <Button size="lg" onClick={handleSave} disabled={isSaving}>
            {isSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
            Guardar Registro del Día
        </Button>
      </div>
    </div>
  );
}
