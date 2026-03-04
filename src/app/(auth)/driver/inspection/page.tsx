import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Separator } from "@/components/ui/separator";
import { Upload } from "lucide-react";
import Image from "next/image";
import { placeholderImages } from "@/lib/placeholder-images.json";

const checklistSections = {
  "Información General": [
    { id: "nombre-conductor", label: "Nombre del Conductor", type: "text" },
    { id: "fecha", label: "Fecha", type: "date" },
    { id: "placa-vehiculo", label: "Placa del Vehículo", type: "text" },
    { id: "kilometraje", label: "Kilometraje", type: "number" },
  ],
  "Luces": [
    { id: "luces-altas", label: "Luces Altas" },
    { id: "luces-bajas", label: "Luces Bajas" },
    { id: "direccionales", label: "Direccionales" },
    { id: "luces-parqueo", label: "Luces de Parqueo" },
  ],
  "Niveles de Fluidos": [
    { id: "nivel-aceite", label: "Nivel de Aceite" },
    { id: "nivel-refrigerante", label: "Nivel de Refrigerante" },
    { id: "liquido-frenos", label: "Líquido de Frenos" },
  ],
  "Llantas": [
    { id: "presion-delanteras", label: "Presión Llantas Delanteras" },
    { id: "presion-traseras", label: "Presión Llantas Traseras" },
    { id: "estado-repuesto", label: "Estado Llanta de Repuesto" },
  ],
  "Equipo de Seguridad": [
    { id: "extintor", label: "Extintor" },
    { id: "botiquin", label: "Botiquín" },
    { id: "equipo-carretera", label: "Equipo de Carretera" },
  ],
};

const vehiclePhoto = placeholderImages.find(p => p.id === 'vehicle-photo');

export default function InspectionPage() {
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold font-headline">Inspección Preoperacional de Vehículo</h1>
        <p className="text-muted-foreground">Complete todos los campos. Marque 'B' para bueno y 'M' para malo.</p>
      </div>

      <form className="space-y-8">
        {Object.entries(checklistSections).map(([section, items]) => (
          <Card key={section}>
            <CardHeader>
              <CardTitle>{section}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {section === "Información General" ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {items.map(item => (
                    <div key={item.id} className="space-y-2">
                      <Label htmlFor={item.id}>{item.label}</Label>
                      <Input id={item.id} type={item.type} placeholder={item.label} />
                    </div>
                  ))}
                </div>
              ) : (
                items.map(item => (
                  <div key={item.id} className="flex items-center justify-between rounded-lg border p-4">
                    <Label htmlFor={item.id} className="font-medium">{item.label}</Label>
                    <div className="flex items-center gap-4">
                      <div className="flex items-center space-x-2">
                        <Checkbox id={`${item.id}-b`} />
                        <Label htmlFor={`${item.id}-b`}>B</Label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Checkbox id={`${item.id}-m`} />
                        <Label htmlFor={`${item.id}-m`}>M</Label>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        ))}

        <Card>
          <CardHeader>
            <CardTitle>Observaciones y Evidencia Fotográfica</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div>
              <Label htmlFor="observaciones">Observaciones Adicionales</Label>
              <Textarea id="observaciones" placeholder="Describa cualquier anomalía encontrada..." rows={5} className="mt-2 normal-case" />
            </div>
            <Separator />
            <div>
              <Label>Cargar Fotos</Label>
              <div className="mt-2 flex justify-center rounded-lg border border-dashed border-input px-6 py-10">
                <div className="text-center">
                   {vehiclePhoto && (
                    <Image
                      src={vehiclePhoto.imageUrl}
                      alt={vehiclePhoto.description}
                      width={100}
                      height={75}
                      className="mx-auto h-12 w-12 text-muted-foreground"
                      data-ai-hint={vehiclePhoto.imageHint}
                    />
                  )}
                  <div className="mt-4 flex text-sm leading-6 text-muted-foreground">
                    <Label
                      htmlFor="file-upload"
                      className="relative cursor-pointer rounded-md bg-background font-semibold text-primary focus-within:outline-none focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2 hover:text-primary/80"
                    >
                      <span>Subir un archivo</span>
                      <Input id="file-upload" name="file-upload" type="file" className="sr-only" multiple />
                    </Label>
                    <p className="pl-1">o arrastrar y soltar</p>
                  </div>
                  <p className="text-xs leading-5 text-muted-foreground">PNG, JPG, GIF hasta 10MB</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="flex justify-end">
          <Button type="submit" size="lg">Enviar Inspección</Button>
        </div>
      </form>
    </div>
  );
}
