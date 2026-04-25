'use client';

import { useState, useEffect } from 'react';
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
import { Textarea } from '@/components/ui/textarea';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useToast } from '@/hooks/use-toast';
import type { EnrichedRequestItem, DeliveredLote } from '@/lib/types';
import { PlusCircle, Trash2 } from 'lucide-react';
import { doc } from 'firebase/firestore';
import { useFirebase } from '@/firebase';

interface ManageRequestItemDialogProps {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  item: EnrichedRequestItem | null;
  onSave: (itemId: string, lots: DeliveredLote[]) => void;
  loteSuggestions?: string[];
  invimaSuggestions?: string[];
}

export function ManageRequestItemDialog({ 
    isOpen, 
    onOpenChange, 
    item, 
    onSave,
    loteSuggestions = [],
    invimaSuggestions = [] 
}: ManageRequestItemDialogProps) {
  const { firestore } = useFirebase();
  const [deliveredLotes, setDeliveredLotes] = useState<DeliveredLote[]>([]);
  const { toast } = useToast();

  useEffect(() => {
    if (isOpen && item) {
      setDeliveredLotes(item.deliveredLotes || []);
    } else {
      setDeliveredLotes([]);
    }
  }, [isOpen, item]);

  if (!item) return null;

  const handleLotChange = (index: number, field: keyof DeliveredLote, value: string | number) => {
    const newLotes = [...deliveredLotes];
    newLotes[index] = { ...newLotes[index], [field]: value };
    setDeliveredLotes(newLotes);
  };

  const handleAddLot = () => {
    if (!firestore) return;
    const newId = doc(collection(firestore, 'temp')).id;
    setDeliveredLotes([...deliveredLotes, { id: newId }]);
  };

  const handleRemoveLot = (index: number) => {
    const newLotes = deliveredLotes.filter((_, i) => i !== index);
    setDeliveredLotes(newLotes);
  };

  const handleSaveClick = () => {
    onSave(item.id, deliveredLotes);
    onOpenChange(false);
  };
  
  const totalFulfilled = deliveredLotes.reduce((sum, lote) => sum + Number(lote.fulfilledQuantity || 0), 0);

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>Gestionar Entrega: {item.itemName}</DialogTitle>
          <DialogDescription>
            Añada uno o más lotes para cumplir con la solicitud. La cantidad solicitada es de {item.requestedQuantity}.
          </DialogDescription>
        </DialogHeader>

        <ScrollArea className="max-h-[60vh] p-4">
          <div className="space-y-4">
            {deliveredLotes.map((lote, index) => (
              <div key={lote.id} className="rounded-lg border p-4 space-y-3 relative">
                <h4 className="font-medium">Lote de Entrega #{index + 1}</h4>
                <Button 
                    variant="ghost" 
                    size="icon" 
                    className="absolute top-2 right-2 h-7 w-7"
                    onClick={() => handleRemoveLot(index)}
                >
                    <Trash2 className="h-4 w-4 text-destructive" />
                </Button>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    <div className="space-y-1.5">
                        <Label htmlFor={`lote-${index}`}>Lote Entregado</Label>
                        <Input id={`lote-${index}`} value={lote.loteEntregado || ''} onChange={(e) => handleLotChange(index, 'loteEntregado', e.target.value)} list="lote-suggestions"/>
                    </div>
                    <div className="space-y-1.5">
                        <Label htmlFor={`vencimiento-${index}`}>Vencimiento</Label>
                        <Input id={`vencimiento-${index}`} type="date" value={lote.vencimientoEntregado || ''} onChange={(e) => handleLotChange(index, 'vencimientoEntregado', e.target.value)} />
                    </div>
                     <div className="space-y-1.5">
                        <Label htmlFor={`invima-${index}`}>Registro INVIMA</Label>
                        <Input id={`invima-${index}`} value={lote.registroInvimaEntregado || ''} onChange={(e) => handleLotChange(index, 'registroInvimaEntregado', e.target.value)} list="invima-suggestions"/>
                    </div>
                     <div className="space-y-1.5">
                        <Label htmlFor={`cantidad-${index}`}>Cantidad Entregada</Label>
                        <Input id={`cantidad-${index}`} type="number" value={lote.fulfilledQuantity || ''} onChange={(e) => handleLotChange(index, 'fulfilledQuantity', Number(e.target.value))} />
                    </div>
                    <div className="space-y-1.5 md:col-span-2 lg:col-span-3">
                        <Label htmlFor={`nota-${index}`}>Nota (Opcional)</Label>
                        <Textarea id={`nota-${index}`} value={lote.nota || ''} onChange={(e) => handleLotChange(index, 'nota', e.target.value)} placeholder="Ej: Lote próximo a vencerse..." />
                    </div>
                </div>
              </div>
            ))}
             <Button variant="outline" onClick={handleAddLot} className="w-full">
                <PlusCircle className="mr-2 h-4 w-4" /> Añadir otro Lote
            </Button>
          </div>
        </ScrollArea>
        
        <datalist id="lote-suggestions">
            {loteSuggestions.map(s => <option key={s} value={s} />)}
        </datalist>
        <datalist id="invima-suggestions">
            {invimaSuggestions.map(s => <option key={s} value={s} />)}
        </datalist>

        <DialogFooter className="mt-4">
            <div className="text-sm font-medium mr-auto">
                Total Entregado: {totalFulfilled} de {item.requestedQuantity}
            </div>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
            <Button type="button" onClick={handleSaveClick}>Guardar Entrega</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
