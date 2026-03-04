'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';

const wasteCategories = {
  "Residuos no Peligrosos": [
    { id: "reciclable", label: "Reciclable (KG)" },
    { id: "ordinarios", label: "Ordinarios (KG)" },
    { id: "biodegradable", label: "Biodegradable (KG)" },
    { id: "inerte", label: "Inerte (KG)" },
  ],
  "Residuos Infecciosos o de Riesgo Biológico": [
    { id: "biosanitarios", label: "Biosanitarios (KG)" },
    { id: "anatomopatologicos", label: "Anatomopatológicos (KG)" },
    { id: "cortopunzante", label: "Cortopunzante (KG)" },
  ],
  "Residuos Químicos": [
    { id: "farmacos", label: "Fármacos (KG)" },
    { id: "reactivos", label: "Reactivos (KG)" },
  ],
};

export default function WastePage() {
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold font-headline">Registro de Residuos</h1>
        <p className="text-muted-foreground">Registre el peso en kilogramos para cada tipo de residuo generado.</p>
      </div>

      <div className="space-y-6">
        {Object.entries(wasteCategories).map(([category, items]) => (
          <Card key={category}>
            <CardHeader>
              <CardTitle>{category}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {items.map(item => (
                  <div key={item.id} className="space-y-2">
                    <Label htmlFor={item.id}>{item.label}</Label>
                    <Input id={item.id} type="number" placeholder="0.0" />
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
      
      <div className="flex justify-end mt-4">
        <Button size="lg">Guardar Registro de Residuos</Button>
      </div>
    </div>
  );
}
