'use client';

import { useState, useMemo, useEffect } from 'react';
import * as ExcelJS from 'exceljs';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { Download, Save, Loader2, PlusCircle, Trash2 } from 'lucide-react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useFirestore } from '@/firebase';
import { doc, getDoc, setDoc, serverTimestamp, Timestamp } from 'firebase/firestore';


interface OxygenRecord {
  id: string;
  balaPortatil: string;
  balaCentral: string;
  observaciones: string;
  timestamp: Timestamp;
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
  const [balaPortatil, setBalaPortatil] = useState('');
  const [balaCentral, setBalaCentral] = useState('');
  const [observaciones, setObservaciones] = useState('');
  const [todayRecords, setTodayRecords] = useState<OxygenRecord[]>([]);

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
      type: userProfile?.placa?.startsWith('TAM') ? 'TAM' : 'BÁSICA',
      plate: userProfile?.placa || '',
  }), [userProfile]);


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

      if (docSnap.exists()) {
        const data = docSnap.data() as MonthlyOxygenDoc;
        const records = data.dailyEntries?.[currentDay] || [];
        setTodayRecords(records.map(r => ({...r, timestamp: (r.timestamp as any)?.toDate() || new Date()})));
      }
      setIsLoading(false);
    }
    fetchDailyData();
  }, [firestore, assignedVehicle.plate, currentDay, currentMonthId]);


  const handleAddRecord = () => {
    if (!balaPortatil || !balaCentral) {
      toast({ variant: "destructive", title: "Campos Incompletos", description: "Ingrese los valores de presión." });
      return;
    }
    if (!userProfile) return;

    const newRecord: OxygenRecord = {
        id: `record_${Date.now()}`,
        balaPortatil,
        balaCentral,
        observaciones,
        timestamp: new Date() as any, // Will be converted by Firestore
        responsable: `${userProfile.firstName} ${userProfile.lastName}`
    };

    setTodayRecords(prev => [...prev, newRecord]);
    setBalaPortatil('');
    setBalaCentral('');
    setObservaciones('');
    toast({ title: "Registro Añadido", description: "El registro se ha añadido. Guarde para confirmar." });
  };
  
  const handleRemoveRecord = (id: string) => {
    setTodayRecords(prev => prev.filter(r => r.id !== id));
  };
  
  const handleSave = async () => {
    if (!firestore || !userProfile || !assignedVehicle.plate) {
      toast({ variant: 'destructive', title: 'Error', description: 'Faltan datos de usuario o vehículo.' });
      return;
    }
    setIsSaving(true);
    const docId = getDocId(assignedVehicle.plate);
    if (!docId) {
        setIsSaving(false);
        return;
    }
    const docRef = doc(firestore, 'monthly_oxygen_reports', docId);
    
    try {
      const docSnap = await getDoc(docRef);
      const existingData = docSnap.exists() ? docSnap.data() as MonthlyOxygenDoc : null;
      
      const firestoreRecords = todayRecords.map(r => ({...r, timestamp: serverTimestamp()}));

      const dataToSave: Partial<MonthlyOxygenDoc> = {
        id: docId,
        vehiclePlate: assignedVehicle.plate,
        monthId: currentMonthId,
        auxiliaryId: userProfile.id,
        updatedAt: serverTimestamp(),
        dailyEntries: {
          ...(existingData?.dailyEntries || {}),
          [currentDay]: firestoreRecords
        }
      };

      if (!existingData) {
        dataToSave.createdAt = serverTimestamp();
        dataToSave.headerData = { vehicleType: assignedVehicle.type, vehiclePlate: assignedVehicle.plate, sds: userProfile.codSds };
      }

      await setDoc(docRef, dataToSave, { merge: true });
      toast({ title: 'Registros Guardados', description: 'Los registros de oxígeno del día han sido guardados.' });
    } catch(error) {
      console.error("Error saving oxygen records:", error);
      toast({ variant: 'destructive', title: 'Error al Guardar' });
    } finally {
      setIsSaving(false);
    }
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

      // Fill header
      worksheet.getCell('C8').value = monthlyData.headerData?.vehicleType || assignedVehicle.type;
      worksheet.getCell('E8').value = monthlyData.headerData?.vehiclePlate || assignedVehicle.plate;
      worksheet.getCell('G8').value = monthlyData.headerData?.sds || userProfile.codSds;
      
      // Clear existing rows
       for (let i = worksheet.rowCount; i >= 11; i--) {
        worksheet.spliceRows(i, 1);
      }

      const allRecords: (OxygenRecord & {day: number})[] = [];
      Object.entries(monthlyData.dailyEntries).forEach(([day, records]) => {
          records.forEach(r => allRecords.push({ ...r, day: parseInt(day) }));
      });
      allRecords.sort((a,b) => (a.timestamp as any).toDate() - (b.timestamp as any).toDate());

      allRecords.forEach((record, index) => {
          const row = 11 + index;
          const recordDate = (record.timestamp as any)?.toDate() || new Date();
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
      a.download = `Control_Oxigeno_${assignedVehicle.plate}_${currentMonthId}.xlsx`;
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

  if (isLoading) {
    return (
      <div className="flex h-full w-full items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin" />
        <p className="ml-4 text-muted-foreground">Cargando datos de oxígeno...</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold font-headline">Control de Oxígeno</h1>
          <p className="text-muted-foreground">Registre la presión en PSI de las balas de oxígeno a lo largo del día.</p>
        </div>
        <Button onClick={handleExport} disabled={isExporting}>
          {isExporting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Download className="mr-2 h-4 w-4" />}
          Exportar Reporte Mensual
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Añadir Nuevo Registro para Hoy</CardTitle>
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
            <Textarea id="observaciones" placeholder="Añada cualquier observación relevante..." rows={2} className="normal-case" value={observaciones} onChange={e => setObservaciones(e.target.value)} />
          </div>
        </CardContent>
        <CardFooter>
            <Button onClick={handleAddRecord}>
                <PlusCircle className="mr-2 h-4 w-4" />
                Añadir Registro
            </Button>
        </CardFooter>
      </Card>

      {todayRecords.length > 0 && (
          <Card>
              <CardHeader>
                  <CardTitle>Registros de Hoy</CardTitle>
                  <CardDescription>{`Hay ${todayRecords.length} registro(s) para hoy. Presione 'Guardar' para confirmarlos.`}</CardDescription>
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
                              {todayRecords.map((record) => (
                                  <TableRow key={record.id}>
                                      <TableCell>{new Date(record.timestamp as any).toLocaleTimeString()}</TableCell>
                                      <TableCell>{record.balaCentral}</TableCell>
                                      <TableCell>{record.balaPortatil}</TableCell>
                                      <TableCell className="normal-case">{record.observaciones || '-'}</TableCell>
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
      
      <div className="flex justify-end mt-2">
        <Button size="lg" onClick={handleSave} disabled={isSaving || todayRecords.length === 0}>
           {isSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
            Guardar Registros del Día
        </Button>
      </div>
    </div>
  );
}
