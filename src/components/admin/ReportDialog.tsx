'use client';

import { useState, useMemo } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectLabel,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Label } from '../ui/label';
import type { Vehicle, UserProfile, SupplyItem, InventoryLot, CombinedInventoryItem, SupplyCategory } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';
import { Download, Loader2 } from 'lucide-react';
import { useFirestore } from '@/firebase';
import { doc, getDoc, collection, query, where, getDocs } from 'firebase/firestore';
import * as ExcelJS from 'exceljs';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

// Mappings
import { headerMapping, dayColumns, itemRowMapping } from '@/lib/driver-inspection-mapping';
import { tabBiomedicalMapping, tamBiomedicalMapping } from '@/lib/biomedical-export-mapping';
import { tabChecklist, tamChecklist } from '@/lib/biomedical-checklist-data';
import { tabItemRowMapping, tamItemRowMapping } from '@/lib/daily-inventory-mapping';


type ReportDialogProps = {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  vehicles: Vehicle[];
};

const reportGroups = {
  "Reportes de Conductor": [
    { id: "inspection", name: "Inspección Preoperacional", type: 'monthly' },
  ],
  "Reportes Mensuales (Auxiliar)": [
    { id: "daily_control", name: "Inventario Diario", type: 'monthly' },
    { id: "aseo", name: "Aseo y Desinfección", type: 'monthly' },
    { id: "biomedical", name: "Equipos Biomédicos", type: 'monthly' },
    { id: "oxygen", name: "Niveles de Oxígeno", type: 'monthly' },
    { id: "temperature", name: "Control de Temperatura", type: 'monthly' },
    { id: "waste", name: "Gestión de Residuos (RH1)", type: 'monthly' },
  ],
  "Reportes de Inventario (Auxiliar)": [
    { id: "invima_dispositivos", name: "Inventario INVIMA - Dispositivos", type: 'snapshot' },
    { id: "invima_medicamentos", name: "Inventario INVIMA - Medicamentos", type: 'snapshot' },
    { id: "invima_reactivos", name: "Inventario INVIMA - Reactivos", type: 'snapshot' },
    { id: "invima_varios", name: "Inventario INVIMA - Varios", type: 'snapshot' },
  ]
};

const allFormats = Object.values(reportGroups).flat();

export function ReportDialog({ isOpen, onOpenChange, vehicles }: ReportDialogProps) {
  const firestore = useFirestore();
  const [selectedVehicleId, setSelectedVehicleId] = useState('');
  const [selectedFormatId, setSelectedFormatId] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const { toast } = useToast();
  
  const now = new Date();
  const [month, setMonth] = useState(String(now.getMonth() + 1));
  const [year, setYear] = useState(String(now.getFullYear()));

  const selectedFormat = allFormats.find(f => f.id === selectedFormatId);

  const sortedVehicles = useMemo(() => {
    return [...vehicles].sort((a, b) => a.cardIdentifier.localeCompare(b.cardIdentifier, undefined, { numeric: true }));
  }, [vehicles]);

  const handleDownload = async () => {
    if (!selectedVehicleId || !selectedFormatId) {
        toast({
          variant: 'destructive',
          title: 'Campos requeridos',
          description: 'Por favor, seleccione una móvil y un formato.',
        });
        return;
    }

    if (!firestore) {
        toast({ variant: 'destructive', title: 'Error', description: 'Servicio de base de datos no disponible.' });
        return;
    }
    
    setIsGenerating(true);

    const vehicle = vehicles.find(v => v.id === selectedVehicleId);
    if (!vehicle) {
        toast({ variant: 'destructive', title: 'Error', description: 'Vehículo seleccionado no encontrado.' });
        setIsGenerating(false);
        return;
    }

    const monthId = `${year}-${String(month).padStart(2, '0')}`;
    
    try {
        let blob: Blob | null = null;
        let fileName: string = 'reporte.xlsx';
        const docId = `${vehicle.licensePlate}_${monthId}`;

        switch(selectedFormatId) {
            case 'inspection':
            case 'aseo':
            case 'biomedical':
            case 'oxygen':
            case 'temperature':
            case 'waste':
            case 'daily_control': {
                 const reportMeta = {
                    inspection: { collection: 'monthly_driver_inspections', template: 'INVENTARIO.CONDUCTORES.xlsx' },
                    aseo: { collection: 'monthly_cleaning_reports', template: 'Limpieza.y.desinfeccion.xlsx' },
                    biomedical: { collection: 'monthly_biomedical_reports', template: vehicle.vehicleType === 'TAM' ? 'equipos.biomedicos.TAM.xlsx' : 'equipos.biomedicos.TAB.xlsx' },
                    oxygen: { collection: 'monthly_oxygen_reports', template: 'Control.Diario.de.Oxigeno.xlsx' },
                    temperature: { collection: 'monthly_temperature_reports', template: 'temperatura_y_humedad.xlsx' },
                    waste: { collection: 'monthly_waste_reports', template: 'Residuo.RH1.xlsx' },
                    daily_control: { collection: 'monthly_inventory_snapshots', template: vehicle.vehicleType === 'TAM' ? 'inventario_diario_medicalizada.xlsx' : 'inventario_diario_basico.xlsx' },
                }[selectedFormatId];
                
                if (!reportMeta) throw new Error('Metadatos de reporte no encontrados');

                const docRef = doc(firestore, reportMeta.collection, docId);
                const docSnap = await getDoc(docRef);
                if (!docSnap.exists()) throw new Error(`No hay datos de ${selectedFormat?.name} para este vehículo y mes.`);
                const monthlyData = docSnap.data() as any;
                
                let user: UserProfile | null = null;
                const userId = monthlyData.auxiliaryId || monthlyData.driverId;
                if (userId) {
                    const userRef = doc(firestore, 'users', userId);
                    const userSnap = await getDoc(userRef);
                    if (userSnap.exists()) {
                        user = userSnap.data() as UserProfile;
                    }
                }

                const response = await fetch(`/templates/${reportMeta.template}`);
                if (!response.ok) throw new Error(`Plantilla no encontrada: ${reportMeta.template}`);
                const arrayBuffer = await response.arrayBuffer();
                const workbook = new ExcelJS.Workbook();
                await workbook.xlsx.load(arrayBuffer);
                const worksheet = workbook.worksheets[0];

                if (selectedFormatId === 'inspection') {
                    Object.entries(headerMapping.static).forEach(([key, cell]) => {
                        worksheet.getCell(cell).value = monthlyData.headerData[key as keyof typeof headerMapping.static] || null;
                    });
                    if (monthlyData.headerData.vencimientoSoat) worksheet.getCell(headerMapping.static.vencimientoSoat).value = new Date(monthlyData.headerData.vencimientoSoat + 'T00:00:00');
                    if (monthlyData.headerData.vencimientoTecno) worksheet.getCell(headerMapping.static.vencimientoTecno).value = new Date(monthlyData.headerData.vencimientoTecno + 'T00:00:00');
                    if (monthlyData.headerData.traccion) worksheet.getCell(headerMapping.traccion[monthlyData.headerData.traccion]).value = 'X';
                    if (monthlyData.headerData.tipoAmbulancia) worksheet.getCell(headerMapping.tipoAmbulancia[monthlyData.headerData.tipoAmbulancia]).value = 'X';
                    for (const day in monthlyData.dailyEntries) {
                        const column = dayColumns[parseInt(day) as keyof typeof dayColumns];
                        if (column) {
                            const entry = monthlyData.dailyEntries[parseInt(day)];
                            Object.entries(entry.values).forEach(([itemId, value]) => {
                                const row = itemRowMapping[itemId as keyof typeof itemRowMapping];
                                if (row && value) worksheet.getCell(`${column}${row}`).value = value;
                            });
                            const kmRow = itemRowMapping['kilometraje_inicio_turno'];
                            if (kmRow && entry.km) worksheet.getCell(`${column}${kmRow}`).value = Number(entry.km) || null;
                        }
                    }
                    worksheet.getCell('A114').value = monthlyData.headerData.nombreConductor ? `FIRMADO: ${monthlyData.headerData.nombreConductor} - ${monthlyData.headerData.identificacionConductor}`: '';
                    worksheet.getCell('AA114').value = `FIRMADO: ADMINISTRADOR`;
                } else if (selectedFormatId === 'aseo') {
                     for (let i = worksheet.rowCount; i >= 7; i--) { worksheet.spliceRows(i, 1); }
                    const sortedEntries = Object.values(monthlyData.dailyEntries).sort((a: any, b: any) => new Date(a.fechaEjecucion).getTime() - new Date(b.fechaEjecucion).getTime());
                    sortedEntries.forEach((entry: any, index) => {
                        const row = 7 + index;
                        worksheet.getCell(`A${row}`).value = entry.fechaProgramada ? new Date(entry.fechaProgramada + 'T00:00:00') : null;
                        worksheet.getCell(`B${row}`).value = entry.fechaEjecucion ? new Date(entry.fechaEjecucion + 'T00:00:00') : null;
                        worksheet.getCell(`C${row}`).value = entry.tasks.parcial ? 'X' : '';
                        worksheet.getCell(`D${row}`).value = entry.tasks.diario ? 'X' : '';
                        worksheet.getCell(`E${row}`).value = entry.tasks.semanal ? 'X' : '';
                        worksheet.getCell(`F${row}`).value = entry.tasks.terminal ? 'X' : '';
                        worksheet.getCell(`G${row}`).value = entry.observaciones;
                        worksheet.getCell(`H${row}`).value = entry.responsableName;
                        worksheet.getCell(`I${row}`).value = 'ADMINISTRADOR';
                    });
                } else if (selectedFormatId === 'biomedical') {
                    const isTam = vehicle.vehicleType === 'TAM';
                    const mapping = isTam ? tamBiomedicalMapping : tabBiomedicalMapping;
                    const checklistData = isTam ? tamChecklist : tabChecklist;
                    worksheet.getCell(mapping.header.mes).value = format(new Date(monthId + '-02'), 'MMMM', { locale: es }).toUpperCase();
                    worksheet.getCell(mapping.header.año).value = year;
                    worksheet.getCell(mapping.header.responsable).value = monthlyData.headerData?.responsable || (user ? `${user.firstName} ${user.lastName}`: 'N/A');
                    worksheet.getCell(mapping.header.sds).value = monthlyData.headerData?.sds || user?.codSds;
                    worksheet.getCell(mapping.header.codInt).value = monthlyData.headerData?.codInt || user?.codInt;
                    worksheet.getCell(mapping.header.placas).value = monthlyData.headerData?.placas || vehicle.licensePlate;
                    worksheet.getCell(mapping.header.firma).value = monthlyData.headerData?.responsable || (user ? `${user.firstName} ${user.lastName}`: 'N/A');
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
                } else if (selectedFormatId === 'oxygen') {
                     worksheet.getCell('C8').value = monthlyData.headerData?.vehicleType || (vehicle.vehicleType === 'TAM' ? 'MEDICALIZADA' : 'BÁSICA');
                    worksheet.getCell('E8').value = monthlyData.headerData?.vehiclePlate || vehicle.licensePlate;
                    worksheet.getCell('G8').value = monthlyData.headerData?.sds || user?.codSds;
                    for (let i = worksheet.rowCount; i >= 11; i--) { worksheet.spliceRows(i, 1); }
                    const allRecords: any[] = [];
                    Object.entries(monthlyData.dailyEntries).forEach(([day, records]: [string, any[]]) => {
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
                } else if (selectedFormatId === 'temperature') {
                    const monthName = format(new Date(monthId + '-02'), 'MMMM', { locale: es }).toUpperCase();
                    worksheet.getCell('G4').value = monthlyData.headerData?.vehicleId || vehicle.licensePlate;
                    worksheet.getCell('F5').value = monthName;
                    worksheet.getCell('U5').value = year;
                    worksheet.getCell('AQ5').value = monthlyData.headerData?.responsableName || (user ? `${user.firstName} ${user.lastName}`: 'N/A');
                    worksheet.getCell('L6').value = monthlyData.headerData?.responsableDocType || user?.docType;
                    worksheet.getCell('AT6').value = monthlyData.headerData?.responsableDocNumber || user?.docNumber;
                    worksheet.getCell('F7').value = monthlyData.headerData?.responsableRole || user?.role;
                    const dayColumnsTemp = [ 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M', 'N', 'O', 'P', 'Q', 'R', 'S', 'T', 'U', 'V', 'W', 'X', 'Y', 'Z', 'AA', 'AB', 'AC', 'AD', 'AE', 'AF', 'AG', 'AH', 'AI', 'AJ', 'AK', 'AL', 'AM', 'AN', 'AO', 'AP', 'AQ', 'AR', 'AS', 'AT', 'AU', 'AV', 'AW', 'AX', 'AY', 'AZ', 'BA', 'BB', 'BC', 'BD', 'BE', 'BF', 'BG', 'BH', 'BI', 'BJ', 'BK', 'BL', 'BM', 'BN' ];
                    let allObservations = '';
                    for(const day in monthlyData.dailyEntries) {
                        const dayOfMonth = parseInt(day);
                        const entry = monthlyData.dailyEntries[dayOfMonth];
                        if (dayOfMonth >= 1) {
                            const amColIndex = (dayOfMonth - 1) * 2;
                            const pmColIndex = amColIndex + 1;
                            if (amColIndex < dayColumnsTemp.length && pmColIndex < dayColumnsTemp.length) {
                                const amCol = dayColumnsTemp[amColIndex];
                                const pmCol = dayColumnsTemp[pmColIndex];
                                if (entry.am.temp) { const tempValue = Math.round(parseFloat(entry.am.temp)); if (tempValue >= 5 && tempValue <= 31) worksheet.getCell(`${amCol}${10 + (31 - tempValue)}`).value = 'X'; }
                                if (entry.am.hum) { const humValue = Math.round(parseFloat(entry.am.hum)); if (humValue >= 49 && humValue <= 71) worksheet.getCell(`${amCol}${40 + (71 - humValue)}`).value = 'X'; }
                                if (entry.am.time) worksheet.getCell(`${amCol}66`).value = entry.am.time;
                                if (entry.pm.temp) { const tempValue = Math.round(parseFloat(entry.pm.temp)); if (tempValue >= 5 && tempValue <= 31) worksheet.getCell(`${pmCol}${10 + (31 - tempValue)}`).value = 'X'; }
                                if (entry.pm.hum) { const humValue = Math.round(parseFloat(entry.pm.hum)); if (humValue >= 49 && humValue <= 71) worksheet.getCell(`${pmCol}${40 + (71 - humValue)}`).value = 'X'; }
                                if (entry.pm.time) worksheet.getCell(`${pmCol}66`).value = entry.pm.time;
                            }
                        }
                        if(entry.observations) allObservations += `Día ${day}: ${entry.observations}\n`;
                    }
                    worksheet.getCell('B67').value = user ? `${user.firstName} ${user.lastName}` : '';
                    worksheet.getCell('N67').value = allObservations;
                } else if (selectedFormatId === 'waste') {
                    const monthName = format(new Date(monthId + '-02'), 'MMMM', { locale: es }).toUpperCase();
                    worksheet.getCell('C7').value = monthName;
                    worksheet.getCell('C8').value = year;
                    worksheet.getCell('G7').value = monthlyData.headerData?.vehicleId || vehicle.licensePlate;
                    worksheet.getCell('G8').value = monthlyData.headerData?.responsableName || (user ? `${user.firstName} ${user.lastName}`: 'N/A');
                    const wasteCategories = { "Residuos no Peligrosos": [ { id: "biodegradable", label: "Biodegradables (KG)", column: "C" }, { id: "reciclable", label: "Reciclables (KG)", column: "D" }, { id: "inerte", label: "Inertes (KG)", column: "E" }, ], "Residuos Infecciosos o de Riesgo Biológico": [ { id: "biosanitarios", label: "Biosanitarios (KG)", column: "F" }, { id: "cortopunzante", label: "Cortopunzantes (KG)", column: "G" }, ], "Residuos Químicos": [ { id: "farmacos", label: "Fármacos (KG)", column: "H" }, { id: "reactivos", label: "Reactivos (KG)", column: "I" }, ], };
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
                } else if (selectedFormatId === 'daily_control') {
                    const isTam = vehicle.vehicleType === 'TAM';
                    const itemMapping = isTam ? tamItemRowMapping : tabItemRowMapping;
                    const selectedMonthDate = new Date(`${year}-${String(month).padStart(2, '0')}-02`);
                    
                    if (isTam) {
                        worksheet.getCell('D4').value = user ? `${user.firstName} ${user.lastName}` : (monthlyData.headerData?.responsableName || '');
                        worksheet.getCell('Z4').value = format(selectedMonthDate, 'MMMM', { locale: es }).toUpperCase();
                        worksheet.getCell('AE4').value = year;
                        worksheet.getCell('D5').value = user?.codSds || (monthlyData.headerData?.sds || '');
                        worksheet.getCell('T5').value = vehicle.licensePlate;
                        worksheet.getCell('AG5').value = user?.codInt || (monthlyData.headerData?.codInt || '');
                    } else { // TAB
                        worksheet.getCell('C5').value = user ? `${user.firstName} ${user.lastName}` : (monthlyData.headerData?.responsableName || '');
                        worksheet.getCell('Y5').value = format(selectedMonthDate, 'MMMM', { locale: es }).toUpperCase();
                        worksheet.getCell('AD5').value = year;
                        worksheet.getCell('C6').value = user?.codSds || (monthlyData.headerData?.sds || '');
                        worksheet.getCell('S6').value = vehicle.licensePlate;
                        worksheet.getCell('AF6').value = user?.codInt || (monthlyData.headerData?.codInt || '');
                    }
                    
                    const tabColumns = ['D','E','F','G','H','I','J','K','L','M','N','O','P','Q','R','S','T','U','V','W','X','Y','Z','AA','AB','AC','AD','AE','AF','AG','AH'];
                    const tamColumns = ['E','F','G','H','I','J','K','L','M','N','O','P','Q','R','S','T','U','V','W','X','Y','Z','AA','AB','AC','AD','AE','AF','AG','AH','AI'];
                    const columns = isTam ? tamColumns : tabColumns;

                    const supplyItemsQuery = query(collection(firestore, 'supply_items'), where('placa', '==', vehicle.licensePlate));
                    const supplyItemsSnap = await getDocs(supplyItemsQuery);
                    
                    const idToOriginalNameMap = new Map<string, string>();
                    supplyItemsSnap.docs.forEach(doc => {
                        const item = doc.data() as SupplyItem;
                        idToOriginalNameMap.set(doc.id, item.name);
                    });

                    const kitDePartoItems = ['Pinza de Maguil (estéril)', 'Pinza Rochester (estéril)', 'Clip Umbilical', 'Batas desechables', 'Tijeras de material (estéril)', 'Pañal para bebe etapa 0', 'Pañal Adulto', 'Par de Guantes Quirurgicos', 'Gasas Esteril Pre-cortada', 'Perilla de Succión'];
                    const kitDeDerramesItems = ['Guantes de caucho', 'Gel solidificante de fluidos', 'Escobilla', 'Recogedor', 'Toallas de papel', 'Bolsas Rojas (Patógenos)', 'Precillas de Seguridad para sellar bolsas', 'monogafas para protección', 'Jeringa de 50 ml', 'Tapabocas'];
                
                    const findBestMatchRow = (itemName: string, mapping: { [key: string]: number }): number | null => {
                        const normalize = (str: string) => str.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9#\s]/g, '').replace(/\s+/g, ' ').trim();
                        
                        const normalizedItemName = normalize(itemName);
                        let bestMatch = { row: null as number | null, score: -1 };

                        for (const [templateName, row] of Object.entries(mapping)) {
                            const normalizedTemplateName = normalize(templateName);
                            
                            if (normalizedItemName === normalizedTemplateName) {
                                return row;
                            }

                            const itemWords = new Set(normalizedItemName.split(' '));
                            const templateWords = new Set(normalizedTemplateName.split(' '));
                            
                            const intersection = new Set([...itemWords].filter(x => templateWords.has(x)));
                            const union = new Set([...itemWords, ...templateWords]);
                            
                            const score = intersection.size / union.size;

                            if (score > bestMatch.score) {
                                bestMatch = { row, score };
                            }
                        }
                        return bestMatch.score > 0.5 ? bestMatch.row : null;
                    };

                    for (let day = 1; day <= 31; day++) {
                        const dailyEntry = monthlyData.dailyEntries?.[day];
                        const column = columns[day - 1];
                        if (!column || !dailyEntry || !dailyEntry.items) continue;

                        const stockByName: { [name: string]: number } = {};
                        for (const [itemId, stock] of Object.entries(dailyEntry.items)) {
                            const originalName = idToOriginalNameMap.get(itemId);
                            if (!originalName) continue;

                            let isKit = false;
                            if (/kit de parto/i.test(originalName)) {
                                isKit = true;
                                kitDePartoItems.forEach(kitItem => {
                                    stockByName[kitItem] = (stockByName[kitItem] || 0) + stock;
                                });
                            }
                            if (/kit de derrames/i.test(originalName)) {
                                isKit = true;
                                kitDeDerramesItems.forEach(kitItem => {
                                    stockByName[kitItem] = (stockByName[kitItem] || 0) + stock;
                                });
                            }
                            
                            if (!isKit) {
                                stockByName[originalName] = (stockByName[originalName] || 0) + stock;
                            }
                        }
                        
                        const stockByExcelRow = new Map<number, number>();
                        for(const [itemName, stock] of Object.entries(stockByName)) {
                            const row = findBestMatchRow(itemName, itemMapping);
                            if (row !== null) {
                                stockByExcelRow.set(row, (stockByExcelRow.get(row) || 0) + stock);
                            }
                        }
                        
                        for (const [row, totalStock] of stockByExcelRow.entries()) {
                            if (totalStock >= 0) {
                                worksheet.getCell(`${column}${row}`).value = totalStock;
                            }
                        }
                    }
                }

                const buffer = await workbook.xlsx.writeBuffer();
                blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
                fileName = `${reportMeta.template.replace('.xlsx', '')}_${vehicle.licensePlate}_${monthId}.xlsx`;
                break;
            }

            case 'invima_dispositivos':
            case 'invima_medicamentos':
            case 'invima_reactivos':
            case 'invima_varios': {
                 let user: UserProfile | null = null;
                 const auxiliaryId = vehicle.assignedAuxiliaryIds?.[0]; // Assuming first auxiliary
                 if (auxiliaryId) {
                    const userRef = doc(firestore, 'users', auxiliaryId);
                    const userSnap = await getDoc(userRef);
                    if (userSnap.exists()) {
                        user = userSnap.data() as UserProfile;
                    }
                 }
                 
                 const itemsQuery = query(collection(firestore, 'supply_items'), where('placa', '==', vehicle.licensePlate));
                 const lotsQuery = query(collection(firestore, 'inventory_lots'), where('placa', '==', vehicle.licensePlate));
                 const categoriesQuery = collection(firestore, 'supply_categories');

                 const [supplyItemsSnap, inventoryLotsSnap, categoriesSnap] = await Promise.all([ getDocs(itemsQuery), getDocs(lotsQuery), getDocs(categoriesQuery) ]);

                 const supplyItems = supplyItemsSnap.docs.map(d => ({...d.data() as SupplyItem, id: d.id}));
                 const inventoryLots = inventoryLotsSnap.docs.map(d => d.data() as InventoryLot);
                 const categories = categoriesSnap.docs.map(d => d.data() as SupplyCategory);
                 
                 const categoryMap = new Map(categories.map(c => [c.id, c.name]));
                 const allItems: SupplyVariant[] = supplyItems.map(item => ({
                    ...item,
                    lotes: inventoryLots.filter(lot => lot.supplyItemId === item.id),
                    categoryName: categoryMap.get(item.supplyCategoryId) || 'Desconocido'
                 }));

                const categoryMeta = {
                    invima_dispositivos: { name: 'Dispositivos Medicos', template: 'INVIMA.DISPOSITIVOS.MEDICOS.xlsx' },
                    invima_medicamentos: { name: 'Medicamentos', template: 'INVIMA.MEDICAMENTOS.xlsx' },
                    invima_varios: { name: 'Varios', template: 'INVIMA.VARIOS.xlsx' },
                    invima_reactivos: { name: 'Reactivos', template: 'INVIMA.REACTIVOS.xlsx' },
                }[selectedFormatId];
                
                if (!categoryMeta) throw new Error('Metadatos de reporte INVIMA no encontrados');
                
                const itemsToExport = allItems.filter(item => item.categoryName === categoryMeta.name);
                if (itemsToExport.length === 0) throw new Error(`No hay insumos en la categoría '${categoryMeta.name}' para este vehículo.`);

                const templateName = categoryMeta.template;
                const response = await fetch(`/templates/${templateName}`);
                if (!response.ok) throw new Error(`Plantilla no encontrada: ${templateName}`);
                const arrayBuffer = await response.arrayBuffer();
                const workbook = new ExcelJS.Workbook();
                await workbook.xlsx.load(arrayBuffer);
                const worksheet = workbook.worksheets[0];
                
                const parseDate = (dateStr?: string) => {
                    if (!dateStr || dateStr === 'N/A') return null;
                    const date = new Date(dateStr + 'T00:00:00');
                    return isNaN(date.getTime()) ? null : date;
                };

                let rowIndex = 0;
                
                if (selectedFormatId === 'invima_dispositivos') {
                    worksheet.getCell('B7').value = format(now, 'MMMM', { locale: es }).toUpperCase();
                    worksheet.getCell('E7').value = now.getFullYear();
                    worksheet.getCell('H7').value = vehicle.cardIdentifier;
                    worksheet.getCell('K7').value = user?.codSds || '';
                    worksheet.getCell('N7').value = vehicle.licensePlate;
                    worksheet.getCell('Q7').value = user ? `${user.firstName} ${user.lastName}` : '';
                    worksheet.getCell('U7').value = user?.docNumber || '';

                    for (const item of itemsToExport) {
                        const lots = item.lotes.length > 0 ? item.lotes : [{} as InventoryLot];
                        for(const lote of lots) {
                            const row = 13 + rowIndex * 2;
                            worksheet.getCell(`A${row}`).value = parseDate(item.fechaRegistro);
                            worksheet.getCell(`C${row}`).value = item.name;
                            worksheet.getCell(`F${row}`).value = item.marca;
                            worksheet.getCell(`I${row}`).value = item.serie;
                            worksheet.getCell(`L${row}`).value = item.presentacionComercial;
                            worksheet.getCell(`O${row}`).value = item.registroInvima;
                            worksheet.getCell(`Q${row}`).value = item.claseRiesgo;
                            worksheet.getCell(`R${row}`).value = item.vidaUtil;
                            worksheet.getCell(`S${row}`).value = lote.lotNumber || '';
                            worksheet.getCell(`U${row}`).value = lote.currentQuantity !== undefined ? Number(lote.currentQuantity) : null;
                            worksheet.getCell(`V${row}`).value = parseDate(lote.expirationDate);
                            rowIndex++;
                        }
                    }
                } else if (selectedFormatId === 'invima_medicamentos') {
                    worksheet.getCell('B7').value = format(now, 'MMMM', { locale: es }).toUpperCase();
                    worksheet.getCell('E7').value = now.getFullYear();
                    worksheet.getCell('H7').value = vehicle.cardIdentifier;
                    worksheet.getCell('K7').value = user?.codSds || '';
                    worksheet.getCell('N7').value = vehicle.licensePlate;
                    worksheet.getCell('R7').value = user ? `${user.firstName} ${user.lastName}` : '';
                    worksheet.getCell('W7').value = user?.docNumber || '';

                     for (const item of itemsToExport) {
                        const lots = item.lotes.length > 0 ? item.lotes : [{} as InventoryLot];
                        for (const lote of lots) {
                            const row = 13 + rowIndex * 2;
                            worksheet.getCell(`A${row}`).value = parseDate(item.fechaRegistro);
                            worksheet.getCell(`C${row}`).value = item.name;
                            worksheet.getCell(`F${row}`).value = item.principioActivo;
                            worksheet.getCell(`I${row}`).value = item.formaFarmaceutica;
                            worksheet.getCell(`L${row}`).value = item.concentracion;
                            worksheet.getCell(`O${row}`).value = lote.lotNumber || '';
                            worksheet.getCell(`Q${row}`).value = parseDate(lote.expirationDate);
                            worksheet.getCell(`S${row}`).value = item.unitOfMeasure;
                            worksheet.getCell(`T${row}`).value = item.presentacionComercial;
                            worksheet.getCell(`V${row}`).value = item.registroInvima;
                            worksheet.getCell(`X${row}`).value = lote.currentQuantity !== undefined ? Number(lote.currentQuantity) : null;
                            rowIndex++;
                        }
                    }
                } else if (selectedFormatId === 'invima_varios') {
                    worksheet.getCell('B7').value = format(now, 'MMMM', { locale: es }).toUpperCase();
                    worksheet.getCell('E7').value = now.getFullYear();
                    worksheet.getCell('H7').value = vehicle.cardIdentifier;
                    worksheet.getCell('K7').value = user?.codSds || '';
                    worksheet.getCell('N7').value = vehicle.licensePlate;
                    worksheet.getCell('Q7').value = user ? `${user.firstName} ${user.lastName}` : '';
                    worksheet.getCell('U7').value = user?.docNumber || '';

                    for (const item of itemsToExport) {
                        const lots = item.lotes.length > 0 ? item.lotes : [{} as InventoryLot];
                        for(const lote of lots) {
                            const row = 13 + rowIndex * 2;
                            worksheet.getCell(`A${row}`).value = parseDate(item.fechaRegistro);
                            worksheet.getCell(`C${row}`).value = item.name;
                            worksheet.getCell(`I${row}`).value = item.presentacionComercial;
                            worksheet.getCell(`L${row}`).value = item.serie;
                            worksheet.getCell(`O${row}`).value = item.registroInvima;
                            worksheet.getCell(`Q${row}`).value = item.claseRiesgo;
                            worksheet.getCell(`S${row}`).value = lote.lotNumber || '';
                            worksheet.getCell(`U${row}`).value = lote.currentQuantity !== undefined ? Number(lote.currentQuantity) : null;
                            worksheet.getCell(`V${row}`).value = parseDate(lote.expirationDate);
                            rowIndex++;
                        }
                    }
                } else if (selectedFormatId === 'invima_reactivos') {
                    worksheet.getCell('B7').value = format(now, 'MMMM', { locale: es }).toUpperCase();
                    worksheet.getCell('E7').value = now.getFullYear();
                    worksheet.getCell('H7').value = vehicle.cardIdentifier;
                    worksheet.getCell('K7').value = user?.codSds || '';
                    worksheet.getCell('N7').value = vehicle.licensePlate;
                    worksheet.getCell('Q7').value = user ? `${user.firstName} ${user.lastName}` : '';
                    worksheet.getCell('U7').value = user?.docNumber || '';
                    
                    for (const item of itemsToExport) {
                        const lots = item.lotes.length > 0 ? item.lotes : [{} as InventoryLot];
                        for(const lote of lots) {
                            const row = 13 + rowIndex * 2;
                            worksheet.getCell(`A${row}`).value = parseDate(item.fechaRegistro);
                            worksheet.getCell(`B${row}`).value = item.name;
                            worksheet.getCell(`C${row}`).value = item.marca;
                            worksheet.getCell(`D${row}`).value = item.presentacionComercial;
                            worksheet.getCell(`E${row}`).value = item.registroInvima;
                            worksheet.getCell(`F${row}`).value = item.claseRiesgo;
                            worksheet.getCell(`G${row}`).value = item.vidaUtil;
                            worksheet.getCell(`H${row}`).value = lote.lotNumber || '';
                            worksheet.getCell(`I${row}`).value = lote.currentQuantity !== undefined ? Number(lote.currentQuantity) : null;
                            worksheet.getCell(`J${row}`).value = parseDate(lote.expirationDate);
                            rowIndex++;
                        }
                    }
                }
                const buffer = await workbook.xlsx.writeBuffer();
                blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
                fileName = `${templateName.replace('.xlsx', '')}_${vehicle.licensePlate}_${format(now, 'yyyy-MM-dd')}.xlsx`;
                break;
            }

            default:
                throw new Error(`La exportación para '${selectedFormat?.name}' aún no está implementada.`);
        }
        
        if (blob) {
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = fileName;
            document.body.appendChild(a);
            a.click();
            window.URL.revokeObjectURL(url);
            a.remove();
            toast({ title: 'Exportación Exitosa', description: `Se ha generado el reporte ${selectedFormat?.name}.` });
        } else {
             throw new Error('No se pudo generar el archivo blob.');
        }

    } catch (error) {
      console.error("Error generating report:", error);
      toast({
        variant: "destructive",
        title: "Error al generar reporte",
        description: (error as Error).message || 'No se pudo generar el archivo Excel.',
      });
    } finally {
      setIsGenerating(false);
    }
  };
  
  const years = Array.from({length: 5}, (_, i) => now.getFullYear() - i);
  const months = Array.from({length: 12}, (_, i) => ({ value: String(i + 1), label: new Date(now.getFullYear(), i, 1).toLocaleString('es-CO', { month: 'long' }) }));

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Generar Reporte de Formatos</DialogTitle>
          <DialogDescription>
            Seleccione la móvil, el formato y el período que desea descargar.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-4">
          <div className="space-y-2">
            <Label>Móvil</Label>
            <Select value={selectedVehicleId} onValueChange={setSelectedVehicleId}>
              <SelectTrigger>
                <SelectValue placeholder="Seleccione una móvil" />
              </SelectTrigger>
              <SelectContent>
                {sortedVehicles?.map(v => <SelectItem key={v.id} value={v.id}>{v.cardIdentifier} ({v.licensePlate})</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Formato</Label>
            <Select value={selectedFormatId} onValueChange={setSelectedFormatId}>
              <SelectTrigger>
                <SelectValue placeholder="Seleccione un formato" />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(reportGroups).map(([groupName, groupItems]) => (
                  <SelectGroup key={groupName}>
                    <SelectLabel>{groupName}</SelectLabel>
                    {groupItems.map(f => <SelectItem key={f.id} value={f.id}>{f.name}</SelectItem>)}
                  </SelectGroup>
                ))}
              </SelectContent>
            </Select>
          </div>

          {selectedFormat?.type === 'monthly' && (
            <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                    <Label>Mes</Label>
                    <Select value={month} onValueChange={setMonth}>
                        <SelectTrigger><SelectValue/></SelectTrigger>
                        <SelectContent>
                            {months.map(m => <SelectItem key={m.value} value={m.value}>{m.label}</SelectItem>)}
                        </SelectContent>
                    </Select>
                </div>
                 <div className="space-y-2">
                    <Label>Año</Label>
                    <Select value={year} onValueChange={setYear}>
                        <SelectTrigger><SelectValue/></SelectTrigger>
                        <SelectContent>
                            {years.map(y => <SelectItem key={y} value={String(y)}>{y}</SelectItem>)}
                        </SelectContent>
                    </Select>
                </div>
            </div>
          )}
        </div>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
          <Button type="button" onClick={handleDownload} disabled={isGenerating}>
            {isGenerating ? <Loader2 className="mr-2 h-4 w-4 animate-spin"/> : <Download className="mr-2 h-4 w-4" />}
            Descargar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
