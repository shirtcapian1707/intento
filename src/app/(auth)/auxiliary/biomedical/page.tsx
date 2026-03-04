'use client';

import { useMemo } from 'react';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useMockAuth } from '@/contexts/MockAuthContext';
import { users, vehicles } from '@/lib/mock-data';
import { tabChecklist, tamChecklist, Equipment } from '@/lib/biomedical-checklist-data';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

const userNames: Record<string, string> = {
  admin: 'Carlos Diaz',
  auxiliary: 'Maria Rojas',
  driver: 'Juan Perez',
  warehouse: 'Luisa Gomez',
};

const ChecklistItem = ({ id, label }: { id: string, label: string }) => (
    <div className="flex items-center justify-between rounded-lg border p-4">
        <Label htmlFor={id} className="font-medium flex-1 pr-4 normal-case">{label}</Label>
        <div className="flex items-center gap-4">
            <div className="flex items-center space-x-2">
                <Checkbox id={`${id}-si`} />
                <Label htmlFor={`${id}-si`}>SI</Label>
            </div>
            <div className="flex items-center space-x-2">
                <Checkbox id={`${id}-no`} />
                <Label htmlFor={`${id}-no`}>NO</Label>
            </div>
        </div>
    </div>
);

const EquipmentDetails = ({ details }: { details: string[] }) => (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
        {details.map(detail => (
            <div key={detail} className="space-y-1.5">
                <Label htmlFor={detail.toLowerCase().replace(/ /g, '-')} className="text-xs normal-case">{detail}</Label>
                <Input id={detail.toLowerCase().replace(/ /g, '-')} placeholder={detail} />
            </div>
        ))}
    </div>
);

export default function BiomedicalPage() {
    const { role } = useMockAuth();
    
    const vehicleType = useMemo(() => {
        if (!role || !userNames[role]) return 'TAB';
        const currentUserName = userNames[role];
        const userLastName = currentUserName.split(' ')[1]?.toUpperCase();
        if (!userLastName) return 'TAB';

        const assignedVehicle = vehicles.find(v => v.personnel.includes(userLastName));
        return assignedVehicle?.type || 'TAB'; // Default to TAB if not found
    }, [role]);

    const checklistData = vehicleType === 'TAM' ? tamChecklist : tabChecklist;
  
  return (
    <div className="flex flex-col gap-6">
       <div>
        <h1 className="text-2xl font-bold font-headline">Checklist de Equipos Biomédicos (Móvil {vehicleType})</h1>
        <p className="text-muted-foreground">Complete el checklist para cada equipo. Marque 'SI' o 'NO' para cada ítem de inspección.</p>
      </div>
      
      <Accordion type="single" collapsible className="w-full">
        {checklistData.map((equipment: Equipment) => (
             <AccordionItem value={equipment.id} key={equipment.id}>
                <AccordionTrigger>{equipment.name}</AccordionTrigger>
                <AccordionContent>
                    <Card>
                        <CardHeader>
                            <CardTitle className="text-base">Detalles del Equipo</CardTitle>
                        </CardHeader>
                        <CardContent>
                             <EquipmentDetails details={equipment.details} />
                             <div className="space-y-4">
                                {equipment.checks.map(check => (
                                    <ChecklistItem key={check.id} id={check.id} label={check.label} />
                                ))}
                            </div>
                        </CardContent>
                    </Card>
                </AccordionContent>
            </AccordionItem>
        ))}
      </Accordion>

      <div className="flex justify-end">
        <Button size="lg">Guardar Checklist Biomédico</Button>
      </div>
    </div>
  );
}
