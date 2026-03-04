'use client';

import { useMemo, useState } from 'react';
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
import { useMockAuth } from '@/contexts/MockAuthContext';
import { users, vehicles } from '@/lib/mock-data';
import { tabChecklist, tamChecklist, Equipment, ChecklistItem as ChecklistItemType } from '@/lib/biomedical-checklist-data';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { Textarea } from '@/components/ui/textarea';
import { Download } from 'lucide-react';
import { tabBiomedicalMapping, tamBiomedicalMapping } from '@/lib/biomedical-export-mapping';

const userNames: Record<string, string> = {
  admin: 'Carlos Diaz',
  auxiliary: 'Maria Rojas',
  driver: 'Juan Perez',
  warehouse: 'Luisa Gomez',
};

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

const ChecklistItem = ({ equipmentId, check, value, onChange }: { equipmentId: string, check: ChecklistItemType, value?: ChecklistValue, onChange: (equipmentId: string, checkId: string, value: ChecklistValue) => void }) => {
    const uniqueGroupId = `${equipmentId}-${check.id}`;
    return (
        <div className="flex items-center justify-between rounded-lg border p-4">
            <Label htmlFor={uniqueGroupId} className="font-medium flex-1 pr-4 normal-case">{check.label}</Label>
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
                <Label htmlFor={`${equipmentId}-${detail}`} className="text-xs normal-case">{detail}</Label>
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
    const { role } = useMockAuth();
    const { toast } = useToast();
    const [equipmentDetails, setEquipmentDetails] = useState<EquipmentDetailState>({});
    const [checklistValues, setChecklistValues] = useState<ChecklistValueState>({});
    const [observations, setObservations] = useState('');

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
    
    const { currentUser, assignedVehicle } = useMemo(() => {
        if (!role || !userNames[role]) return { currentUser: null, assignedVehicle: null };
        const currentUserName = userNames[role];
        const user = users.find(u => u.name === currentUserName);
        if (!user) return { currentUser: null, assignedVehicle: null };
        const userLastName = currentUserName.split(' ')[1]?.toUpperCase();
        const vehicle = vehicles.find(v => v.personnel.includes(userLastName));
        return { currentUser: user, assignedVehicle: vehicle || null };
    }, [role]);

    const vehicleType = assignedVehicle?.type || 'TAB';
    const checklistData = vehicleType === 'TAM' ? tamChecklist : tabChecklist;
    
    const handleExportBiomedical = async () => {
      if (!currentUser || !assignedVehicle) {
        toast({ variant: "destructive", title: "Error", description: "No se pueden cargar los datos del usuario o del vehículo." });
        return;
      }

      const isTam = assignedVehicle.type === 'TAM';
      const templateName = isTam ? 'equipos.biomedicos.TAM.xlsx' : 'equipos.biomedicos.TAB.xlsx';
      const mapping = isTam ? tamBiomedicalMapping : tabBiomedicalMapping;
    
      try {
        const response = await fetch(`/templates/${templateName}`);
        if (!response.ok) throw new Error(`Plantilla no encontrada: ${templateName}`);
        
        const arrayBuffer = await response.arrayBuffer();
        const workbook = new ExcelJS.Workbook();
        await workbook.xlsx.load(arrayBuffer);
        const worksheet = workbook.worksheets[0];

        const now = new Date();
        worksheet.getCell(mapping.header.mes).value = now.toLocaleString('es-CO', { month: 'long' }).toUpperCase();
        worksheet.getCell(mapping.header.año).value = now.getFullYear();
        worksheet.getCell(mapping.header.responsable).value = currentUser.name;
        worksheet.getCell(mapping.header.sds).value = currentUser.codSds;
        worksheet.getCell(mapping.header.codInt).value = currentUser.codInt;
        worksheet.getCell(mapping.header.placas).value = assignedVehicle.plate;
        worksheet.getCell(mapping.header.firma).value = currentUser.name;
        worksheet.getCell(mapping.header.observaciones).value = observations;

        const dayIndex = now.getDate() - 1;
        if (dayIndex >= 0 && dayIndex < mapping.days.columns.length) {
          const dayColumn = mapping.days.columns[dayIndex];

          for (const equipment of checklistData) {
            const equipmentId = equipment.id;
            const equipmentMap = mapping.equipment[equipmentId as keyof typeof mapping.equipment];
            if (!equipmentMap) continue;

            const details = equipmentDetails[equipmentId] || {};
            for (const [detailName, cell] of Object.entries(equipmentMap.details)) {
              if (details[detailName]) {
                worksheet.getCell(cell).value = details[detailName];
              }
            }

            const checks = checklistValues[equipmentId] || {};
            for (const check of equipment.checks) {
              const checkId = check.id;
              const checkMap = equipmentMap.checks[checkId as keyof typeof equipmentMap.checks];
              const checkValue = checks[checkId];
              if (checkMap && checkValue) {
                if (checkValue === 'si') {
                  worksheet.getCell(`${dayColumn}${checkMap.siRow}`).value = 'X';
                } else if (checkValue === 'no') {
                  worksheet.getCell(`${dayColumn}${checkMap.noRow}`).value = 'X';
                }
              }
            }
          }
        }

        const buffer = await workbook.xlsx.writeBuffer();
        const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${templateName.replace('.xlsx', '')}_${assignedVehicle.id}_${now.toISOString().split('T')[0]}.xlsx`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        a.remove();
        toast({ title: "Exportación Exitosa", description: `Se ha generado el checklist para ${templateName}.` });
      } catch (error) {
        console.error("Error exporting biomedical checklist:", error);
        toast({ variant: "destructive", title: "Error de Exportación", description: "No se pudo generar el archivo Excel." });
      }
    };

  return (
    <div className="flex flex-col gap-6">
       <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold font-headline">Checklist de Equipos Biomédicos (Móvil {vehicleType})</h1>
            <p className="text-muted-foreground">Complete el checklist para cada equipo. Marque 'SI' o 'NO' para cada ítem de inspección.</p>
          </div>
          <Button onClick={handleExportBiomedical}>
            <Download className="mr-2 h-4 w-4" />
            Exportar Checklist
          </Button>
      </div>
      
      <Accordion type="single" collapsible className="w-full" defaultValue={checklistData[0]?.id}>
        {checklistData.map((equipment: Equipment) => (
             <AccordionItem value={equipment.id} key={equipment.id}>
                <AccordionTrigger>{equipment.name}</AccordionTrigger>
                <AccordionContent>
                    <Card>
                        <CardHeader>
                            <CardTitle className="text-base">Detalles del Equipo</CardTitle>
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
          <CardTitle>Observaciones Generales</CardTitle>
        </CardHeader>
        <CardContent>
          <Textarea 
            placeholder="Añada cualquier observación relevante sobre el estado o funcionamiento de los equipos..." 
            rows={4} 
            className="normal-case"
            value={observations}
            onChange={(e) => setObservations(e.target.value)}
          />
        </CardContent>
      </Card>


      <div className="flex justify-end">
        <Button size="lg">Guardar Checklist Biomédico</Button>
      </div>
    </div>
  );
}
