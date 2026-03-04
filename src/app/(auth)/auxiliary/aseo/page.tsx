'use client';

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

const cleaningTasks = [
    { id: "parcial", label: "Desinfección parcial" },
    { id: "diario", label: "Lavado diario" },
    { id: "semanal", label: "Lavado semanal" },
    { id: "terminal", label: "Desinfección terminal" },
];

export default function AseoPage() {
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold font-headline">Registro de Aseo y Desinfección</h1>
        <p className="text-muted-foreground">Documente las tareas de limpieza y desinfección de la unidad.</p>
      </div>

      <Card>
        <CardHeader>
            <CardTitle>Detalles del Registro</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                    <Label htmlFor="fecha-programada">Fecha Programada</Label>
                    <Input id="fecha-programada" type="date" />
                </div>
                <div className="space-y-2">
                    <Label htmlFor="fecha-ejecucion">Fecha de Ejecución</Label>
                    <Input id="fecha-ejecucion" type="date" />
                </div>
            </div>

            <div className="space-y-4">
                <Label>Descripción del Proceso</Label>
                <div className="space-y-3 rounded-lg border p-4">
                    {cleaningTasks.map((task) => (
                        <div key={task.id} className="flex items-center space-x-3">
                            <Checkbox id={task.id} />
                            <Label htmlFor={task.id} className="font-normal normal-case">
                                {task.label}
                            </Label>
                        </div>
                    ))}
                </div>
            </div>
            
            <div className="space-y-2">
                <Label htmlFor="observaciones">Observaciones</Label>
                <Textarea id="observaciones" placeholder="Añada cualquier observación relevante sobre el proceso de aseo..." rows={4} className="normal-case"/>
            </div>

        </CardContent>
      </Card>
      
      <div className="flex justify-end mt-2">
        <Button size="lg">Guardar Registro de Aseo</Button>
      </div>
    </div>
  );
}
