'use client';

import { useMemo, useState, useEffect, useCallback, useRef } from 'react';
import * as ExcelJS from 'exceljs';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { useAuth } from '@/contexts/AuthContext';
import { tabChecklist, tamChecklist, Equipment, ChecklistItem as ChecklistItemType } from '@/lib/biomedical-checklist-data';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { Textarea } from '@/components/ui/textarea';
import { Download, Loader2, Check, AlertCircle, Calendar as CalendarIcon } from 'lucide-react';
import { tabBiomedicalMapping, tamBiomedicalMapping } from '@/lib/biomedical-export-mapping';
import { useFirestore } from '@/firebase';
import { doc, getDoc, setDoc, serverTimestamp, Timestamp, updateDoc } from 'firebase/firestore';
import { debounce, cn } from '@/lib/utils';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

type ChecklistValue = 'si' | 'no';

interface EquipmentDetailState {
  [equipmentId: string]: {
    [key: string]: string;
  }
}

interface ChecklistValueState {
  [equipmentId: string]: {
    [checkId: string]: ChecklistValue;
  }
}

interface DailyBiomedicalEntry {
    checklistValues: ChecklistValueState;
    observations: string;
    timestamp: Timestamp;
}

interface MonthlyBiomedicalDoc {
    id: string;
    vehiclePlate: string;
    monthId: string;
    auxiliaryId: string;
    headerData: any;
    equipmentDetails: EquipmentDetailState;
    dailyEntries: {
        [day: number]: DailyBiomedicalEntry;
    };
    createdAt?: Timestamp;
    updatedAt?: Timestamp;
}


const ChecklistItem = ({ equipmentId, check, value, onChange }: { equipmentId: string, check: ChecklistItemType, value?: ChecklistValue, onChange: (equipmentId: string, checkId: string, value: ChecklistValue) => void }) => {
    const uniqueGroupId = `${equipmentId}-${check.id}`;
    return (
        <div className="flex items-center justify-between rounded-lg border p-4">
            <Label htmlFor={uniqueGroupId} className="font-medium flex-1 pr-4">{check.label}</Label>
            <RadioGroup 
              id={uniqueGroupId} 
              className="flex items-center gap-4" 
              value={value} 
              onValueChange={(val) => onChange(equipmentId, check.id, val as ChecklistValue)}
            >
                <div className="flex items-center space-x-2">
                    <RadioGroupItem value="si" id={`${uniqueGroupId}-si`} />
                    <Label htmlFor={`${uniqueGroupId}-si`}>SI</Label>
                </div>
                <div className="flex items-center space-x-2">
                    <RadioGroupItem value="no" id={`${uniqueGroupId}-no`} />
                    <Label htmlFor={`${uniqueGroupId}-no`}>NO</Label>
                </div>
            </RadioGroup>
        </div>
    );
};

const EquipmentDetails = ({ equipmentId, details, values, onChange }: { equipmentId: string, details: string[], values: {[key: string]: string}, onChange: (equipmentId: string, field: string, value: string) => void }) => (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
        {details.map(detail => (
            <div key={detail} className="space-y-1.5">
                <Label htmlFor={`${equipmentId}-${detail}`} className="text-xs">{detail}</Label>
                <Input 
                  id={`${equipmentId}-${detail}`} 
                  placeholder={detail} 
                  value={values?.[detail] || ''}
                  onChange={(e) => onChange(equipmentId, detail, e.target.value)}
                />
            </div>
        ))}
    </div>
);

export default function BiomedicalPage() {
    const { userProfile } = useAuth();
    const { toast } = useToast();
    const firestore = useFirestore();
    const isInitialLoad = useRef(true);

    const [selectedDate, setSelectedDate] = useState(new Date());
    const [equipmentDetails, setEquipmentDetails] = useState<EquipmentDetailState>({});
    const [checklistValues, setChecklistValues] = useState<ChecklistValueState>({});
    const [observations, setObservations] = useState('');
    
    const [isLoading, setIsLoading] = useState(true);
    const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
    const [isExporting, setIsExporting] = useState(false);

    const assignedVehicle = useMemo(() => ({
        type: userProfile?.placa?.startsWith('TAM') ? 'TAM' : 'TAB',
        plate: userProfile?.placa || '',
        id: userProfile?.placa || ''
    }), [userProfile]);

    const selectedDay = useMemo(() => selectedDate.getDate(), [selectedDate]);
    const selectedMonthId = useMemo(() => `${selectedDate.getFullYear()}-${String(selectedDate.getMonth() + 1).padStart(2, '0')}`, [selectedDate]);
  
    const getDocId = (plate: string) => plate ? `${plate}_${selectedMonthId}` : null;
    
    const handleAutoSave = useCallback(debounce(async (
        currentChecklistValues: ChecklistValueState,
        currentEquipmentDetails: EquipmentDetailState,
        currentObservations: string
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

        const docRef = doc(firestore, 'monthly_biomedical_reports', docId);

        try {
            const docSnap = await getDoc(docRef);
            
            const dailyEntry: DailyBiomedicalEntry = {
                checklistValues: currentChecklistValues,
                observations: currentObservations,
                timestamp: serverTimestamp() as Timestamp,
            };

            if (docSnap.exists()) {
                await updateDoc(docRef, {
                    equipmentDetails: currentEquipmentDetails,
                    [`dailyEntries.${selectedDay}`]: dailyEntry,
                    updatedAt: serverTimestamp(),
                    auxiliaryId: userProfile.id,
                });
            } else {
                const dataToCreate: Partial<MonthlyBiomedicalDoc> = {
                    id: docId,
                    vehiclePlate: assignedVehicle.plate,
                    monthId: selectedMonthId,
                    auxiliaryId: userProfile.id,
                    equipmentDetails: currentEquipmentDetails,
                    dailyEntries: {
                        [selectedDay]: dailyEntry
                    },
                    headerData: {
                         responsable: `${userProfile.firstName} ${userProfile.lastName}`,
                         sds: userProfile.codSds,
                         codInt: userProfile.codInt,
                         placas: assignedVehicle.plate,
                    },
                    createdAt: serverTimestamp(),
                    updatedAt: serverTimestamp(),
                };
                await setDoc(docRef, dataToCreate);
            }

            setSaveStatus('saved');
        } catch (error) {
            console.error("Error auto-saving biomedical checklist:", error);
            setSaveStatus('error');
        }
    }, 2000), [firestore, userProfile, assignedVehicle, selectedMonthId, selectedDay]);
    
    useEffect(() => {
        async function fetchMonthlyData() {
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

            const docRef = doc(firestore, 'monthly_biomedical_reports', docId);
            const docSnap = await getDoc(docRef);

            // Reset daily state
            setChecklistValues({});
            setObservations('');

            if (docSnap.exists()) {
                const data = docSnap.data() as MonthlyBiomedicalDoc;
                // Monthly state
                setEquipmentDetails(data.equipmentDetails || {});
                // Daily state
                const dayEntry = data.dailyEntries?.[selectedDay];
                if (dayEntry) {
                    setChecklistValues(dayEntry.checklistValues || {});
                    setObservations(dayEntry.observations || '');
                }
            } else {
                // If doc doesn't exist, reset monthly state too
                setEquipmentDetails({});
            }
            setIsLoading(false);
            const timer = setTimeout(() => { isInitialLoad.current = false; }, 100);
            return () => clearTimeout(timer);
        }
        isInitialLoad.current = true;
        fetchMonthlyData();
    }, [firestore, userProfile, selectedDate]);

    useEffect(() => {
        if (isLoading || isInitialLoad.current) return;
        setSaveStatus('idle');
        handleAutoSave(checklistValues, equipmentDetails, observations);
    }, [checklistValues, equipmentDetails, observations, isLoading, handleAutoSave]);


    const handleDetailChange = (equipmentId: string, field: string, value: string) => {
        setEquipmentDetails(prev => ({
            ...prev,
            [equipmentId]: {
                ...(prev[equipmentId] || {}),
                [field]: value
            }
        }));
    };

    const handleChecklistChange = (equipmentId: string, checkId: string, value: ChecklistValue) => {
        setChecklistValues(prev => ({
            ...prev,
            [equipmentId]: {
                ...(prev[equipmentId] || {}),
                [checkId]: value
            }
        }));
    };
    
    const checklistData = assignedVehicle.type === 'TAM' ? tamChecklist : tabChecklist;

    const handleExportBiomedical = async () => {
        if (!firestore || !userProfile || !assignedVehicle.plate) {
            toast({ variant: "destructive", title: "Error", description: "No se pueden cargar los datos del usuario o del vehículo." });
            return;
        }
        setIsExporting(true);
        const docId = getDocId(assignedVehicle.plate);
        if (!docId) {
            setIsExporting(false);
            return;
        }

        try {
            const docRef = doc(firestore, 'monthly_biomedical_reports', docId);
            const docSnap = await getDoc(docRef);

            if (!docSnap.exists()) {
                toast({ variant: "destructive", title: "No hay datos", description: "Guarde al menos un checklist este mes antes de exportar." });
                setIsExporting(false);
                return;
            }

            const monthlyData = docSnap.data() as MonthlyBiomedicalDoc;
            const isTam = assignedVehicle.type === 'TAM';
            const templateName = isTam ? 'equipos.biomedicos.TAM.xlsx' : 'equipos.biomedicos.TAB.xlsx';
            const mapping = isTam ? tamBiomedicalMapping : tabBiomedicalMapping;
        
            const response = await fetch(`/templates/${templateName}`);
            if (!response.ok) throw new Error(`Plantilla no encontrada: ${templateName}`);
            
            const arrayBuffer = await response.arrayBuffer();
            const workbook = new ExcelJS.Workbook();
            await workbook.xlsx.load(arrayBuffer);
            const worksheet = workbook.worksheets[0];

            const currentMonthDate = new Date(selectedMonthId + '-02');
            worksheet.getCell(mapping.header.mes).value = currentMonthDate.toLocaleString('es-CO', { month: 'long' }).toUpperCase();
            worksheet.getCell(mapping.header.año).value = currentMonthDate.getFullYear();
            worksheet.getCell(mapping.header.responsable).value = monthlyData.headerData?.responsable || `${userProfile.firstName} ${userProfile.lastName}`;
            worksheet.getCell(mapping.header.sds).value = monthlyData.headerData?.sds || userProfile.codSds;
            worksheet.getCell(mapping.header.codInt).value = monthlyData.headerData?.codInt || userProfile.codInt;
            worksheet.getCell(mapping.header.placas).value = monthlyData.headerData?.placas || assignedVehicle.plate;
            worksheet.getCell(mapping.header.firma).value = `${userProfile.firstName} ${userProfile.lastName}`;

            // Fill details
            for (const equipment of checklistData) {
                const equipmentId = equipment.id;
                const equipmentMap = mapping.equipment[equipmentId as keyof typeof mapping.equipment];
                if (!equipmentMap || !monthlyData.equipmentDetails?.[equipmentId]) continue;

                const details = monthlyData.equipmentDetails[equipmentId];
                for (const [detailName, cell] of Object.entries(equipmentMap.details)) {
                    if (details[detailName as keyof typeof details]) {
                        worksheet.getCell(cell).value = details[detailName as keyof typeof details];
                    }
                }
            }

            // Fill daily checks
            for (const day in monthlyData.dailyEntries) {
                const dayIndex = parseInt(day) - 1;
                if (dayIndex < 0 || dayIndex >= mapping.days.columns.length) continue;
                
                const dayColumn = mapping.days.columns[dayIndex];
                const dayEntry = monthlyData.dailyEntries[day as any];

                if (dayEntry.observations) {
                    worksheet.getCell(mapping.header.observaciones).value = (worksheet.getCell(mapping.header.observaciones).value || '') + `Día ${day}: ${dayEntry.observations}\n`;
                }

                for (const equipmentId in dayEntry.checklistValues) {
                    const equipmentMap = mapping.equipment[equipmentId as keyof typeof mapping.equipment];
                    if (!equipmentMap) continue;

                    const checks = dayEntry.checklistValues[equipmentId];
                    for (const checkId in checks) {
                        const checkMap = equipmentMap.checks[checkId as keyof typeof equipmentMap.checks];
                        const checkValue = checks[checkId];
                        if (checkMap && checkValue) {
                            if (checkValue === 'si') worksheet.getCell(`${dayColumn}${checkMap.siRow}`).value = 'X';
                            else if (checkValue === 'no') worksheet.getCell(`${dayColumn}${checkMap.noRow}`).value = 'X';
                        }
                    }
                }
            }

            const buffer = await workbook.xlsx.writeBuffer();
            const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `${templateName.replace('.xlsx', '')}_${assignedVehicle.id}_${selectedMonthId}.xlsx`;
            document.body.appendChild(a);
            a.click();
            window.URL.revokeObjectURL(url);
            a.remove();
            toast({ title: "Exportación Exitosa", description: `Se ha generado el checklist para ${templateName}.` });
        } catch (error) {
            console.error("Error exporting biomedical checklist:", error);
            toast({ variant: "destructive", title: "Error de Exportación", description: `No se pudo generar el archivo Excel. ${error instanceof Error ? error.message : ''}` });
        } finally {
            setIsExporting(false);
        }
    };
    
    if (isLoading && isInitialLoad.current) {
        return (
          <div className="flex h-full w-full items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin" />
            <p className="ml-4 text-muted-foreground">Cargando datos biomédicos...</p>
          </div>
        );
    }

  return (
    <div className="flex flex-col gap-6 pb-20">
       <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold font-headline">Checklist de Equipos Biomédicos (Móvil {assignedVehicle.type})</h1>
            <p className="text-muted-foreground">Complete el checklist para cada equipo. Los cambios se guardan automáticamente.</p>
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
            <Button onClick={handleExportBiomedical} disabled={isExporting}>
              {isExporting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Download className="mr-2 h-4 w-4" />}
              Exportar Checklist
            </Button>
          </div>
      </div>
      
      {isLoading ? (
          <div className="flex h-40 w-full items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin" />
          </div>
      ) : (
        <>
          <Accordion type="single" collapsible className="w-full" defaultValue={checklistData[0]?.id}>
            {checklistData.map((equipment: Equipment) => (
                <AccordionItem value={equipment.id} key={equipment.id}>
                    <AccordionTrigger>{equipment.name}</AccordionTrigger>
                    <AccordionContent>
                        <Card>
                            <CardHeader>
                                <CardTitle className="text-base">Detalles del Equipo (Se guardan para todo el mes)</CardTitle>
                            </CardHeader>
                            <CardContent>
                                <EquipmentDetails 
                                    equipmentId={equipment.id}
                                    details={equipment.details} 
                                    values={equipmentDetails[equipment.id] || {}}
                                    onChange={handleDetailChange}
                                  />
                                <div className="space-y-4">
                                    {equipment.checks.map(check => (
                                        <ChecklistItem 
                                          key={check.id} 
                                          equipmentId={equipment.id}
                                          check={check} 
                                          value={checklistValues[equipment.id]?.[check.id]}
                                          onChange={handleChecklistChange}
                                        />
                                    ))}
                                </div>
                            </CardContent>
                        </Card>
                    </AccordionContent>
                </AccordionItem>
            ))}
          </Accordion>

          <Card>
            <CardHeader>
              <CardTitle>Observaciones Generales del {selectedDate ? format(selectedDate, "PPP", { locale: es }) : 'Día'}</CardTitle>
            </CardHeader>
            <CardContent>
              <Textarea 
                placeholder="Añada cualquier observación relevante sobre el estado o funcionamiento de los equipos..." 
                rows={4} 
                value={observations}
                onChange={(e) => setObservations(e.target.value)}
              />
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
