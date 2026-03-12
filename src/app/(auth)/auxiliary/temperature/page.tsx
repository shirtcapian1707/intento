'use client';

import { useState, useMemo, useEffect, useCallback, useRef } from 'react';
import * as ExcelJS from 'exceljs';
import { es } from 'date-fns/locale';
import { format } from 'date-fns';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { AlertCircle, Clock, Download, Loader2, Check, Calendar as CalendarIcon } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { useFirestore } from '@/firebase';
import { doc, getDoc, setDoc, serverTimestamp, Timestamp, updateDoc } from 'firebase/firestore';
import { debounce, cn } from '@/lib/utils';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';

const TEMP_MIN = 5;
const TEMP_MAX = 31;
const HUM_MIN = 49;
const HUM_MAX = 71;

type Reading = {
  temp: string;
  hum: string;
  time: string | null;
  tempError: boolean;
  humError: boolean;
};

interface DailyTemperatureEntry {
    am: Reading;
    pm: Reading;
    observations: string;
    timestamp: Timestamp;
}

interface MonthlyTemperatureDoc {
    id: string;
    vehiclePlate: string;
    monthId: string;
    auxiliaryId: string;
    headerData: any;
    dailyEntries: {
        [day: number]: DailyTemperatureEntry;
    };
    createdAt?: Timestamp;
    updatedAt?: Timestamp;
}


export default function TemperaturePage() {
  const { toast } = useToast();
  const { userProfile } = useAuth();
  const firestore = useFirestore();
  const isInitialLoad = useRef(true);

  const [selectedDate, setSelectedDate] = useState(new Date());
  const [observations, setObservations] = useState('');
  const [amReading, setAmReading] = useState<Reading>({ temp: '', hum: '', time: null, tempError: false, humError: false });
  const [pmReading, setPmReading] = useState<Reading>({ temp: '', hum: '', time: null, tempError: false, humError: false });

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
    currentAmReading: Reading,
    currentPmReading: Reading,
    currentObservations: string
  ) => {
    if (!firestore || !userProfile || !assignedVehicle.id) {
      setSaveStatus('error');
      return;
    }
    setSaveStatus('saving');
    const docId = getDocId(assignedVehicle.id);
    if (!docId) {
        setSaveStatus('error');
        return;
    };
    
    const docRef = doc(firestore, 'monthly_temperature_reports', docId);
    
    try {
        const docSnap = await getDoc(docRef);
        const dailyEntry: DailyTemperatureEntry = { am: currentAmReading, pm: currentPmReading, observations: currentObservations, timestamp: serverTimestamp() as Timestamp };

        if (docSnap.exists()) {
            await updateDoc(docRef, {
                [`dailyEntries.${selectedDay}`]: dailyEntry,
                updatedAt: serverTimestamp(),
                auxiliaryId: userProfile.id,
            });
        } else {
            const dataToCreate: Partial<MonthlyTemperatureDoc> = {
                id: docId,
                vehiclePlate: assignedVehicle.id,
                monthId: selectedMonthId,
                auxiliaryId: userProfile.id,
                dailyEntries: {
                    [selectedDay]: dailyEntry
                },
                headerData: {
                    responsableName: `${userProfile.firstName} ${userProfile.lastName}`,
                    responsableDocType: userProfile.docType,
                    responsableDocNumber: userProfile.docNumber,
                    responsableRole: userProfile.role,
                    vehicleId: assignedVehicle.id,
                },
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
            };
            await setDoc(docRef, dataToCreate);
        }

        setSaveStatus('saved');
    } catch (error) {
        console.error("Error auto-saving temperature data:", error);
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

        const docRef = doc(firestore, 'monthly_temperature_reports', docId);
        const docSnap = await getDoc(docRef);
        
        // Reset form for new day
        setAmReading({ temp: '', hum: '', time: null, tempError: false, humError: false });
        setPmReading({ temp: '', hum: '', time: null, tempError: false, humError: false });
        setObservations('');

        if (docSnap.exists()) {
            const data = docSnap.data() as MonthlyTemperatureDoc;
            const dayEntry = data.dailyEntries?.[selectedDay];
            if (dayEntry) {
                setAmReading(dayEntry.am);
                setPmReading(dayEntry.pm);
                setObservations(dayEntry.observations);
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
    handleAutoSave(amReading, pmReading, observations);
  }, [amReading, pmReading, observations, isLoading, handleAutoSave]);


  const handleInputChange = (period: 'am' | 'pm', field: 'temp' | 'hum', value: string) => {
    const numericValue = parseFloat(value);
    const updater = period === 'am' ? setAmReading : setPmReading;

    updater((prev) => {
      let tempError = field === 'temp' ? (!isNaN(numericValue) && (numericValue < TEMP_MIN || numericValue > TEMP_MAX)) : prev.tempError;
      let humError = field === 'hum' ? (!isNaN(numericValue) && (numericValue < HUM_MIN || numericValue > HUM_MAX)) : prev.humError;
      
      return { ...prev, [field]: value, tempError, humError };
    });
  };

  const handleRegister = (period: 'am' | 'pm') => {
    const updater = period === 'am' ? setAmReading : setPmReading;
    updater((prev) => ({
      ...prev,
      time: new Date().toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit', hour12: true }),
    }));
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

        const docRef = doc(firestore, 'monthly_temperature_reports', docId);
        const docSnap = await getDoc(docRef);
        if (!docSnap.exists()) {
            toast({ variant: "destructive", title: "No hay datos", description: "Guarde al menos un registro este mes para poder exportar." });
            setIsExporting(false);
            return;
        }

        const monthlyData = docSnap.data() as MonthlyTemperatureDoc;

        const response = await fetch(`/templates/temperatura_y_humedad.xlsx`);
        if (!response.ok) throw new Error(`Plantilla no encontrada: temperatura_y_humedad.xlsx`);
        
        const arrayBuffer = await response.arrayBuffer();
        const workbook = new ExcelJS.Workbook();
        await workbook.xlsx.load(arrayBuffer);
        const worksheet = workbook.worksheets[0];

        const currentMonthDate = new Date(selectedMonthId + '-02');
        const monthName = format(currentMonthDate, 'MMMM', { locale: es }).toUpperCase();
        const year = currentMonthDate.getFullYear();

        // Header
        worksheet.getCell('G4').value = monthlyData.headerData?.vehicleId || assignedVehicle.id;
        worksheet.getCell('F5').value = monthName;
        worksheet.getCell('U5').value = year;
        worksheet.getCell('AQ5').value = monthlyData.headerData?.responsableName || `${userProfile.firstName} ${userProfile.lastName}`;
        worksheet.getCell('L6').value = monthlyData.headerData?.responsableDocType || userProfile.docType;
        worksheet.getCell('AT6').value = monthlyData.headerData?.responsableDocNumber || userProfile.docNumber;
        worksheet.getCell('F7').value = monthlyData.headerData?.responsableRole || userProfile.role;

        const dayColumns = [
            'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M', 'N', 'O', 'P', 'Q', 'R', 'S',
            'T', 'U', 'V', 'W', 'X', 'Y', 'Z', 'AA', 'AB', 'AC', 'AD', 'AE',
            'AF', 'AG', 'AH', 'AI', 'AJ', 'AK', 'AL', 'AM', 'AN', 'AO', 'AP',
            'AQ', 'AR', 'AS', 'AT', 'AU', 'AV', 'AW', 'AX', 'AY', 'AZ', 'BA',
            'BB', 'BC', 'BD', 'BE', 'BF', 'BG', 'BH', 'BI', 'BJ', 'BK', 'BL', 'BM', 'BN'
        ];
        
        let allObservations = '';

        for(const day in monthlyData.dailyEntries) {
            const dayOfMonth = parseInt(day);
            const entry = monthlyData.dailyEntries[dayOfMonth];

            if (dayOfMonth >= 1) {
                const amColIndex = (dayOfMonth - 1) * 2;
                const pmColIndex = amColIndex + 1;

                if (amColIndex < dayColumns.length && pmColIndex < dayColumns.length) {
                    const amCol = dayColumns[amColIndex];
                    const pmCol = dayColumns[pmColIndex];

                    // AM
                    if (entry.am.temp) {
                        const tempValue = Math.round(parseFloat(entry.am.temp));
                        if (tempValue >= TEMP_MIN && tempValue <= TEMP_MAX) worksheet.getCell(`${amCol}${10 + (TEMP_MAX - tempValue)}`).value = 'X';
                    }
                    if (entry.am.hum) {
                        const humValue = Math.round(parseFloat(entry.am.hum));
                        if (humValue >= HUM_MIN && humValue <= HUM_MAX) worksheet.getCell(`${amCol}${40 + (HUM_MAX - humValue)}`).value = 'X';
                    }
                    if (entry.am.time) worksheet.getCell(`${amCol}66`).value = entry.am.time;

                    // PM
                    if (entry.pm.temp) {
                        const tempValue = Math.round(parseFloat(entry.pm.temp));
                        if (tempValue >= TEMP_MIN && tempValue <= TEMP_MAX) worksheet.getCell(`${pmCol}${10 + (TEMP_MAX - tempValue)}`).value = 'X';
                    }
                    if (entry.pm.hum) {
                        const humValue = Math.round(parseFloat(entry.pm.hum));
                        if (humValue >= HUM_MIN && humValue <= HUM_MAX) worksheet.getCell(`${pmCol}${40 + (HUM_MAX - humValue)}`).value = 'X';
                    }
                    if (entry.pm.time) worksheet.getCell(`${pmCol}66`).value = entry.pm.time;
                }
            }
            if(entry.observations) allObservations += `Día ${day}: ${entry.observations}\n`;
        }
        
        worksheet.getCell('B67').value = `${userProfile.firstName} ${userProfile.lastName}`;
        worksheet.getCell('N67').value = allObservations;

        const buffer = await workbook.xlsx.writeBuffer();
        const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `temperatura_y_humedad_${assignedVehicle.id}_${selectedMonthId}.xlsx`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        a.remove();
        toast({ title: "Exportación Exitosa", description: `Se ha generado el reporte mensual.` });

    } catch (error) {
        console.error("Error exporting temperature/humidity:", error);
        toast({ variant: "destructive", title: "Error de Exportación", description: `No se pudo generar el archivo Excel. ${error instanceof Error ? error.message : ''}` });
    } finally {
        setIsExporting(false);
    }
  };

  if (isLoading && isInitialLoad.current) {
    return (
      <div className="flex h-full w-full items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin" />
        <p className="ml-4 text-muted-foreground">Cargando datos de temperatura...</p>
      </div>
    );
  }

  const renderReadingCard = (
    title: string,
    period: 'am' | 'pm',
    reading: Reading,
  ) => {
    return (
      <Card>
        <CardHeader>
          <CardTitle>{title}</CardTitle>
          <CardDescription>Registre la temperatura y humedad del ambiente.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor={`${period}-temp`}>Temperatura (°C)</Label>
            <Input id={`${period}-temp`} type="number" placeholder={`Ej: ${TEMP_MIN} - ${TEMP_MAX}`} value={reading.temp} onChange={(e) => handleInputChange(period, 'temp', e.target.value)} className={reading.tempError ? 'border-destructive focus-visible:ring-destructive' : ''} />
            {reading.tempError && ( <Alert variant="destructive" className="mt-2"><AlertCircle className="h-4 w-4" /><AlertTitle>Alerta de Temperatura</AlertTitle><AlertDescription>El valor debe estar entre {TEMP_MIN}°C y {TEMP_MAX}°C.</AlertDescription></Alert>)}
          </div>
          <div className="space-y-2">
            <Label htmlFor={`${period}-hum`}>Humedad (%)</Label>
            <Input id={`${period}-hum`} type="number" placeholder={`Ej: ${HUM_MIN} - ${HUM_MAX}`} value={reading.hum} onChange={(e) => handleInputChange(period, 'hum', e.target.value)} className={reading.humError ? 'border-destructive focus-visible:ring-destructive' : ''} />
             {reading.humError && ( <Alert variant="destructive" className="mt-2"><AlertCircle className="h-4 w-4" /><AlertTitle>Alerta de Humedad</AlertTitle><AlertDescription>El valor debe estar entre {HUM_MIN}% y {HUM_MAX}%.</AlertDescription></Alert>)}
          </div>
        </CardContent>
        <CardFooter className="flex justify-between items-center">
          <Button onClick={() => handleRegister(period)} disabled={!reading.temp || !reading.hum || !!reading.time}>
            Registrar {period.toUpperCase()}
          </Button>
          {reading.time && (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Clock className="h-4 w-4" />
              <span>Registrado a las: {reading.time}</span>
            </div>
          )}
        </CardFooter>
      </Card>
    );
  };
  

  return (
    <div className="flex flex-col gap-6 pb-20">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
            <h1 className="text-2xl font-bold font-headline">Control de Temperatura y Humedad</h1>
            <p className="text-muted-foreground">Realice los registros para los turnos de AM y PM. Los datos se guardan automáticamente.</p>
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
            <Button size="lg" variant="outline" onClick={handleExport} disabled={isExporting}>
                {isExporting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Download className="mr-2 h-4 w-4" />}
                Exportar Reporte Mensual
            </Button>
        </div>
      </div>
      {isLoading ? (
        <div className="flex items-center justify-center h-64">
          <Loader2 className="h-8 w-8 animate-spin" />
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {renderReadingCard('Registro AM', 'am', amReading)}
            {renderReadingCard('Registro PM', 'pm', pmReading)}
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Observaciones del {selectedDate ? format(selectedDate, "PPP", { locale: es }) : 'Día'}</CardTitle>
              <CardDescription>Añada cualquier observación o evento relevante ocurrido durante el turno.</CardDescription>
            </CardHeader>
            <CardContent>
              <Textarea placeholder="Ej: Se realizó limpieza del sensor de temperatura a las 10:00 AM..." rows={4} className="normal-case" value={observations} onChange={(e) => setObservations(e.target.value)} />
            </CardContent>
          </Card>
        </>
      )}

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
