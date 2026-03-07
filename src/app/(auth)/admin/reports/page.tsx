'use client';
import { useState } from 'react';
import { useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import { collection } from 'firebase/firestore';
import type { Vehicle } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { FileDown } from 'lucide-react';
import { ReportDialog } from '@/components/admin/ReportDialog';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

export default function ReportsPage() {
  const firestore = useFirestore();
  const [isReportDialogOpen, setIsReportDialogOpen] = useState(false);

  const vehiclesQuery = useMemoFirebase(() => {
    if (!firestore) return null;
    return collection(firestore, 'vehicles');
  }, [firestore]);
  const { data: vehicles, isLoading: isLoadingVehicles } = useCollection<Vehicle>(vehiclesQuery);

  return (
    <div className="flex flex-col gap-6">
       <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
         <div>
          <h1 className="text-2xl font-bold font-headline">Generador de Reportes</h1>
          <p className="text-muted-foreground">Descargue los formatos mensuales para cualquier móvil del sistema.</p>
        </div>
      </div>
      <Card>
        <CardHeader>
            <CardTitle>Generar un Nuevo Reporte</CardTitle>
            <CardDescription>Seleccione los parámetros para generar y descargar un reporte en formato Excel.</CardDescription>
        </CardHeader>
        <CardContent>
            <p className="text-sm text-muted-foreground">Utilice el siguiente botón para abrir el diálogo de generación de reportes. Podrá seleccionar la móvil, el formato y el mes deseado.</p>
        </CardContent>
        <CardContent>
             <Button onClick={() => setIsReportDialogOpen(true)}>
                <FileDown className="mr-2 h-4 w-4" />
                Generar Reporte
            </Button>
        </CardContent>
      </Card>
      
      <ReportDialog 
        isOpen={isReportDialogOpen} 
        onOpenChange={setIsReportDialogOpen} 
        vehicles={vehicles || []}
      />
    </div>
  );
}
