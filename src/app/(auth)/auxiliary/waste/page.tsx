'use client';

import { useState, useMemo, useEffect, useCallback, useRef } from 'react';
import * as ExcelJS from 'exceljs';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Download, Loader2, Check, AlertCircle, Calendar as CalendarIcon } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { useFirestore } from '@/firebase';
import { doc, getDoc, setDoc, serverTimestamp, Timestamp, updateDoc } from 'firebase/firestore';
import { debounce, cn } from '@/lib/utils';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';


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
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [wasteValues, setWasteValues] = useState<WasteValues>({});
  const { toast } = useToast();
  const { userProfile } = useAuth();
  const firestore = useFirestore();
  const isInitialLoad = useRef(true);

  const [isLoading, setIsLoading] = useState(true);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [isExporting, setIsExporting] = useState(false);
  
  const selectedDay = useMemo(() => selectedDate.getDate(), [selectedDate]);
  const selectedMonthId = useMemo(() => `${selectedDate.getFullYear()}-${String(selectedDate.getMonth() + 1).padStart(2, '0')}`, [selectedDate]);
  
  const getDocId = (plate: string) => plate ? `${plate}_${selectedMonthId}` : null;

  const assignedVehicle = useMemo(() => ({
      id: userProfile?.placa || ''
  }), [userProfile]);

  const handleAutoSave = useCallback(debounce(async (
    currentWasteValues: WasteValues
  ) => {
    if (!firestore || !userProfile || !assignedVehicle.id) {
      setSaveStatus('error');
      return;
    }
    // Do not save if all values are empty
    if (Object.values(currentWasteValues).every(v => !v || v === '0')) {
      setSaveStatus('idle');
      return;
    }
    setSaveStatus('saving');
    const docId = getDocId(assignedVehicle.id);
    if (!docId) {
        setSaveStatus('error');
        return;
    }

    const docRef = doc(firestore, 'monthly_waste_reports', docId);
    
    try {
        const docSnap = await getDoc(docRef);
        const dailyEntry: DailyWasteEntry = { values: currentWasteValues, timestamp: serverTimestamp() as Timestamp };

        if (docSnap.exists()) {
            await updateDoc(docRef, {
                [`dailyEntries.${selectedDay}`]: dailyEntry,
                updatedAt: serverTimestamp(),
                auxiliaryId: userProfile.id,
            });
        } else {
            const dataToCreate: Partial<MonthlyWasteDoc> = {
                id: docId,
                vehiclePlate: assignedVehicle.id,
                monthId: selectedMonthId,
                auxiliaryId: userProfile.id,
                dailyEntries: {
                    [selectedDay]: dailyEntry
                },
                headerData: { 
                    vehicleId: assignedVehicle.id,
                    responsableName: `${userProfile.firstName} ${userProfile.lastName}`
                },
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
            };
            await setDoc(docRef, dataToCreate);
        }
        
        setSaveStatus('saved');
    } catch (error) {
        console.error("Error auto-saving waste data:", error);
        setSaveStatus('error');
    }
  }, 2000), [firestore, userProfile, assignedVehicle, selectedMonthId, selectedDay]);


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

        setWasteValues({});
        if (docSnap.exists()) {
            const data = docSnap.data() as MonthlyWasteDoc;
            const dayEntry = data.dailyEntries?.[selectedDay];
            if (dayEntry) {
                setWasteValues(dayEntry.values);
            }
        }
        setIsLoading(false);
        const timer = setTimeout(() => { isInitialLoad.current = false; }, 100);
        return () => clearTimeout(timer);
    }
    isInitialLoad.current = true;
    fetchDailyData();
  }, [firestore, userProfile, selectedDate]);

  useEffect(() => {
    if (isLoading || isInitialLoad.current) return;
    setSaveStatus('idle');
    handleAutoSave(wasteValues);
  }, [wasteValues, isLoading, handleAutoSave]);

  const handleInputChange = (id: string, value: string) => {
    setWasteValues(prev => ({ ...prev, [id]: value }));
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

      const currentMonthDate = new Date(selectedMonthId + '-02');
      const monthName = format(currentMonthDate, 'MMMM', { locale: es }).toUpperCase();
      const year = currentMonthDate.getFullYear();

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
      a.download = `Residuos_RH1_${assignedVehicle.id}_${selectedMonthId}.xlsx`;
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

  if (isLoading && isInitialLoad.current) {
    return (
      <div className="flex h-full w-full items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin" />
        <p className="ml-4 text-muted-foreground">Cargando datos de residuos...</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6 pb-20">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold font-headline">Registro de Residuos</h1>
          <p className="text-muted-foreground">Registre el peso en KG para cada tipo de residuo. Los datos se guardan automáticamente.</p>
        </div>
         <div className="flex items-center gap-4">
            <Popover>
                <PopoverTrigger asChild>
                    <Button
                    variant={"outline"}
                    className={cn(
                        "w-[240px] justify-start text-left font-normal",
                        !selectedDate && "text-muted-foreground"
                    )}
                    >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {selectedDate ? format(selectedDate, "PPP", { locale: es }) : <span>Seleccione fecha</span>}
                    </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0">
                    <Calendar
                    mode="single"
                    selected={selectedDate}
                    onSelect={(date) => date && setSelectedDate(date)}
                    disabled={(date) => date > new Date() || date < new Date("2000-01-01")}
                    initialFocus
                    />
                </PopoverContent>
            </Popover>
            <Button onClick={handleExport} disabled={isExporting}>
              {isExporting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Download className="mr-2 h-4 w-4" />}
              Exportar Reporte Mensual
            </Button>
         </div>
      </div>

      <div className="space-y-6">
        {isLoading ? (
          <div className="flex items-center justify-center h-64">
            <Loader2 className="h-8 w-8 animate-spin" />
          </div>
        ) : (
          Object.entries(wasteCategories).map(([category, items]) => (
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
          ))
        )}
      </div>
      
      <div className="fixed bottom-4 right-4 z-50">
        <div className="p-3 bg-card border rounded-lg shadow-lg">
        {saveStatus === 'saving' && <div className="flex items-center gap-2 text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" /><span>Guardando...</span></div>}
        {saveStatus === 'saved' && <div className="flex items-center gap-2 text-green-600"><Check className="h-4 w-4" /><span>Guardado</span></div>}
        {saveStatus === 'error' && <div className="flex items-center gap-2 text-destructive"><AlertCircle className="h-4 w-4" /><span>Error</span></div>}
        {saveStatus === 'idle' && <div className="flex items-center gap-2 text-muted-foreground"><Check className="h-4 w-4" /><span>Listo</span></div>}
        </div>
      </div>
    </div>
  );
}
