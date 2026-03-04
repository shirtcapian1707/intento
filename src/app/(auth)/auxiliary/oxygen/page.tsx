'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';

export default function OxygenPage() {
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold font-headline">Control de Oxígeno</h1>
        <p className="text-muted-foreground">Registre la presión en PSI de las balas de oxígeno.</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Niveles de Oxígeno</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <Label htmlFor="o2-portable">Bala Portátil (PSI)</Label>
              <Input id="o2-portable" type="number" placeholder="Ej: 1500" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="o2-central">Bala Central (PSI)</Label>
              <Input id="o2-central" type="number" placeholder="Ej: 2000" />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="observaciones">Observaciones</Label>
            <Textarea id="observaciones" placeholder="Añada cualquier observación relevante sobre los niveles de oxígeno..." rows={4} className="normal-case"/>
          </div>
        </CardContent>
      </Card>
      
      <div className="flex justify-end mt-2">
        <Button size="lg">Guardar Registro de Oxígeno</Button>
      </div>
    </div>
  );
}
