'use client';
import { useState, useMemo } from 'react';
import { useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import { collection, query, where } from 'firebase/firestore';
import type { Vehicle } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { FileDown, Calendar as CalendarIcon, CheckCircle, XCircle, Loader2, Camera, Eye } from 'lucide-react';
import { ReportDialog } from '@/components/admin/ReportDialog';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';
import { InspectionPhotoViewer } from '@/components/admin/InspectionPhotoViewer';
import { ReportPreviewDialog } from '@/components/admin/ReportPreviewDialog';

// Define the reports to track
const reportFormats = [
  { id: 'inspection', name: 'Inspección Preoperacional', collection: 'monthly_driver_inspections' },
  { id: 'daily_control', name: 'Inventario Diario', collection: 'monthly_inventory_snapshots' },
  { id: 'aseo', name: 'Aseo y Desinfección', collection: 'monthly_cleaning_reports' },
  { id: 'biomedical', name: 'Equipos Biomédicos', collection: 'monthly_biomedical_reports' },
  { id: 'oxygen', name: 'Niveles de Oxígeno', collection: 'monthly_oxygen_reports' },
  { id: 'temperature', name: 'Control de Temperatura', collection: 'monthly_temperature_reports' },
  { id: 'waste', name: 'Gestión de Residuos (RH1)', collection: 'monthly_waste_reports' },
];


export default function ReportsPage() {
  const firestore = useFirestore();
  const [isReportDialogOpen, setIsReportDialogOpen] = useState(false);
  const [selectedDate, setSelectedDate] = useState(new Date());

  const [isPhotoViewerOpen, setIsPhotoViewerOpen] = useState(false);
  const [selectedImages, setSelectedImages] = useState<(string | null)[]>([]);
  const [selectedVehicleIdentifier, setSelectedVehicleIdentifier] = useState('');
  const { toast } = useToast();

  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [previewConfig, setPreviewConfig] = useState<{ vehicle: Vehicle; format: {id: string, name: string}; date: Date } | null>(null);

  const vehiclesQuery = useMemoFirebase(() => {
    if (!firestore) return null;
    return collection(firestore, 'vehicles');
  }, [firestore]);
  const { data: vehicles, isLoading: isLoadingVehicles } = useCollection<Vehicle>(vehiclesQuery);

  const selectedMonthId = useMemo(() => format(selectedDate, 'yyyy-MM'), [selectedDate]);
  const selectedDay = useMemo(() => selectedDate.getDate(), [selectedDate]);

  // Fetch all report data for the selected month
  const { data: inspectionData, isLoading: isLoadingInspection } = useCollection<any>(
    useMemoFirebase(() => firestore ? query(collection(firestore, 'monthly_driver_inspections'), where('monthId', '==', selectedMonthId)) : null, [firestore, selectedMonthId])
  );
  const { data: cleaningData, isLoading: isLoadingCleaning } = useCollection<any>(
    useMemoFirebase(() => firestore ? query(collection(firestore, 'monthly_cleaning_reports'), where('monthId', '==', selectedMonthId)) : null, [firestore, selectedMonthId])
  );
  const { data: oxygenData, isLoading: isLoadingOxygen } = useCollection<any>(
    useMemoFirebase(() => firestore ? query(collection(firestore, 'monthly_oxygen_reports'), where('monthId', '==', selectedMonthId)) : null, [firestore, selectedMonthId])
  );
  const { data: tempData, isLoading: isLoadingTemp } = useCollection<any>(
    useMemoFirebase(() => firestore ? query(collection(firestore, 'monthly_temperature_reports'), where('monthId', '==', selectedMonthId)) : null, [firestore, selectedMonthId])
  );
  const { data: wasteData, isLoading: isLoadingWaste } = useCollection<any>(
    useMemoFirebase(() => firestore ? query(collection(firestore, 'monthly_waste_reports'), where('monthId', '==', selectedMonthId)) : null, [firestore, selectedMonthId])
  );
  const { data: biomedicalData, isLoading: isLoadingBiomedical } = useCollection<any>(
    useMemoFirebase(() => firestore ? query(collection(firestore, 'monthly_biomedical_reports'), where('monthId', '==', selectedMonthId)) : null, [firestore, selectedMonthId])
  );
  const { data: inventoryData, isLoading: isLoadingInventory } = useCollection<any>(
    useMemoFirebase(() => firestore ? query(collection(firestore, 'monthly_inventory_snapshots'), where('monthId', '==', selectedMonthId)) : null, [firestore, selectedMonthId])
  );

  const isLoadingReports = isLoadingInspection || isLoadingCleaning || isLoadingOxygen || isLoadingTemp || isLoadingWaste || isLoadingBiomedical || isLoadingInventory;

  const reportStatusMap = useMemo(() => {
    const map = new Map<string, Map<string, boolean>>();

    const processData = (data: any[] | null, reportId: string) => {
      if (!data) return;
      data.forEach(doc => {
        const vehiclePlate = doc.vehiclePlate;
        if (!vehiclePlate) return;

        if (!map.has(vehiclePlate)) {
          map.set(vehiclePlate, new Map<string, boolean>());
        }
        const hasEntry = !!doc.dailyEntries?.[selectedDay];
        map.get(vehiclePlate)?.set(reportId, hasEntry);
      });
    };
    
    processData(inspectionData, 'inspection');
    processData(cleaningData, 'aseo');
    processData(oxygenData, 'oxygen');
    processData(tempData, 'temperature');
    processData(wasteData, 'waste');
    processData(biomedicalData, 'biomedical');
    processData(inventoryData, 'daily_control');

    return map;
  }, [selectedDay, inspectionData, cleaningData, oxygenData, tempData, wasteData, biomedicalData, inventoryData]);

  const handleViewPhotos = (vehiclePlate: string, vehicleIdentifier: string) => {
    // We already know an entry exists because the button is only shown when hasEntry is true.
    const report = inspectionData?.find((doc) => doc.vehiclePlate === vehiclePlate);
    const images = report?.dailyEntries?.[selectedDay]?.imageUrls;

    if (images && images.some((url: string | null) => url)) {
        setSelectedImages(images);
        setSelectedVehicleIdentifier(vehicleIdentifier);
        setIsPhotoViewerOpen(true);
    } else {
        toast({
            title: "Sin Fotos",
            description: "No se encontraron fotos para esta inspección en el día seleccionado.",
        });
    }
  };

  const handlePreview = (vehicle: Vehicle, format: {id: string, name: string}) => {
    setPreviewConfig({ vehicle, format, date: selectedDate });
    setIsPreviewOpen(true);
  };

  const sortedVehicles = useMemo(() => vehicles?.filter(v => v.isActive).sort((a, b) => a.cardIdentifier.localeCompare(b.cardIdentifier, undefined, { numeric: true })) || [], [vehicles]);

  return (
    <div className="flex flex-col gap-6">
       <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
         <div>
          <h1 className="text-2xl font-bold font-headline">Estado Diario de Reportes</h1>
          <p className="text-muted-foreground">Verifique el estado de los formatos para cada móvil en la fecha seleccionada.</p>
        </div>
        <div className="flex items-center gap-4">
             <Popover>
                <PopoverTrigger asChild>
                    <Button
                    variant={"outline"}
                    className={cn(
                        "w-[280px] justify-start text-left font-normal",
                        !selectedDate && "text-muted-foreground"
                    )}
                    >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {selectedDate ? format(selectedDate, "PPP", { locale: es }) : <span>Seleccione una fecha</span>}
                    </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0">
                    <Calendar
                    mode="single"
                    selected={selectedDate}
                    onSelect={(d) => d && setSelectedDate(d)}
                    disabled={(date) => date > new Date() || date < new Date("2000-01-01")}
                    initialFocus
                    />
                </PopoverContent>
            </Popover>
             <Button onClick={() => setIsReportDialogOpen(true)}>
                <FileDown className="mr-2 h-4 w-4" />
                Generar Excel
            </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {isLoadingVehicles ? (
            [...Array(6)].map((_, i) => (
                <Card key={i}>
                    <CardHeader>
                        <div className="h-6 bg-muted rounded w-1/2 animate-pulse"></div>
                        <div className="h-4 bg-muted rounded w-1/3 animate-pulse mt-2"></div>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        {[...Array(7)].map((_, j) => <div key={j} className="h-5 bg-muted rounded w-full animate-pulse"></div>)}
                    </CardContent>
                </Card>
            ))
        ) : (
            sortedVehicles.map(vehicle => (
                <Card key={vehicle.id}>
                    <CardHeader>
                        <CardTitle>{vehicle.cardIdentifier}</CardTitle>
                        <CardDescription>{vehicle.licensePlate}</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <ul className="space-y-3">
                           {reportFormats.map(format => {
                               const statusMap = reportStatusMap.get(vehicle.licensePlate);
                               const hasEntry = statusMap ? statusMap.get(format.id) : false;
                               
                               return (
                                <li key={format.id} className="flex items-center justify-between text-sm">
                                    <span className="text-muted-foreground">{format.name}</span>
                                    <div className="flex items-center gap-1">
                                        {isLoadingReports ? (
                                            <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                                        ) : hasEntry ? (
                                            <CheckCircle className="h-5 w-5 text-green-500" />
                                        ) : (
                                            <XCircle className="h-5 w-5 text-gray-300" />
                                        )}
                                        
                                        {hasEntry && !isLoadingReports && (
                                            <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => handlePreview(vehicle, format)}>
                                                <Eye className="h-4 w-4" />
                                                <span className="sr-only">Previsualizar</span>
                                            </Button>
                                        )}
                                        
                                        {format.id === 'inspection' && hasEntry && !isLoadingReports && (
                                            <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => handleViewPhotos(vehicle.licensePlate, vehicle.cardIdentifier)}>
                                                <Camera className="h-4 w-4" />
                                                <span className="sr-only">Ver Fotos</span>
                                            </Button>
                                        )}
                                    </div>
                                </li>
                               );
                           })}
                        </ul>
                    </CardContent>
                </Card>
            ))
        )}
      </div>
      
      <ReportDialog 
        isOpen={isReportDialogOpen} 
        onOpenChange={setIsReportDialogOpen} 
        vehicles={vehicles || []}
      />

      <InspectionPhotoViewer
        isOpen={isPhotoViewerOpen}
        onOpenChange={setIsPhotoViewerOpen}
        imageUrls={selectedImages}
        vehicleIdentifier={selectedVehicleIdentifier}
      />

      <ReportPreviewDialog
        isOpen={isPreviewOpen}
        onOpenChange={setIsPreviewOpen}
        config={previewConfig}
      />
    </div>
  );
}
