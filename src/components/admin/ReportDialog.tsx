'use client';

import { useState } from 'react';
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
import type { Vehicle } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';
import { Download, Loader2 } from 'lucide-react';

type ReportDialogProps = {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  vehicles: Vehicle[];
};

const formats = [
    // Conductor
    { id: "inspection", name: "Inspección Preoperacional (Conductor)" },
    // Auxiliar
    { id: "aseo", name: "Aseo y Desinfección (Auxiliar)" },
    { id: "biomedical", name: "Equipos Biomédicos (Auxiliar)" },
    { id: "daily_control", name: "Control Diario de Insumos (Auxiliar)" },
    { id: "invima_dispositivos", name: "INVIMA - Dispositivos (Auxiliar)" },
    { id: "invima_medicamentos", name: "INVIMA - Medicamentos (Auxiliar)" },
    { id: "invima_reactivos", name: "INVIMA - Reactivos (Auxiliar)" },
    { id: "invima_varios", name: "INVIMA - Varios (Auxiliar)" },
    { id: "oxygen", name: "Niveles de Oxígeno (Auxiliar)" },
    { id: "temperature", name: "Control de Temperatura (Auxiliar)" },
    { id: "waste", name: "Gestión de Residuos (Auxiliar)" },
];

export function ReportDialog({ isOpen, onOpenChange, vehicles }: ReportDialogProps) {
  const [selectedVehicle, setSelectedVehicle] = useState('');
  const [selectedFormat, setSelectedFormat] = useState('');
  const [downloadAll, setDownloadAll] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const { toast } = useToast();

  const handleDownload = async () => {
    setIsGenerating(true);
    
    // Simulate API call
    await new Promise(resolve => setTimeout(resolve, 1500));

    if (downloadAll) {
       toast({
        title: 'Funcionalidad no implementada',
        description: 'La descarga de todos los reportes en un ZIP estará disponible pronto.',
      });
    } else {
       if (!selectedVehicle || !selectedFormat) {
        toast({
          variant: 'destructive',
          title: 'Campos requeridos',
          description: 'Por favor, seleccione una móvil y un formato.',
        });
        setIsGenerating(false);
        return;
      }
       toast({
        title: 'Funcionalidad no implementada',
        description: `La exportación para '${selectedFormat}' aún no está lista, pero lo estará pronto.`,
      });
    }
    
    setIsGenerating(false);
    onOpenChange(false);
  };
  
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
            <Select value={selectedVehicle} onValueChange={setSelectedVehicle} disabled={downloadAll}>
              <SelectTrigger>
                <SelectValue placeholder="Seleccione una móvil" />
              </SelectTrigger>
              <SelectContent>
                {vehicles?.map(v => <SelectItem key={v.id} value={v.id}>{v.cardIdentifier} ({v.licensePlate})</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Formato</Label>
            <Select value={selectedFormat} onValueChange={setSelectedFormat} disabled={downloadAll}>
              <SelectTrigger>
                <SelectValue placeholder="Seleccione un formato" />
              </SelectTrigger>
              <SelectContent>
                {formats.map(f => <SelectItem key={f.id} value={f.id}>{f.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-center space-x-2 mt-4">
            <Checkbox id="zip" checked={downloadAll} onCheckedChange={(checked) => setDownloadAll(Boolean(checked))} />
            <Label htmlFor="zip" className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
                Descargar todos en ZIP
            </Label>
         </div>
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
