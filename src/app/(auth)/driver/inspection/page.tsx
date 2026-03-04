'use client';

import { useState, useEffect } from 'react';
import * as ExcelJS from 'exceljs';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Download, Upload, Save } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { inspectionSections } from '@/lib/driver-inspection-data';
import { headerMapping, dayColumns, itemRowMapping, observationsMapping, signaturesMapping } from '@/lib/driver-inspection-mapping';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { useFirestore } from '@/firebase';
import { doc, getDoc, serverTimestamp } from 'firebase/firestore';
import { setDocumentNonBlocking } from '@/firebase/non-blocking-updates';


type Status = 'VIGENTE' | 'NO VIGENTE' | null;
type InspectionValue = 'B' | 'R' | 'M';

interface HeaderData {
  placa: string;
  marca: string;
  linea: string;
  modelo: string;
  cilindraje: string;
  servicio: string;
  claseVehiculo: string;
  combustible: string;
  tipoCarroceria: string;
  tarjetaPropiedad: string;
  nombreConductor: string;
  identificacionConductor: string;
  mes: string;
  ano: string;
  sds: string;
  codInt: string;
  traccion: '4x4' | '4x2' | '';
  tipoAmbulancia: 'TAB' | 'TAM' | 'TAM-N' | '';
  kmInicialMes: string;
  aseguradora: string;
  vencimientoSoat: string;
  vencimientoTecno: string;
  cda: string;
}

interface InspectionValues {
  [itemId: string]: InspectionValue | '';
}

interface Observation {
  date: string;
  text: string;
}

const InspectionRadioGroup = ({ label, value, onChange }: { label: string, value: string, onChange: (value: string) => void }) => {
  const id = label.toLowerCase().replace(/[^a-z0-9]/g, '-');
  return (
    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between rounded-lg border p-3 gap-4">
      <Label htmlFor={id} className="text-sm font-medium flex-1 pr-4 normal-case leading-tight">
        {label}
      </Label>
      <RadioGroup id={id} className="flex gap-4 items-center" value={value} onValueChange={onChange}>
        <div className="flex items-center space-x-2">
          <RadioGroupItem value="B" id={`${id}-b`} />
          <Label htmlFor={`${id}-b`} className="font-normal text-sm">B</Label>
        </div>
        <div className="flex items-center space-x-2">
          <RadioGroupItem value="R" id={`${id}-r`} />
          <Label htmlFor={`${id}-r`} className="font-normal text-sm">R</Label>
        </div>
        <div className="flex items-center space-x-2">
          <RadioGroupItem value="M" id={`${id}-m`} />
          <Label htmlFor={`${id}-m`} className="font-normal text-sm">M</Label>
        </div>
      </RadioGroup>
    </div>
  );
};

const PhotoUploadSlot = ({ id }: { id: number }) => (
  <div className="aspect-square w-full">
    <Label
      htmlFor={`file-upload-${id}`}
      className="flex h-full w-full cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed border-input bg-card hover:bg-muted"
    >
      <Upload className="h-8 w-8 text-muted-foreground" />
      <span className="mt-2 text-xs text-muted-foreground text-center">SUBIR FOTO</span>
      <Input id={`file-upload-${id}`} type="file" className="sr-only" accept="image/*" />
    </Label>
  </div>
);

export default function InspectionPage() {
  const { toast } = useToast();
  const { userProfile } = useAuth();
  const firestore = useFirestore();

  const [headerData, setHeaderData] = useState<HeaderData>({
    placa: '', marca: '', linea: '', modelo: '', cilindraje: '', servicio: '', claseVehiculo: '', combustible: '',
    tipoCarroceria: '', tarjetaPropiedad: '', nombreConductor: '', identificacionConductor: '', mes: '', ano: '',
    sds: '', codInt: '', traccion: '', tipoAmbulancia: '', kmInicialMes: '', aseguradora: '', vencimientoSoat: '',
    vencimientoTecno: '', cda: ''
  });

  const [inspectionValues, setInspectionValues] = useState<InspectionValues>({});
  const [kmInicioTurno, setKmInicioTurno] = useState('');
  const [observations, setObservations] = useState<Observation[]>([
    { date: '', text: '' }, { date: '', text: '' }, { date: '', text: '' }, { date: '', text: '' }
  ]);

  const [soatStatus, setSoatStatus] = useState<Status>(null);
  const [tecnomecanicaStatus, setTecnomecanicaStatus] = useState<Status>(null);

  useEffect(() => {
    if (userProfile) {
      const vehicle = { type: userProfile.placa ? 'TAB' : '', plate: userProfile.placa || '' }; 
      setHeaderData(prev => ({
        ...prev,
        nombreConductor: `${userProfile.firstName} ${userProfile.lastName}`,
        identificacionConductor: `${userProfile.docType || 'C.C.'} ${userProfile.docNumber || ''}`,
        sds: userProfile.codSds || '',
        codInt: userProfile.codInt || '',
        placa: vehicle?.plate || '',
        tipoAmbulancia: 'TAB',
        mes: (new Date().getMonth() + 1).toString(),
        ano: new Date().getFullYear().toString(),
      }));
    }
  }, [userProfile]);

  const handleHeaderChange = (field: keyof HeaderData, value: string) => {
    setHeaderData(prev => ({ ...prev, [field]: value }));
  };

  const handleInspectionChange = (itemId: string, value: InspectionValue) => {
    setInspectionValues(prev => ({ ...prev, [itemId]: value }));
  };

  const handleObservationChange = (index: number, field: 'date' | 'text', value: string) => {
    const newObservations = [...observations];
    newObservations[index][field] = value;
    setObservations(newObservations);
  };

  const checkDateStatus = (dateString: string): Status => {
    if (!dateString) return null;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const expirationDate = new Date(dateString);
    return expirationDate >= today ? 'VIGENTE' : 'NO VIGENTE';
  };

  useEffect(() => {
    setSoatStatus(checkDateStatus(headerData.vencimientoSoat));
  }, [headerData.vencimientoSoat]);

  useEffect(() => {
    setTecnomecanicaStatus(checkDateStatus(headerData.vencimientoTecno));
  }, [headerData.vencimientoTecno]);

  const handleSaveInspection = () => {
    if (!userProfile || !firestore || !headerData.placa) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Faltan datos de usuario, placa o base de datos para guardar.',
      });
      return;
    }

    const inspectionDate = new Date().toISOString().split('T')[0];
    const docId = `${headerData.placa}_${inspectionDate}`;

    const inspectionData = {
      headerData,
      driverId: userProfile.id,
      vehiclePlate: headerData.placa,
      inspectionTimestamp: serverTimestamp(),
      values: inspectionValues,
      kmInicioTurno,
      observations,
      updatedAt: serverTimestamp(),
    };

    const docRef = doc(firestore, 'daily_vehicle_inspections', docId);

    setDocumentNonBlocking(docRef, inspectionData, { merge: true });

    toast({
      title: 'Inspección Guardada',
      description: 'La inspección ha sido enviada a la base de datos.',
    });
  };

  const handleExport = async () => {
    if (!firestore || !headerData.placa) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Faltan datos de placa o base de datos para exportar.',
      });
      return;
    }

    const inspectionDate = new Date().toISOString().split('T')[0];
    const docId = `${headerData.placa}_${inspectionDate}`;
    const docRef = doc(firestore, 'daily_vehicle_inspections', docId);

    try {
      const docSnap = await getDoc(docRef);

      if (!docSnap.exists()) {
        toast({
          variant: 'destructive',
          title: 'Inspección no encontrada',
          description: 'Por favor, guarde la inspección antes de exportarla. Haga clic en "Enviar Inspección".',
        });
        return;
      }
      
      const savedData = docSnap.data();

      const dataHeader = savedData.headerData as HeaderData;
      const dataValues = savedData.values as InspectionValues;
      const dataKm = savedData.kmInicioTurno as string;
      const dataObs = savedData.observations as Observation[];


      const response = await fetch('/templates/INVENTARIO.CONDUCTORES.xlsx');
      if (!response.ok) throw new Error('Plantilla no encontrada');
      const arrayBuffer = await response.arrayBuffer();
      const workbook = new ExcelJS.Workbook();
      await workbook.xlsx.load(arrayBuffer);
      const worksheet = workbook.worksheets[0];

      Object.entries(headerMapping.static).forEach(([key, cell]) => {
        worksheet.getCell(cell).value = dataHeader[key as keyof HeaderData];
      });
      if (dataHeader.vencimientoSoat) worksheet.getCell(headerMapping.static.vencimientoSoat).value = new Date(dataHeader.vencimientoSoat);
      if (dataHeader.vencimientoTecno) worksheet.getCell(headerMapping.static.vencimientoTecno).value = new Date(dataHeader.vencimientoTecno);
      if (dataHeader.traccion) worksheet.getCell(headerMapping.traccion[dataHeader.traccion]).value = 'X';
      if (dataHeader.tipoAmbulancia) worksheet.getCell(headerMapping.tipoAmbulancia[dataHeader.tipoAmbulancia]).value = 'X';

      const day = new Date().getDate();
      const column = dayColumns[day as keyof typeof dayColumns];

      if (column) {
        Object.entries(dataValues).forEach(([itemId, value]) => {
          const row = itemRowMapping[itemId as keyof typeof itemRowMapping];
          if (row && value) {
            worksheet.getCell(`${column}${row}`).value = value;
          }
        });
        const kmRow = itemRowMapping['kilometraje_inicio_turno'];
        if (kmRow) worksheet.getCell(`${column}${kmRow}`).value = Number(dataKm) || null;
      }
      
      dataObs.forEach((obs, index) => {
        if (obs.text) {
          worksheet.getCell(observationsMapping[index].fecha).value = obs.date ? new Date(obs.date) : null;
          worksheet.getCell(observationsMapping[index].texto).value = obs.text;
        }
      });
      
      const adminName = 'ADMINISTRADOR'; 
      worksheet.getCell(signaturesMapping.conductor).value = dataHeader.nombreConductor ? `FIRMADO: ${dataHeader.nombreConductor} - ${dataHeader.identificacionConductor}`: '';
      worksheet.getCell(signaturesMapping.administrador).value = `FIRMADO: ${adminName}`;


      const buffer = await workbook.xlsx.writeBuffer();
      const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `INVENTARIO_CONDUCTOR_${dataHeader.placa}_${new Date().toISOString().split('T')[0]}.xlsx`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      a.remove();

      toast({ title: 'Exportación Exitosa', description: 'El reporte de inspección ha sido generado desde la base de datos.' });
    } catch (error) {
      console.error(error);
      toast({ variant: 'destructive', title: 'Error de Exportación', description: (error as Error).message });
    }
  };


  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold font-headline">Inspección Preoperacional de Vehículo</h1>
          <p className="text-muted-foreground">Complete todos los apartados de la inspección.</p>
        </div>
        <Button onClick={handleExport}><Download className="mr-2 h-4 w-4" />Exportar Inspección</Button>
      </div>


      <Tabs defaultValue="info" className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="info">INFORMACIÓN GENERAL</TabsTrigger>
          <TabsTrigger value="inspection">INSPECCIÓN</TabsTrigger>
          <TabsTrigger value="observations">OBSERVACIONES Y FOTOS</TabsTrigger>
        </TabsList>
        
        <TabsContent value="info">
          <Card className="mt-4">
            <CardHeader><CardTitle>Encabezado</CardTitle></CardHeader>
            <CardContent className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              <div className="space-y-2"><Label>PLACA</Label><Input value={headerData.placa} onChange={e => handleHeaderChange('placa', e.target.value)} /></div>
              <div className="space-y-2"><Label>MARCA</Label><Input value={headerData.marca} onChange={e => handleHeaderChange('marca', e.target.value)} /></div>
              <div className="space-y-2"><Label>LINEA</Label><Input value={headerData.linea} onChange={e => handleHeaderChange('linea', e.target.value)} /></div>
              <div className="space-y-2"><Label>MODELO</Label><Input value={headerData.modelo} onChange={e => handleHeaderChange('modelo', e.target.value)} /></div>
              <div className="space-y-2"><Label>CILINDRAJE</Label><Input value={headerData.cilindraje} onChange={e => handleHeaderChange('cilindraje', e.target.value)} /></div>
              <div className="space-y-2"><Label>SERVICIO</Label><Input value={headerData.servicio} onChange={e => handleHeaderChange('servicio', e.target.value)} /></div>
              <div className="space-y-2"><Label>CLASE VEHICULO</Label><Input value={headerData.claseVehiculo} onChange={e => handleHeaderChange('claseVehiculo', e.target.value)} /></div>
              <div className="space-y-2"><Label>COMBUSTIBLE</Label><Input value={headerData.combustible} onChange={e => handleHeaderChange('combustible', e.target.value)} /></div>
              <div className="space-y-2"><Label>TIPO CARROCERIA</Label><Input value={headerData.tipoCarroceria} onChange={e => handleHeaderChange('tipoCarroceria', e.target.value)} /></div>
              <div className="space-y-2"><Label>NÚMERO DE TARJETA DE PROPIEDAD</Label><Input value={headerData.tarjetaPropiedad} onChange={e => handleHeaderChange('tarjetaPropiedad', e.target.value)} /></div>
              <div className="space-y-2"><Label>NOMBRE CONDUCTOR</Label><Input value={headerData.nombreConductor} readOnly /></div>
              <div className="space-y-2"><Label>TIPO Y NÚMERO DE IDENTIFICACIÓN CONDUCTOR</Label><Input value={headerData.identificacionConductor} readOnly /></div>
              <div className="space-y-2"><Label>MES</Label><Input value={headerData.mes} onChange={e => handleHeaderChange('mes', e.target.value)} /></div>
              <div className="space-y-2"><Label>AÑO</Label><Input value={headerData.ano} onChange={e => handleHeaderChange('ano', e.target.value)} /></div>
              <div className="space-y-2"><Label>SDS</Label><Input value={headerData.sds} readOnly /></div>
              <div className="space-y-2"><Label>COD INT.</Label><Input value={headerData.codInt} readOnly /></div>
              <div className="space-y-2"><Label>TRACCIÓN DEL VEHÍCULO</Label>
                <Select value={headerData.traccion} onValueChange={v => handleHeaderChange('traccion', v as any)}><SelectTrigger><SelectValue placeholder="SELECCIONE..." /></SelectTrigger><SelectContent><SelectItem value="4x4">4X4</SelectItem><SelectItem value="4x2">4X2</SelectItem></SelectContent></Select>
              </div>
              <div className="space-y-2"><Label>TIPO AMBULANCIA</Label>
                <Select value={headerData.tipoAmbulancia} onValueChange={v => handleHeaderChange('tipoAmbulancia', v as any)}><SelectTrigger><SelectValue placeholder="SELECCIONE..." /></SelectTrigger><SelectContent><SelectItem value="TAB">TAB</SelectItem><SelectItem value="TAM">TAM</SelectItem><SelectItem value="TAM-N">TAM-N</SelectItem></SelectContent></Select>
              </div>
              <div className="space-y-2"><Label>KILOMETRAJE INICIAL MES</Label><Input type="number" value={headerData.kmInicialMes} onChange={e => handleHeaderChange('kmInicialMes', e.target.value)} /></div>
              <div className="space-y-2"><Label>ASEGURADORA</Label><Input value={headerData.aseguradora} onChange={e => handleHeaderChange('aseguradora', e.target.value)} /></div>
              <div className="space-y-2">
                <Label>FECHA DE VENCIMIENTO SOAT</Label>
                <div className="flex items-center gap-2">
                   <Input type="date" value={headerData.vencimientoSoat} onChange={e => handleHeaderChange('vencimientoSoat', e.target.value)} />
                   {soatStatus && (<Badge variant={soatStatus === 'VIGENTE' ? 'success' : 'destructive'}>{soatStatus}</Badge>)}
                </div>
              </div>
              <div className="space-y-2">
                <Label>FECHA DE VENCIMIENTO TECNOMECANICA</Label>
                <div className="flex items-center gap-2">
                  <Input type="date" value={headerData.vencimientoTecno} onChange={e => handleHeaderChange('vencimientoTecno', e.target.value)} />
                  {tecnomecanicaStatus && (<Badge variant={tecnomecanicaStatus === 'VIGENTE' ? 'success' : 'destructive'}>{tecnomecanicaStatus}</Badge>)}
                </div>
              </div>
              <div className="space-y-2"><Label>CDA</Label><Input value={headerData.cda} onChange={e => handleHeaderChange('cda', e.target.value)} /></div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="inspection">
          <Card className="mt-4">
            <CardHeader>
              <CardTitle>Lista de Verificación</CardTitle>
              <p className="text-sm text-muted-foreground">Marque B (Bueno), R (Regular) o M (Malo) para cada ítem.</p>
            </CardHeader>
            <CardContent>
              <Accordion type="single" collapsible className="w-full" defaultValue={inspectionSections[0].title}>
                {inspectionSections.map((section) => (
                  <AccordionItem value={section.title} key={section.title}>
                    <AccordionTrigger>{section.title}</AccordionTrigger>
                    <AccordionContent className="space-y-3">
                      {section.items.map((item) => (
                        <InspectionRadioGroup 
                          key={item.id} 
                          label={item.label}
                          value={inspectionValues[item.id] || ''}
                          onChange={(value) => handleInspectionChange(item.id, value as InspectionValue)}
                        />
                      ))}
                    </AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
              <div className="mt-6 space-y-2">
                <Label>KILOMETRAJE DE INCIO DE TURNO</Label>
                <Input type="number" value={kmInicioTurno} onChange={e => setKmInicioTurno(e.target.value)} />
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="observations">
          <Card className="mt-4">
            <CardHeader><CardTitle>Observaciones y Evidencia Fotográfica</CardTitle></CardHeader>
            <CardContent className="space-y-6">
              <div>
                <Label>OBSERVACIONES (MÁXIMO 4)</Label>
                <div className="space-y-4 mt-2">
                  {observations.map((obs, index) => (
                    <div key={index} className="grid grid-cols-1 sm:grid-cols-4 gap-2 items-center">
                       <Label htmlFor={`obs-date-${index}`} className="sm:text-right">Fecha {index + 1}</Label>
                       <Input id={`obs-date-${index}`} type="date" value={obs.date} onChange={e => handleObservationChange(index, 'date', e.target.value)} />
                       <Textarea id={`obs-text-${index}`} placeholder={`Observación ${index + 1}...`} value={obs.text} onChange={e => handleObservationChange(index, 'text', e.target.value)} className="sm:col-span-2 normal-case" rows={1} />
                    </div>
                  ))}
                </div>
              </div>
              <div>
                <Label>FOTOS (MÁXIMO 6)</Label>
                <div className="mt-2 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
                   {[...Array(6)].map((_, i) => <PhotoUploadSlot key={i} id={i + 1} />)}
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
      <div className="flex justify-end mt-6">
        <Button type="button" size="lg" onClick={handleSaveInspection}>
          <Save className="mr-2 h-4 w-4" />
          Enviar Inspección
        </Button>
      </div>
    </div>
  );
}
