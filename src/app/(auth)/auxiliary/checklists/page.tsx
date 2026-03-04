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
import { Textarea } from "@/components/ui/textarea";

const biomedicalItems = [
  "MONITOR DE SIGNOS VITALES", "BOMBA DE INFUSIÓN", "DESFIBRILADOR", "VENTILADOR DE TRANSPORTE"
];

const wasteItems = [
  "RECOLECCIÓN RESIDUOS PELIGROSOS", "RECOLECCIÓN RESIDUOS COMUNES", "LIMPIEZA CONTENEDORES"
];

export default function ChecklistsPage() {
  return (
    <div className="flex flex-col gap-6">
       <div>
        <h1 className="text-2xl font-bold font-headline">Checklists Diarios</h1>
        <p className="text-muted-foreground">Complete todos los formularios requeridos para su turno.</p>
      </div>
      
      <Accordion type="single" collapsible className="w-full">
        <AccordionItem value="biomedical">
          <AccordionTrigger>Equipos Biomédicos</AccordionTrigger>
          <AccordionContent className="space-y-4">
            {biomedicalItems.map(item => (
              <div key={item} className="flex items-center justify-between rounded-lg border p-4">
                <Label htmlFor={item} className="font-medium">{item}</Label>
                <div className="flex items-center gap-4">
                  <div className="flex items-center space-x-2">
                    <Checkbox id={`${item}-ok`} />
                    <Label htmlFor={`${item}-ok`}>OK</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Checkbox id={`${item}-no-ok`} />
                    <Label htmlFor={`${item}-no-ok`}>NO OK</Label>
                  </div>
                </div>
              </div>
            ))}
            <Textarea placeholder="Observaciones sobre equipos biomédicos..." />
          </AccordionContent>
        </AccordionItem>
        <AccordionItem value="temperature">
          <AccordionTrigger>Control de Temperatura y Humedad</AccordionTrigger>
          <AccordionContent className="space-y-4">
             <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="temp-nevera">Temperatura Nevera (°C)</Label>
                  <Input id="temp-nevera" placeholder="2.0 - 8.0" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="temp-ambiente">Temperatura Ambiente (°C)</Label>
                  <Input id="temp-ambiente" placeholder="15.0 - 25.0" />
                </div>
             </div>
             <Textarea placeholder="Observaciones de temperatura y humedad..." />
          </AccordionContent>
        </AccordionItem>
        <AccordionItem value="waste">
          <AccordionTrigger>Gestión de Residuos</AccordionTrigger>
          <AccordionContent className="space-y-4">
            {wasteItems.map(item => (
              <div key={item} className="flex items-center gap-4 rounded-lg border p-4">
                <Checkbox id={item} />
                <Label htmlFor={item} className="font-medium flex-1">{item}</Label>
              </div>
            ))}
            <Textarea placeholder="Observaciones de gestión de residuos..." />
          </AccordionContent>
        </AccordionItem>
        <AccordionItem value="oxygen">
          <AccordionTrigger>Niveles de Oxígeno</AccordionTrigger>
          <AccordionContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="o2-main">Bala Principal (PSI)</Label>
                  <Input id="o2-main" placeholder="Ej: 1800" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="o2-backup">Bala de Respaldo (PSI)</Label>
                  <Input id="o2-backup" placeholder="Ej: 2000" />
                </div>
             </div>
             <Textarea placeholder="Observaciones de niveles de oxígeno..." />
          </AccordionContent>
        </AccordionItem>
      </Accordion>

      <div className="flex justify-end">
        <Button size="lg">Guardar todos los Checklists</Button>
      </div>
    </div>
  );
}
