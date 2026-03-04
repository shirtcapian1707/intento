'use client';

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
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '../ui/label';

type ReportDialogProps = {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
};

// Mock data
const vehicles = [
  { id: "TAB-1", plate: "SGH-456" },
  { id: "TAM-2", plate: "DFF-123" },
  { id: "TAB-3", plate: "AAS-789" },
  { id: "TAB-4", plate: "JKL-101" },
  { id: "TAM-5", plate: "QWE-202" },
  { id: "TAB-6", plate: "ZXC-303" },
];

const formats = [
    { id: "inspection", name: "Inspección Preoperacional" },
    { id: "biomedical", name: "Equipos Biomédicos" },
    { id: "temperature", name: "Control de Temperatura" },
    { id: "waste", name: "Gestión de Residuos" },
    { id: "oxygen", name: "Niveles de Oxígeno" },
];

export function ReportDialog({ isOpen, onOpenChange }: ReportDialogProps) {
  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Generar Reporte de Formatos</DialogTitle>
          <DialogDescription>
            Seleccione la móvil y el formato que desea descargar.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-4">
          <div className="space-y-2">
            <Label>Móvil</Label>
            <Select>
              <SelectTrigger>
                <SelectValue placeholder="Seleccione una móvil" />
              </SelectTrigger>
              <SelectContent>
                {vehicles.map(v => <SelectItem key={v.id} value={v.id}>{v.id} ({v.plate})</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Formato</Label>
            <Select>
              <SelectTrigger>
                <SelectValue placeholder="Seleccione un formato" />
              </SelectTrigger>
              <SelectContent>
                {formats.map(f => <SelectItem key={f.id} value={f.id}>{f.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-center space-x-2 mt-4">
            <Checkbox id="zip" />
            <Label htmlFor="zip" className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
                Descargar todos en ZIP
            </Label>
         </div>
        </div>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
          <Button type="submit" onClick={() => onOpenChange(false)}>Descargar</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
