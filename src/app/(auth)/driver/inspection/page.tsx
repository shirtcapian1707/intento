'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Upload } from 'lucide-react';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/components/ui/tabs';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { inspectionSections } from '@/lib/driver-inspection-data';
import { Badge } from '@/components/ui/badge';

const InspectionRadioGroup = ({ label }: { label: string }) => {
  const id = label.toLowerCase().replace(/[^a-z0-9]/g, '-');
  return (
    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between rounded-lg border p-3 gap-4">
      <Label htmlFor={id} className="text-sm font-medium flex-1 pr-4 normal-case leading-tight">
        {label}
      </Label>
      <RadioGroup id={id} className="flex gap-4 items-center">
        <div className="flex items-center space-x-2">
          <RadioGroupItem value="b" id={`${id}-b`} />
          <Label htmlFor={`${id}-b`} className="font-normal text-sm">B</Label>
        </div>
        <div className="flex items-center space-x-2">
          <RadioGroupItem value="r" id={`${id}-r`} />
          <Label htmlFor={`${id}-r`} className="font-normal text-sm">R</Label>
        </div>
        <div className="flex items-center space-x-2">
          <RadioGroupItem value="m" id={`${id}-m`} />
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
  const [soatDate, setSoatDate] = useState('');
  const [tecnomecanicaDate, setTecnomecanicaDate] = useState('');
  
  type Status = 'VIGENTE' | 'NO VIGENTE' | null;

  const [soatStatus, setSoatStatus] = useState<Status>(null);
  const [tecnomecanicaStatus, setTecnomecanicaStatus] = useState<Status>(null);
  
  const checkDateStatus = (dateString: string): Status => {
    if (!dateString) return null;
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const parts = dateString.split('-').map(Number);
    const expirationDate = new Date(parts[0], parts[1] - 1, parts[2]);

    return expirationDate >= today ? 'VIGENTE' : 'NO VIGENTE';
  };

  useEffect(() => {
    setSoatStatus(checkDateStatus(soatDate));
  }, [soatDate]);

  useEffect(() => {
    setTecnomecanicaStatus(checkDateStatus(tecnomecanicaDate));
  }, [tecnomecanicaDate]);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold font-headline">Inspección Preoperacional de Vehículo</h1>
        <p className="text-muted-foreground">Complete todos los apartados de la inspección.</p>
      </div>

      <Tabs defaultValue="info" className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="info">INFORMACIÓN GENERAL</TabsTrigger>
          <TabsTrigger value="inspection">INSPECCIÓN</TabsTrigger>
          <TabsTrigger value="observations">OBSERVACIONES Y FOTOS</TabsTrigger>
        </TabsList>
        
        <TabsContent value="info">
          <Card className="mt-4">
            <CardHeader>
              <CardTitle>Encabezado</CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              <div className="space-y-2"><Label>PLACA</Label><Input /></div>
              <div className="space-y-2"><Label>MARCA</Label><Input /></div>
              <div className="space-y-2"><Label>LINEA</Label><Input /></div>
              <div className="space-y-2"><Label>MODELO</Label><Input /></div>
              <div className="space-y-2"><Label>CILINDRAJE</Label><Input /></div>
              <div className="space-y-2"><Label>SERVICIO</Label><Input /></div>
              <div className="space-y-2"><Label>CLASE VEHICULO</Label><Input /></div>
              <div className="space-y-2"><Label>COMBUSTIBLE</Label><Input /></div>
              <div className="space-y-2"><Label>TIPO CARROCERIA</Label><Input /></div>
              <div className="space-y-2"><Label>NÚMERO DE TARJETA DE PROPIEDAD</Label><Input /></div>
              <div className="space-y-2"><Label>NOMBRE CONDUCTOR</Label><Input /></div>
              <div className="space-y-2"><Label>TIPO Y NÚMERO DE IDENTIFICACIÓN CONDUCTOR</Label><Input /></div>
              <div className="space-y-2"><Label>MES</Label><Input /></div>
              <div className="space-y-2"><Label>AÑO</Label><Input /></div>
              <div className="space-y-2"><Label>SDS</Label><Input /></div>
              <div className="space-y-2"><Label>COD INT.</Label><Input /></div>
              <div className="space-y-2"><Label>TRACCIÓN DEL VEHÍCULO</Label>
                <Select><SelectTrigger><SelectValue placeholder="SELECCIONE..." /></SelectTrigger><SelectContent><SelectItem value="4x4">4X4</SelectItem><SelectItem value="4x2">4X2</SelectItem></SelectContent></Select>
              </div>
              <div className="space-y-2"><Label>TIPO AMBULANCIA</Label>
                <Select><SelectTrigger><SelectValue placeholder="SELECCIONE..." /></SelectTrigger><SelectContent><SelectItem value="TAB">TAB</SelectItem><SelectItem value="TAM">TAM</SelectItem><SelectItem value="TAM-N">TAM-N</SelectItem></SelectContent></Select>
              </div>
              <div className="space-y-2"><Label>KILOMETRAJE INICIAL MES</Label><Input type="number"/></div>
              
              <div className="space-y-2"><Label>SOAT</Label><Input /></div>
              <div className="space-y-2">
                <Label>FECHA DE VENCIMIENTO SOAT</Label>
                <div className="flex items-center gap-2">
                   <Input 
                    type="date"
                    value={soatDate}
                    onChange={(e) => setSoatDate(e.target.value)}
                  />
                  {soatStatus && (
                    <Badge variant={soatStatus === 'VIGENTE' ? 'success' : 'destructive'}>
                      {soatStatus}
                    </Badge>
                  )}
                </div>
              </div>
              <div className="space-y-2"><Label>ASEGURADORA</Label><Input /></div>

              <div className="space-y-2"><Label>TECNOMECANICA</Label><Input /></div>
              <div className="space-y-2">
                <Label>FECHA DE VENCIMIENTO TECNOMECANICA</Label>
                <div className="flex items-center gap-2">
                  <Input 
                    type="date" 
                    value={tecnomecanicaDate}
                    onChange={(e) => setTecnomecanicaDate(e.target.value)}
                  />
                  {tecnomecanicaStatus && (
                    <Badge variant={tecnomecanicaStatus === 'VIGENTE' ? 'success' : 'destructive'}>
                      {tecnomecanicaStatus}
                    </Badge>
                  )}
                </div>
              </div>
              <div className="space-y-2"><Label>CDA</Label><Input /></div>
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
              <Accordion type="single" collapsible className="w-full">
                {Object.entries(inspectionSections).map(([section, items]) => (
                  <AccordionItem value={section} key={section}>
                    <AccordionTrigger>{section}</AccordionTrigger>
                    <AccordionContent className="space-y-3">
                      {items.map((item) => <InspectionRadioGroup key={item} label={item} />)}
                    </AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
              <div className="mt-6 space-y-2">
                <Label>KILOMETRAJE DE INCIO DE TURNO</Label>
                <Input type="number" />
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="observations">
          <Card className="mt-4">
            <CardHeader>
              <CardTitle>Observaciones y Evidencia Fotográfica</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div>
                <Label htmlFor="observaciones">OBSERVACIONES</Label>
                <Textarea id="observaciones" placeholder="DEScriba cualquier anomalía encontrada..." rows={5} className="mt-2 normal-case" />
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
        <Button type="submit" size="lg">Enviar Inspección</Button>
      </div>
    </div>
  );
}
