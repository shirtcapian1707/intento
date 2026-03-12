'use client';

import { useState, useMemo, useEffect, useCallback, useRef } from 'react';
import * as ExcelJS from 'exceljs';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { Download, Loader2, PlusCircle, Trash2, Check, AlertCircle, Calendar as CalendarIcon } from 'lucide-react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useFirestore } from '@/firebase';
import { doc, getDoc, setDoc, serverTimestamp, Timestamp, updateDoc } from 'firebase/firestore';
import { debounce, cn } from '@/lib/utils';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

interface OxygenRecord {
  id: string;
  balaPortatil: string;
  balaCentral: string;
  observaciones: string;
  timestamp: Timestamp | Date; // Allow Date for local state
  responsable: string;
}

interface MonthlyOxygenDoc {
  id: string;
  vehiclePlate: string;
  monthId: string;
  auxiliaryId: string;
  headerData: any;
  dailyEntries: {
    [day: number]: OxygenRecord[];
  };
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export default function OxygenPage() {
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [balaPortatil, setBalaPortatil] = useState('');
  const [balaCentral, setBalaCentral] = useState('');
  const [observaciones, setObservaciones] = useState('');
  const [dayRecords, setDayRecords] = useState<OxygenRecord[]>([]);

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
      type: userProfile?.placa?.startsWith('TAM') ? 'TAM' : 'BÁSICA',
      plate: userProfile?.placa || '',
  }), [userProfile]);

  const handleAutoSave = useCallback(debounce(async (
    recordsToSave: OxygenRecord[]
  ) => {
    if (!firestore || !userProfile || !assignedVehicle.plate) {
      setSaveStatus('error');
      return;
    }
    setSaveStatus('saving');
    const docId = getDocId(assignedVehicle.plate);
    if (!docId) {
        setSaveStatus('error');
        return;
    }
    const docRef = doc(firestore, 'monthly_oxygen_reports', docId);
    
    try {
      const docSnap = await getDoc(docRef);
      
      const recordsWithFirebaseTimestamps = recordsToSave.map(r => ({
          ...r,
          timestamp: r.timestamp instanceof Date ? r.timestamp : (r.timestamp as Timestamp).toDate(),
      }));
      
      if (docSnap.exists()) {
         await updateDoc(docRef, {
          [`dailyEntries.${selectedDay}`]: recordsWithFirebaseTimestamps,
          updatedAt: serverTimestamp(),
          auxiliaryId: userProfile.id,
        });
      } else {
        const dataToCreate: Partial<MonthlyOxygenDoc> = {
          id: docId,
          vehiclePlate: assignedVehicle.plate,
          monthId: selectedMonthId,
          auxiliaryId: userProfile.id,
          dailyEntries: {
            [selectedDay]: recordsWithFirebaseTimestamps
          },
          headerData: { vehicleType: assignedVehicle.type, vehiclePlate: assignedVehicle.plate, sds: userProfile.codSds },
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        await setDoc(docRef, dataToCreate);
      }

      setSaveStatus('saved');
    } catch(error) {
      console.error("Error auto-saving oxygen records:", error);
      toast({
        variant: "destructive",
        title: "Error de Guardado Automático",
        description: `Error: ${(error as Error).message}. Revise la consola para más detalles.`,
        duration: 9000,
      });
      setSaveStatus('error');
    }
  }, 2000), [firestore, userProfile, assignedVehicle, selectedMonthId, selectedDay, toast]);


  useEffect(() => {
    async function fetchDailyData() {
      if (!firestore || !assignedVehicle.plate) {
        setIsLoading(false);
        return;
      }
      setIsLoading(true);
      const docId = getDocId(assignedVehicle.plate);
      if (!docId) {
        setIsLoading(false);
        return;
      }

      const docRef = doc(firestore, 'monthly_oxygen_reports', docId);
      const docSnap = await getDoc(docRef);

      setDayRecords([]); // Reset records for the new day
      if (docSnap.exists()) {
        const data = docSnap.data() as MonthlyOxygenDoc;
        const records = data.dailyEntries?.[selectedDay] || [];
        setDayRecords(records.map(r => ({...r, timestamp: (r.timestamp as any)?.toDate() || new Date()})));
      }
      setIsLoading(false);
      const timer = setTimeout(() => { isInitialLoad.current = false; }, 100);
      return () => clearTimeout(timer);
    }
    isInitialLoad.current = true;
    fetchDailyData();
  }, [firestore, userProfile, selectedDate]);

  useEffect(() => {
    if (isLoading || isInitialLoad.current) {
      return;
    }
    setSaveStatus('idle');
    handleAutoSave(dayRecords);
  }, [dayRecords, isLoading, handleAutoSave]);


  const handleAddRecord = () => {
    if (!balaPortatil || !balaCentral) {
      toast({ variant: "destructive", title: "Campos Incompletos", description: "Ingrese los valores de presión." });
      return;
    }
    if (!userProfile) return;

    const now = new Date();
    const recordTimestamp = new Date(selectedDate); // Start with the selected calendar date
    recordTimestamp.setHours(now.getHours(), now.getMinutes(), now.getSeconds(), now.getMilliseconds()); // Apply current time

    const newRecord: OxygenRecord = {
        id: `record_${Date.now()}`,
        balaPortatil,
        balaCentral,
        observaciones,
        timestamp: recordTimestamp,
        responsable: `${userProfile.firstName} ${userProfile.lastName}`
    };

    setDayRecords(prev => [...prev, newRecord]);
    setBalaPortatil('');
    setBalaCentral('');
    setObservaciones('');
    toast({ title: "Registro Añadido", description: "Guardando automáticamente..." });
  };
  
  const handleRemoveRecord = (id: string) => {
    setDayRecords(prev => prev.filter(r => r.id !== id));
  };

  const handleExport = async () => {
    if (!firestore || !userProfile || !assignedVehicle.plate) {
      toast({ variant: "destructive", title: "Error", description: "No se puede cargar la información del usuario o del vehículo." });
      return;
    }
    setIsExporting(true);
    const docId = getDocId(assignedVehicle.plate);
    if (!docId) {
        setIsExporting(false);
        return;
    }

    try {
      const docRef = doc(firestore, 'monthly_oxygen_reports', docId);
      const docSnap = await getDoc(docRef);
      if (!docSnap.exists()) {
        toast({ variant: "destructive", title: "No hay datos", description: "No hay registros guardados este mes." });
        setIsExporting(false);
        return;
      }
      
      const monthlyData = docSnap.data() as MonthlyOxygenDoc;

      const templateName = 'Control.Diario.de.Oxigeno.xlsx';
      const response = await fetch(`/templates/${templateName}`);
      if (!response.ok) throw new Error(`Plantilla no encontrada: ${templateName}.`);
      
      const arrayBuffer = await response.arrayBuffer();
      const workbook = new ExcelJS.Workbook();
      await workbook.xlsx.load(arrayBuffer);
      const worksheet = workbook.worksheets[0];

      worksheet.getCell('C8').value = monthlyData.headerData?.vehicleType || assignedVehicle.type;
      worksheet.getCell('E8').value = monthlyData.headerData?.vehiclePlate || assignedVehicle.plate;
      worksheet.getCell('G8').value = monthlyData.headerData?.sds || userProfile.codSds;
      
       for (let i = worksheet.rowCount; i >= 11; i--) {
        worksheet.spliceRows(i, 1);
      }

      const allRecords: (OxygenRecord & {day: number})[] = [];
      Object.entries(monthlyData.dailyEntries).forEach(([day, records]) => {
          records.forEach(r => allRecords.push({ ...r, day: parseInt(day) }));
      });
      allRecords.sort((a,b) => ((a.timestamp as any)?.toDate() || new Date(a.timestamp)).getTime() - ((b.timestamp as any)?.toDate() || new Date(b.timestamp)).getTime());

      allRecords.forEach((record, index) => {
          const row = 11 + index;
          const recordDate = (record.timestamp as any)?.toDate() || new Date(record.timestamp);
          worksheet.getCell(`A${row}`).value = recordDate;
          worksheet.getCell(`B${row}`).value = recordDate;
          worksheet.getCell(`C${row}`).value = Number(record.balaCentral);
          worksheet.getCell(`D${row}`).value = Number(record.balaPortatil);
          worksheet.getCell(`E${row}`).value = record.observaciones;
          worksheet.getCell(`G${row}`).value = record.responsable;
          
          worksheet.getCell(`A${row}`).numFmt = 'dd/mm/yyyy';
          worksheet.getCell(`B${row}`).numFmt = 'hh:mm AM/PM';
      });

      const buffer = await workbook.xlsx.writeBuffer();
      const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.download = `Control_Oxigeno_${assignedVehicle.plate}_${selectedMonthId}.xlsx`;
      a.href = url;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      a.remove();
      
      toast({ title: "Exportación Exitosa", description: `Se ha generado el reporte mensual de oxígeno.` });

    } catch (error) {
      console.error("Error exporting oxygen report:", error);
      toast({ variant: "destructive", title: "Error de Exportación", description: `No se pudo generar el archivo Excel. ${error instanceof Error ? error.message : ''}` });
    } finally {
        setIsExporting(false);
    }
  };

  if (isLoading && isInitialLoad.current) {
    return (
      <div className="flex h-full w-full items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin" />
        <p className="ml-4 text-muted-foreground">Cargando datos de oxígeno...</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6 pb-20">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold font-headline">Control de Oxígeno</h1>
          <p className="text-muted-foreground">Registre la presión en PSI de las balas de oxígeno a lo largo del día.</p>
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

      <Card>
        <CardHeader>
          <CardTitle>Añadir Nuevo Registro para {selectedDate ? format(selectedDate, "PPP", { locale: es }) : 'Hoy'}</CardTitle>
          <CardDescription>Los registros se guardan automáticamente al añadirlos.</CardDescription>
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
            <Textarea id="observaciones" placeholder="Añada cualquier observación relevante..." rows={2} value={observaciones} onChange={e => setObservaciones(e.target.value)} />
          </div>
        </CardContent>
        <CardFooter>
            <Button onClick={handleAddRecord}>
                <PlusCircle className="mr-2 h-4 w-4" />
                Añadir Registro
            </Button>
        </CardFooter>
      </Card>

      {dayRecords.length > 0 && (
          <Card>
              <CardHeader>
                  <CardTitle>Registros de {selectedDate ? format(selectedDate, "PPP", { locale: es }) : 'Hoy'}</CardTitle>
                  <CardDescription>{`Hay ${dayRecords.length} registro(s) para este día.`}</CardDescription>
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
                                  <TableHead className="text-right">Acción</TableHead>
                              </TableRow>
                          </TableHeader>
                          <TableBody>
                              {dayRecords.map((record) => (
                                  <TableRow key={record.id}>
                                      <TableCell>{new Date(record.timestamp).toLocaleTimeString()}</TableCell>
                                      <TableCell>{record.balaCentral}</TableCell>
                                      <TableCell>{record.balaPortatil}</TableCell>
                                      <TableCell>{record.observaciones || '-'}</TableCell>
                                      <TableCell className="text-right">
                                        <Button variant="ghost" size="icon" onClick={() => handleRemoveRecord(record.id)}>
                                          <Trash2 className="h-4 w-4 text-destructive" />
                                        </Button>
                                      </TableCell>
                                  </TableRow>
                              ))}
                          </TableBody>
                      </Table>
                  </div>
              </CardContent>
          </Card>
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
