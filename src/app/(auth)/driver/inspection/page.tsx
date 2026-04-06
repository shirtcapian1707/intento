'use client';

import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import * as ExcelJS from 'exceljs';
import Image from 'next/image';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import {
  ref as storageRef,
  uploadBytesResumable,
  getDownloadURL,
  deleteObject,
} from 'firebase/storage';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Calendar as CalendarIcon, Download, Upload, Loader2, Check, AlertCircle, Trash2 } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Progress } from '@/components/ui/progress';
import { inspectionSections } from '@/lib/driver-inspection-data';
import { headerMapping, dayColumns, itemRowMapping, observationsMapping, signaturesMapping } from '@/lib/driver-inspection-mapping';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { useFirestore, useStorage, errorEmitter, FirestorePermissionError } from '@/firebase';
import { doc, getDoc, setDoc, serverTimestamp, Timestamp, updateDoc } from 'firebase/firestore';
import { debounce, cn } from '@/lib/utils';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';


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

interface DailyEntry {
    values: InspectionValues,
    km: string;
    observation: string;
    timestamp: Timestamp;
    imageUrls?: (string | null)[];
}

interface InspectionValues {
  [itemId: string]: InspectionValue | '';
}

interface MonthlyInspectionDoc {
    headerData: HeaderData;
    driverId: string;
    vehiclePlate: string;
    monthId: string;
    dailyEntries: {
        [day: number]: DailyEntry;
    };
    createdAt?: Timestamp;
    updatedAt?: Timestamp;
}

const InspectionRadioGroup = ({ label, value, onChange }: { label: string, value: string, onChange: (value: string) => void }) => {
  const id = label.toLowerCase().replace(/[^a-z0-9]/g, '-');
  return (
    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between rounded-lg border p-3 gap-4">
      <Label htmlFor={id} className="text-sm font-medium flex-1 pr-4 leading-tight">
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

const ImageSlot = ({ imageUrl, onRemove, isUploading }: { imageUrl: string, onRemove: () => void, isUploading: boolean }) => {
  return (
    <div className="aspect-square w-full relative group/upload">
      <div className="flex h-full w-full items-center justify-center rounded-lg border-2 border-input bg-card p-0">
        {isUploading ? (
          <div className="flex flex-col items-center justify-center w-full h-full p-2">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : (
          <Image src={imageUrl} alt="Evidencia" fill className="object-cover rounded-md" />
        )}
      </div>
      {!isUploading && (
        <Button
          type="button"
          variant="destructive"
          size="icon"
          className="absolute top-1 right-1 h-6 w-6 opacity-0 group-hover/upload:opacity-100 transition-opacity"
          onClick={onRemove}
        >
          <Trash2 className="h-4 w-4" />
        </Button>
      )}
    </div>
  );
};

const UploadSlot = ({ onFilesSelect, isUploading, disabled }: { onFilesSelect: (files: FileList) => void, isUploading: boolean, disabled: boolean }) => {
  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (files && files.length > 0) {
      onFilesSelect(files);
      event.target.value = '';
    }
  };
  return (
    <div className="aspect-square w-full relative">
      <Label
        htmlFor="multi-file-upload"
        className={cn(
          "flex h-full w-full flex-col items-center justify-center rounded-lg border-2 border-dashed border-input bg-card",
          !isUploading && !disabled && "cursor-pointer hover:bg-muted",
          disabled && "cursor-not-allowed opacity-50"
        )}
      >
        {isUploading ? (
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        ) : (
          <>
            <Upload className="h-8 w-8 text-muted-foreground" />
            <span className="mt-2 text-xs text-muted-foreground text-center">
              {disabled ? 'LÍMITE ALCANZADO' : 'SUBIR FOTOS'}
            </span>
          </>
        )}
      </Label>
      <Input id="multi-file-upload" type="file" accept="image/*" className="sr-only" onChange={handleFileChange} disabled={isUploading || disabled} multiple />
    </div>
  );
};


export default function InspectionPage() {
  const { toast } = useToast();
  const { userProfile } = useAuth();
  const firestore = useFirestore();
  const storage = useStorage();
  const isInitialLoad = useRef(true);
  
  const [selectedDate, setSelectedDate] = useState(new Date());

  const [headerData, setHeaderData] = useState<HeaderData>({
    placa: '', marca: '', linea: '', modelo: '', cilindraje: '', servicio: '', claseVehiculo: '', combustible: '',
    tipoCarroceria: '', tarjetaPropiedad: '', nombreConductor: '', identificacionConductor: '', mes: '', ano: '',
    sds: '', codInt: '', traccion: '', tipoAmbulancia: '', kmInicialMes: '', aseguradora: '', vencimientoSoat: '',
    vencimientoTecno: '', cda: ''
  });

  const [inspectionValues, setInspectionValues] = useState<InspectionValues>({});
  const [kmInicioTurno, setKmInicioTurno] = useState('');
  const [observation, setObservation] = useState('');
  const [imageUrls, setImageUrls] = useState<(string | null)[]>(Array(6).fill(null));
  const [uploadProgress, setUploadProgress] = useState<(boolean | null)[]>(Array(6).fill(null));

  const [soatStatus, setSoatStatus] = useState<Status>(null);
  const [tecnomecanicaStatus, setTecnomecanicaStatus] = useState<Status>(null);
  
  const [isLoading, setIsLoading] = useState(true);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [isExporting, setIsExporting] = useState(false);
  
  const [monthlyDoc, setMonthlyDoc] = useState<MonthlyInspectionDoc | null>(null);

  const selectedDay = useMemo(() => selectedDate.getDate(), [selectedDate]);
  const selectedMonthId = useMemo(() => `${selectedDate.getFullYear()}-${String(selectedDate.getMonth() + 1).padStart(2, '0')}`, [selectedDate]);

  useEffect(() => {
    async function fetchMonthlyDoc() {
        if (!firestore || !userProfile?.placa) {
            setIsLoading(true);
            return;
        }
        setIsLoading(true);
        setMonthlyDoc(null);

        const docId = `${userProfile.placa}_${selectedMonthId}`;
        const docRef = doc(firestore, 'monthly_driver_inspections', docId);
        
        let docSnap;
        try {
            docSnap = await getDoc(docRef);
        } catch (readError) {
            const contextualError = new FirestorePermissionError({
                operation: 'get',
                path: docRef.path,
            });
            errorEmitter.emit('permission-error', contextualError);
            setIsLoading(false);
            return; 
        }

        if (docSnap.exists()) {
            setMonthlyDoc(docSnap.data() as MonthlyInspectionDoc);
        } else {
            const defaultHeader: HeaderData = {
                placa: userProfile.placa || '', marca: '', linea: '', modelo: '', cilindraje: '', servicio: '', claseVehiculo: '', combustible: '',
                tipoCarroceria: '', tarjetaPropiedad: '',
                nombreConductor: `${userProfile.firstName} ${userProfile.lastName}`,
                identificacionConductor: `${userProfile.docType || 'C.C.'} ${userProfile.docNumber || ''}`,
                mes: String(new Date(selectedMonthId + '-02').getMonth() + 1),
                ano: String(new Date(selectedMonthId + '-02').getFullYear()),
                sds: userProfile.codSds || '',
                codInt: userProfile.codInt || '',
                traccion: '', tipoAmbulancia: 'TAB', kmInicialMes: '', aseguradora: '', vencimientoSoat: '',
                vencimientoTecno: '', cda: ''
            };
            setMonthlyDoc({
                headerData: defaultHeader,
                driverId: userProfile.id,
                vehiclePlate: userProfile.placa,
                monthId: selectedMonthId,
                dailyEntries: {},
            });
        }
        setIsLoading(false);
    }
    fetchMonthlyDoc();
  }, [firestore, userProfile, selectedMonthId]);


  useEffect(() => {
      isInitialLoad.current = true;

      if (monthlyDoc) {
          setHeaderData(monthlyDoc.headerData);

          const dayEntry = monthlyDoc.dailyEntries?.[selectedDay];
          if (dayEntry) {
              setInspectionValues(dayEntry.values || {});
              setKmInicioTurno(dayEntry.km || '');
              setObservation(dayEntry.observation || '');
              setImageUrls(dayEntry.imageUrls || Array(6).fill(null));
          } else {
              setInspectionValues({});
              setKmInicioTurno('');
              setObservation('');
              setImageUrls(Array(6).fill(null));
          }
      }
      
      const timer = setTimeout(() => {
          isInitialLoad.current = false;
      }, 100);

      return () => clearTimeout(timer);
  }, [monthlyDoc, selectedDay]);

  const handleAutoSave = useCallback(debounce(async (
    currentHeaderData: HeaderData,
    currentInspectionValues: InspectionValues,
    currentKm: string,
    currentObs: string,
    currentImageUrls: (string | null)[]
  ) => {
    if (!userProfile || !firestore || !currentHeaderData.placa) {
      setSaveStatus('error');
      return;
    }
    setSaveStatus('saving');
    const docId = `${currentHeaderData.placa}_${selectedMonthId}`;
    const docRef = doc(firestore, 'monthly_driver_inspections', docId);

    const dailyEntry = {
        values: currentInspectionValues,
        km: currentKm,
        observation: currentObs,
        imageUrls: currentImageUrls,
        timestamp: serverTimestamp() as Timestamp
    };

    let docExists = false;
    try {
        const docSnap = await getDoc(docRef);
        docExists = docSnap.exists();

        if (docExists) {
            // Document exists, update it atomically.
            const updateData: any = {
                headerData: currentHeaderData,
                [`dailyEntries.${selectedDay}`]: dailyEntry,
                updatedAt: serverTimestamp(),
                driverId: userProfile.id,
                vehiclePlate: currentHeaderData.placa,
                monthId: selectedMonthId,
            };
            await updateDoc(docRef, updateData);
        } else {
            // Document does not exist, create it.
            const createData: MonthlyInspectionDoc = {
                headerData: currentHeaderData,
                driverId: userProfile.id,
                vehiclePlate: currentHeaderData.placa,
                monthId: selectedMonthId,
                dailyEntries: {
                    [selectedDay]: dailyEntry
                },
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
            };
            await setDoc(docRef, createData);
        }
        setSaveStatus('saved');
    } catch (error) {
        console.error("Error saving inspection data:", error);
        
        let dataForError;
        if (docExists) {
            dataForError = { headerData: currentHeaderData, [`dailyEntries.${selectedDay}`]: dailyEntry };
        } else {
            dataForError = {
                 headerData: currentHeaderData,
                driverId: userProfile.id,
                vehiclePlate: currentHeaderData.placa,
                monthId: selectedMonthId,
                dailyEntries: { [selectedDay]: dailyEntry }
            };
        }

        const contextualError = new FirestorePermissionError({
            path: docRef.path,
            operation: docExists ? 'update' : 'create',
            requestResourceData: dataForError,
        });
        errorEmitter.emit('permission-error', contextualError);
        setSaveStatus('error');
    }
  }, 2000), [firestore, userProfile, selectedMonthId, selectedDay]);

  useEffect(() => {
    if (isLoading || isInitialLoad.current) {
        return;
    }
    setSaveStatus('idle');
    handleAutoSave(headerData, inspectionValues, kmInicioTurno, observation, imageUrls);
  }, [headerData, inspectionValues, kmInicioTurno, observation, imageUrls, isLoading, handleAutoSave]);

  const handleHeaderChange = (field: keyof HeaderData, value: string) => {
    setHeaderData(prev => ({ ...prev, [field]: value }));
  };

  const handleInspectionChange = (itemId: string, value: InspectionValue) => {
    setInspectionValues(prev => ({ ...prev, [itemId]: value }));
  };

  const compressImage = (file: File): Promise<Blob> => {
    return new Promise((resolve, reject) => {
      const MAX_WIDTH = 800; // Max width for the resized image
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = (event) => {
        if (!event.target?.result) {
          return reject(new Error("FileReader did not return a result."));
        }
        const img = document.createElement('img');
        img.src = event.target.result as string;
        img.onload = () => {
          const canvas = document.createElement('canvas');
          const scaleFactor = img.width > MAX_WIDTH ? MAX_WIDTH / img.width : 1;
          canvas.width = img.width * scaleFactor;
          canvas.height = img.height * scaleFactor;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            return reject(new Error('Could not get canvas context'));
          }
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          canvas.toBlob((blob) => {
            if (blob) {
              resolve(blob);
            } else {
              reject(new Error('Canvas to Blob conversion failed'));
            }
          }, 'image/jpeg', 0.9); // Compress to JPEG with 90% quality
        };
        img.onerror = (err) => reject(err);
      };
      reader.onerror = (err) => reject(err);
    });
  };
  
  const handleImageUpload = async (file: File, index: number) => {
    if (!storage || !userProfile?.id || !userProfile?.placa) {
      toast({ variant: 'destructive', title: 'Error de Preparación', description: 'No se pudo obtener la información del usuario o del vehículo.' });
      return;
    }

    setUploadProgress(prev => {
        const newProgress = [...prev];
        newProgress[index] = true; // Set to true to indicate uploading
        return newProgress;
    });

    try {
        const compressedBlob = await compressImage(file);
        
        const safeFileName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
        const dayString = String(selectedDate.getDate()).padStart(2, '0');
        const filePath = `users/${userProfile.id}/inspections/${userProfile.placa}/${selectedMonthId}/${dayString}/${safeFileName}_${Date.now()}.jpg`;
        const fileRef = storageRef(storage, filePath);
        
        const uploadTask = await uploadBytesResumable(fileRef, compressedBlob);
        const downloadURL = await getDownloadURL(uploadTask.ref);

        setImageUrls(prev => {
            const newUrls = [...prev];
            newUrls[index] = downloadURL;
            return newUrls;
        });
        toast({ title: 'Imagen Subida', description: 'La evidencia ha sido guardada.' });

    } catch (error: any) {
        console.error("Upload failed with error:", error);
        let description = 'No se pudo subir la imagen. Intente de nuevo.';
        if (error.code === 'storage/unauthorized') {
            description = 'No tiene permiso para subir archivos. Verifique las reglas de seguridad de almacenamiento.';
        } else if (error.code === 'storage/canceled') {
            description = 'La subida de la imagen fue cancelada.';
        }
        toast({
            variant: 'destructive',
            title: 'Error de Subida',
            description: `${description} (Código: ${error.code})`
        });
    } finally {
        setUploadProgress(prev => {
            const newProgress = [...prev];
            newProgress[index] = false; // Set to false to stop spinner
            return newProgress;
        });
    }
  };

  const handleFilesSelect = async (files: FileList) => {
    const filesToUpload = Array.from(files);
    
    const availableSlots: number[] = [];
    imageUrls.forEach((url, index) => {
        if (url === null) {
            availableSlots.push(index);
        }
    });

    if (filesToUpload.length > availableSlots.length) {
        toast({
            variant: "destructive",
            title: "Demasiadas imágenes",
            description: `Solo puede subir ${availableSlots.length} imágenes más. Ha seleccionado ${filesToUpload.length}.`,
        });
    }

    const filesForSlots = filesToUpload.slice(0, availableSlots.length);

    const uploadPromises = filesForSlots.map((file, i) => {
        const slotIndex = availableSlots[i];
        return handleImageUpload(file, slotIndex);
    });
    
    await Promise.all(uploadPromises);
  };


  const handleImageRemove = async (index: number) => {
    const url = imageUrls[index];
    if (!url || !storage) return;

    try {
        const imageRef = storageRef(storage, url);
        await deleteObject(imageRef);
        toast({ title: 'Imagen Eliminada', description: 'La evidencia ha sido eliminada.'})
    } catch (error: any) {
        if (error.code !== 'storage/object-not-found') {
          console.warn("Could not delete image from storage, it may have already been deleted:", error);
          toast({ variant: 'destructive', title: 'Error al eliminar', description: 'No se pudo eliminar la imagen del almacenamiento.'})
        }
    }
    
    setImageUrls(prev => {
        const newUrls = [...prev];
        newUrls[index] = null;
        return newUrls;
    });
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

  const handleExport = async () => {
    if (!firestore || !headerData.placa) {
      toast({ variant: 'destructive', title: 'Error', description: 'Faltan datos de placa para exportar.' });
      return;
    }
    setIsExporting(true);
    const docId = `${headerData.placa}_${selectedMonthId}`;
    
    const docRef = doc(firestore, 'monthly_driver_inspections', docId);

    try {
      const docSnap = await getDoc(docRef);
      if (!docSnap.exists()) {
        toast({
          variant: 'destructive',
          title: 'Reporte Mensual no encontrado',
          description: 'Aún no se ha guardado ninguna inspección para este vehículo en el mes actual.',
        });
        setIsExporting(false);
        return;
      }
      
      const monthlyData = docSnap.data() as MonthlyInspectionDoc;

      const response = await fetch('/templates/INVENTARIO.CONDUCTORES.xlsx');
      if (!response.ok) throw new Error('Plantilla no encontrada');
      const arrayBuffer = await response.arrayBuffer();
      const workbook = new ExcelJS.Workbook();
      await workbook.xlsx.load(arrayBuffer);
      const worksheet = workbook.worksheets[0];

      // Fill Header
      Object.entries(headerMapping.static).forEach(([key, cell]) => {
        worksheet.getCell(cell).value = monthlyData.headerData[key as keyof HeaderData] || null;
      });
      if (monthlyData.headerData.vencimientoSoat) worksheet.getCell(headerMapping.static.vencimientoSoat).value = new Date(monthlyData.headerData.vencimientoSoat + 'T00:00:00');
      if (monthlyData.headerData.vencimientoTecno) worksheet.getCell(headerMapping.static.vencimientoTecno).value = new Date(monthlyData.headerData.vencimientoTecno + 'T00:00:00');
      if (monthlyData.headerData.traccion) worksheet.getCell(headerMapping.traccion[monthlyData.headerData.traccion]).value = 'X';
      if (monthlyData.headerData.tipoAmbulancia) worksheet.getCell(headerMapping.tipoAmbulancia[monthlyData.headerData.tipoAmbulancia]).value = 'X';
      
      const observationsData: { day: number, text: string }[] = [];
      const sortedDays = Object.keys(monthlyData.dailyEntries).map(Number).sort((a, b) => a - b);

      // Fill Daily Entries and Collect Observations
      for (const day of sortedDays) {
          const entry = monthlyData.dailyEntries[day];
          
          if (entry.observation) {
              observationsData.push({ day, text: entry.observation });
          }
          
          const column = dayColumns[day as keyof typeof dayColumns];
          if (column) {
              Object.entries(entry.values).forEach(([itemId, value]) => {
                  const row = itemRowMapping[itemId as keyof typeof itemRowMapping];
                  if (row && value) {
                      worksheet.getCell(`${column}${row}`).value = value;
                  }
              });
              const kmRow = itemRowMapping['kilometraje_inicio_turno'];
              if (kmRow && entry.km) worksheet.getCell(`${column}${kmRow}`).value = Number(entry.km) || null;
          }
      }

      // Add observations to the sheet, handling overflow
      const obsBaseRow = 104;
      const obsMaxInitialRows = 10;
      const obsOverflow = Math.max(0, observationsData.length - obsMaxInitialRows);
      
      if (obsOverflow > 0) {
        worksheet.insertRows(obsBaseRow + obsMaxInitialRows, obsOverflow);
      }

      if (observationsData.length > 0) {
        const year = parseInt(monthlyData.headerData.ano);
        const month = parseInt(monthlyData.headerData.mes) - 1;

        observationsData.forEach((obs, index) => {
          const currentRow = obsBaseRow + index;
          const dateCell = worksheet.getCell(`A${currentRow}`);
          const textCell = worksheet.getCell(`E${currentRow}`);
          dateCell.value = new Date(year, month, obs.day);
          textCell.value = obs.text;
        });
      }

      // Adjust signature rows based on overflow
      const signatureRowShift = obsOverflow;
      const conductorSignatureCell = `A${114 + signatureRowShift}`;
      const adminSignatureCell = `AA${114 + signatureRowShift}`;

      // Update signature cells
      worksheet.getCell(conductorSignatureCell).value = monthlyData.headerData.nombreConductor
        ? `FIRMADO: ${monthlyData.headerData.nombreConductor} - ${monthlyData.headerData.identificacionConductor}`
        : 'FIRMA Y TIPO Y NUMERO DE DOCUMENTO DEL CONDUCTOR';
      
      worksheet.getCell(adminSignatureCell).value = 'FIRMA Y TIPO Y NUMERO DE DOCUMENTO DEL ADMINISTRADOR';

      const buffer = await workbook.xlsx.writeBuffer();
      const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `INVENTARIO_CONDUCTOR_${headerData.placa}_${selectedMonthId}.xlsx`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      a.remove();

      toast({ title: 'Exportación Exitosa', description: 'El reporte de inspección mensual ha sido generado.' });
    } catch (error) {
      console.error(error);
      toast({ variant: 'destructive', title: 'Error de Exportación', description: (error as Error).message });
    } finally {
        setIsExporting(false);
    }
  };


  if (isLoading) {
    return (
      <div className="flex h-full w-full items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin" />
        <p className="ml-4 text-muted-foreground">Cargando datos de inspección...</p>
      </div>
    );
  }
  
  const uploadedImagesCount = imageUrls.filter(url => url !== null).length;
  const isUploadingAny = uploadProgress.some(p => p === true);

  return (
    <div className="flex flex-col gap-6 pb-20">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold font-headline">Inspección Preoperacional de Vehículo</h1>
          <p className="text-muted-foreground">Seleccione una fecha para ver o editar la inspección.</p>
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
                Exportar Inspección
            </Button>
        </div>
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
              <div className="space-y-2"><Label>MES</Label><Input value={headerData.mes} readOnly /></div>
              <div className="space-y-2"><Label>AÑO</Label><Input value={headerData.ano} readOnly /></div>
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
                <Label>KILOMETRAJE DE INICIO DE TURNO</Label>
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
                <Label className="text-base font-medium">Observación Diaria</Label>
                <div className="mt-2 flex flex-col md:flex-row items-start gap-4 rounded-lg border p-4">
                    <div className="space-y-1">
                      <Label htmlFor="observation-date" className="text-xs text-muted-foreground">Fecha de Observación</Label>
                      <Input
                        id="observation-date"
                        type="text"
                        value={format(selectedDate, "PPP", { locale: es })}
                        readOnly
                        className="w-full md:w-48 text-center font-medium bg-muted/50"
                      />
                    </div>
                    <div className="flex-1 w-full space-y-1">
                      <Label htmlFor="daily-observation" className="text-xs text-muted-foreground">Detalle de la Observación</Label>
                      <Textarea 
                          id="daily-observation"
                          placeholder="Añada cualquier observación relevante sobre la inspección para la fecha seleccionada..." 
                          value={observation}
                          onChange={(e) => setObservation(e.target.value)}
                          rows={4} 
                      />
                    </div>
                </div>
              </div>
              <div>
                <Label className="text-base font-medium">Evidencia Fotográfica (Máximo 6)</Label>
                <div className="mt-2 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
                  {imageUrls.map((url, index) => (
                    url ? (
                        <ImageSlot
                            key={index}
                            imageUrl={url}
                            isUploading={!!uploadProgress[index]}
                            onRemove={() => handleImageRemove(index)}
                        />
                    ) : null
                  ))}
                  {uploadedImagesCount < 6 && (
                      <UploadSlot
                          onFilesSelect={handleFilesSelect}
                          isUploading={isUploadingAny}
                          disabled={uploadedImagesCount >= 6 || isUploadingAny}
                      />
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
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
