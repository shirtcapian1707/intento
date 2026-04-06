'use client';

import { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import { doc, getDoc, collection } from 'firebase/firestore';
import { Loader2 } from 'lucide-react';
import type { Vehicle, SupplyItem } from '@/lib/types';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';


interface ReportPreviewDialogProps {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  config: {
    vehicle: Vehicle;
    format: { id: string; name: string };
    date: Date;
  } | null;
}

const reportCollectionMap: { [key: string]: string } = {
  'inspection': 'monthly_driver_inspections',
  'daily_control': 'monthly_inventory_snapshots',
  'aseo': 'monthly_cleaning_reports',
  'biomedical': 'monthly_biomedical_reports',
  'oxygen': 'monthly_oxygen_reports',
  'temperature': 'monthly_temperature_reports',
  'waste': 'monthly_waste_reports',
};

// Simplified renderer for preview data
const PreviewRenderer = ({ data, formatId, date }: { data: any, formatId: string, date: Date }) => {
    const firestore = useFirestore();
    const day = date.getDate();
    const dayEntry = data.dailyEntries?.[day];
    
    const { data: supplyItems } = useCollection<SupplyItem>(useMemoFirebase(() => firestore ? collection(firestore, 'supply_items') : null, [firestore]));
    const supplyItemMap = new Map(supplyItems?.map(i => [i.id, i.name]));

    if (!dayEntry) {
        return <p className="text-muted-foreground text-center py-8">No hay datos para el día seleccionado.</p>;
    }
    
    switch(formatId) {
        case 'inspection':
            return (
                <div className="space-y-4">
                    <Card>
                        <CardHeader><CardTitle className="text-base">Información General</CardTitle></CardHeader>
                        <CardContent className="text-sm space-y-1">
                            <p><strong>Kilometraje:</strong> {dayEntry.km || 'N/A'}</p>
                            <p><strong>Observación:</strong> {dayEntry.observation || 'Ninguna'}</p>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardHeader><CardTitle className="text-base">Valores de Inspección (B/R/M)</CardTitle></CardHeader>
                        <CardContent className="max-h-60 overflow-y-auto">
                            <Table><TableBody>
                                {Object.entries(dayEntry.values).map(([key, value]) => (
                                    <TableRow key={key}><TableCell className="text-muted-foreground capitalize">{key.replace(/_/g, ' ')}</TableCell><TableCell className="font-bold text-right">{value as string}</TableCell></TableRow>
                                ))}
                            </TableBody></Table>
                        </CardContent>
                    </Card>
                </div>
            );
        case 'aseo':
             return (
                <Card>
                    <CardContent className="pt-6 text-sm space-y-3">
                        <p><strong>Fecha Programada:</strong> {dayEntry.fechaProgramada || 'N/A'}</p>
                        <p><strong>Fecha Ejecución:</strong> {dayEntry.fechaEjecucion || 'N/A'}</p>
                        <p className="font-semibold pt-2">Tareas Realizadas:</p>
                         <ul className="list-disc list-inside text-muted-foreground">
                            {Object.entries(dayEntry.tasks || {}).filter(([,checked]) => checked).map(([task]) => (
                                <li key={task} className="capitalize">{task}</li>
                            ))}
                        </ul>
                        <p className="font-semibold pt-2">Observaciones:</p>
                        <p className="text-muted-foreground whitespace-pre-wrap">{dayEntry.observaciones || 'Ninguna'}</p>
                    </CardContent>
                </Card>
             );
        case 'oxygen':
            return (
                <Card><CardContent className="pt-6">
                    <Table>
                        <TableHeader><TableRow><TableHead>Hora</TableHead><TableHead>B. Central (PSI)</TableHead><TableHead>B. Portátil (PSI)</TableHead><TableHead>Observaciones</TableHead></TableRow></TableHeader>
                        <TableBody>
                            {dayEntry.map((record: any, index: number) => (
                                <TableRow key={record.id || index}><TableCell>{new Date(record.timestamp?.toDate() || Date.now()).toLocaleTimeString()}</TableCell><TableCell>{record.balaCentral}</TableCell><TableCell>{record.balaPortatil}</TableCell><TableCell>{record.observaciones}</TableCell></TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </CardContent></Card>
            );
        case 'temperature':
            return(
                <div className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <Card><CardHeader><CardTitle className="text-base">Lectura AM</CardTitle></CardHeader><CardContent className="text-sm space-y-1"><p><strong>Temp:</strong> {dayEntry.am?.temp || 'N/A'} °C</p><p><strong>Hum:</strong> {dayEntry.am?.hum || 'N/A'} %</p><p><strong>Hora:</strong> {dayEntry.am?.time || 'N/A'}</p></CardContent></Card>
                        <Card><CardHeader><CardTitle className="text-base">Lectura PM</CardTitle></CardHeader><CardContent className="text-sm space-y-1"><p><strong>Temp:</strong> {dayEntry.pm?.temp || 'N/A'} °C</p><p><strong>Hum:</strong> {dayEntry.pm?.hum || 'N/A'} %</p><p><strong>Hora:</strong> {dayEntry.pm?.time || 'N/A'}</p></CardContent></Card>
                    </div>
                     <Card><CardHeader><CardTitle className="text-base">Observaciones</CardTitle></CardHeader><CardContent className="text-sm"><p className="whitespace-pre-wrap">{dayEntry.observations || 'Ninguna'}</p></CardContent></Card>
                </div>
            );
        case 'waste':
            return (
                <Card><CardContent className="pt-6">
                    <Table>
                        <TableHeader><TableRow><TableHead>Tipo de Residuo</TableHead><TableHead className="text-right">Cantidad (KG)</TableHead></TableRow></TableHeader>
                        <TableBody>
                            {Object.entries(dayEntry.values).map(([key, value]) => (
                                <TableRow key={key}><TableCell className="text-muted-foreground capitalize">{key}</TableCell><TableCell className="text-right font-mono">{value as string}</TableCell></TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </CardContent></Card>
            );
        case 'daily_control':
            return (
                 <Card>
                    <CardHeader><CardTitle className="text-base">Inventario del Día</CardTitle></CardHeader>
                    <CardContent className="max-h-80 overflow-y-auto">
                        <Table>
                            <TableHeader><TableRow><TableHead>Insumo</TableHead><TableHead className="text-right">Stock</TableHead></TableRow></TableHeader>
                           <TableBody>
                                {Object.entries(dayEntry.items).map(([itemId, stock]) => (
                                    <TableRow key={itemId}><TableCell className="text-muted-foreground">{supplyItemMap.get(itemId) || itemId}</TableCell><TableCell className="text-right font-mono">{stock as number}</TableCell></TableRow>
                                ))}
                           </TableBody>
                        </Table>
                    </CardContent>
                </Card>
            );
         case 'biomedical':
             return (
                 <div className="space-y-4">
                     <Card>
                         <CardHeader><CardTitle className="text-base">Observaciones Generales</CardTitle></CardHeader>
                         <CardContent><p className="text-sm text-muted-foreground">{dayEntry.observations || 'Ninguna.'}</p></CardContent>
                     </Card>
                      <Card>
                         <CardHeader><CardTitle className="text-base">Checklist Diario</CardTitle></CardHeader>
                         <CardContent className="max-h-80 overflow-y-auto">
                             <Table>
                                 <TableBody>
                                     {Object.entries(dayEntry.checklistValues).map(([equipId, checks]) => (
                                        Object.entries(checks as object).map(([checkId, value]) => (
                                            <TableRow key={`${equipId}-${checkId}`}>
                                                <TableCell className="text-muted-foreground capitalize">{equipId.replace(/-/g, ' ')}: <span className="text-foreground/80">{checkId.replace(/-/g, ' ')}</span></TableCell>
                                                <TableCell className="font-bold text-right">{value}
                                                </TableCell>
                                            </TableRow>
                                        ))
                                     ))}
                                 </TableBody>
                             </Table>
                         </CardContent>
                     </Card>
                 </div>
             )
        default:
            return (
                <pre className="mt-2 w-full rounded-md bg-slate-950 p-4 text-white font-mono text-xs max-h-96 overflow-y-auto">
                    {JSON.stringify(dayEntry, null, 2)}
                </pre>
            );
    }
}

export function ReportPreviewDialog({ isOpen, onOpenChange, config }: ReportPreviewDialogProps) {
  const firestore = useFirestore();
  const [data, setData] = useState<any | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      if (!isOpen || !config || !firestore) {
        setData(null);
        return;
      }
      
      setIsLoading(true);
      const { vehicle, format, date } = config;
      const collectionName = reportCollectionMap[format.id];
      if (!collectionName) {
        console.error(`No collection mapping found for format id: ${format.id}`);
        setData({ error: `Formato de reporte no válido: ${format.name}` });
        setIsLoading(false);
        return;
      }

      const monthId = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      const docId = `${vehicle.licensePlate}_${monthId}`;

      try {
        const docRef = doc(firestore, collectionName, docId);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          setData(docSnap.data());
        } else {
          setData({ error: 'No se encontró el documento del reporte para este mes.' });
        }
      } catch (error) {
        console.error('Error fetching report preview:', error);
        setData({ error: 'No se pudo cargar la previsualización.' });
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, [isOpen, config, firestore]);

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>Previsualización de Reporte</DialogTitle>
          {config && (
            <DialogDescription>
              {`Mostrando datos para "${config.format.name}" de la móvil ${config.vehicle.cardIdentifier} del día ${format(config.date, "d 'de' MMMM, yyyy", { locale: es })}.`}
            </DialogDescription>
          )}
        </DialogHeader>
        <div className="py-4">
          {isLoading ? (
            <div className="flex justify-center items-center h-40">
              <Loader2 className="h-8 w-8 animate-spin" />
            </div>
          ) : data && !data.error ? (
            <PreviewRenderer data={data} formatId={config?.format.id || ''} date={config?.date || new Date()} />
          ) : (
            <p className="text-destructive text-center py-8">{data?.error || 'No se pudieron cargar los datos.'}</p>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
