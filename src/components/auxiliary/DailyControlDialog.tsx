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
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { useState, useEffect } from 'react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { useToast } from '@/hooks/use-toast';
import type { CombinedInventoryItem } from '@/lib/types';
import { Textarea } from '../ui/textarea';

type ShortageDetails = {
  loteId: string; // DOCUMENT ID of the lot
  quantity: number;
  reason: 'gasto' | 'vencimiento';
  historyNumber: string;
  observation: string;
};

type DailyControlDialogProps = {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  item: CombinedInventoryItem | null;
  onConfirm: (details: ShortageDetails) => void;
};

export function DailyControlDialog({ isOpen, onOpenChange, item, onConfirm }: DailyControlDialogProps) {
  const [reason, setReason] = useState<'gasto' | 'vencimiento'>('gasto');
  const [selectedLote, setSelectedLote] = useState<string>('');
  const [quantity, setQuantity] = useState<number | string>(1);
  const [historyNumber, setHistoryNumber] = useState('');
  const [observation, setObservation] = useState('');
  const { toast } = useToast();

  useEffect(() => {
    if (isOpen) {
      setReason('gasto');
      setSelectedLote('');
      setQuantity(1);
      setHistoryNumber('');
      setObservation('');
    }
  }, [isOpen]);

  if (!item) return null;

  const handleConfirm = () => {
    const numQuantity = Number(quantity);
    if (!selectedLote) {
      toast({ variant: "destructive", title: "Error", description: "Por favor, seleccione un lote." });
      return;
    }
    const currentLoteData = item.lotes.find(l => l.id === selectedLote);
    if (!currentLoteData || isNaN(numQuantity) || numQuantity <= 0 || numQuantity > currentLoteData.currentQuantity) {
       toast({ variant: "destructive", title: "Error", description: "La cantidad a retirar es inválida o excede el stock del lote." });
      return;
    }

    onConfirm({
      loteId: selectedLote,
      quantity: numQuantity,
      reason,
      historyNumber,
      observation,
    });
    
    onOpenChange(false);
  }

  const currentLote = item.lotes.find(l => l.id === selectedLote);

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Registrar Faltante: {item.name}</DialogTitle>
          <DialogDescription>
            Seleccione el lote y el motivo de la baja del insumo. El stock se actualizará y se generará una solicitud.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="lote">Lote a dar de baja</Label>
            <Select onValueChange={setSelectedLote} value={selectedLote}>
              <SelectTrigger id="lote">
                <SelectValue placeholder="Seleccione un lote" />
              </SelectTrigger>
              <SelectContent>
                {item.lotes.map(lote => (
                  <SelectItem key={lote.id} value={lote.id} disabled={lote.currentQuantity <= 0}>
                    {lote.lotNumber} (Cant: {lote.currentQuantity}, Vence: {lote.expirationDate})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {selectedLote && (
            <>
              <div className="space-y-2">
                <Label>Motivo de la baja</Label>
                <RadioGroup value={reason} onValueChange={(value) => setReason(value as 'gasto' | 'vencimiento')}>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="gasto" id="r1" />
                    <Label htmlFor="r1">Gasto en Paciente</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="vencimiento" id="r2" />
                    <Label htmlFor="r2">Por Vencimiento</Label>
                  </div>
                </RadioGroup>
              </div>

              {reason === 'gasto' && (
                <div className="space-y-2">
                  <Label htmlFor="history-number">Número de Historia Clínica</Label>
                  <Input 
                    id="history-number" 
                    placeholder="Ej: 123456789" 
                    value={historyNumber}
                    onChange={(e) => setHistoryNumber(e.target.value)}
                  />
                </div>
              )}
              <div className="space-y-2">
                  <Label htmlFor="quantity">Cantidad a retirar</Label>
                  <Input 
                    id="quantity" 
                    type="number" 
                    placeholder="Ej: 5"
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.value)}
                    max={currentLote?.currentQuantity}
                    min={1}
                  />
                  <p className="text-xs text-muted-foreground">Stock actual del lote: {currentLote?.currentQuantity}</p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="observation">Observación Adicional (Opcional)</Label>
                <Textarea 
                  id="observation"
                  placeholder="Ej: El empaque se encontraba averiado."
                  value={observation}
                  onChange={(e) => setObservation(e.target.value)}
                />
              </div>
            </>
          )}
        </div>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
          <Button type="submit" onClick={handleConfirm} disabled={!selectedLote}>Confirmar Baja</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
