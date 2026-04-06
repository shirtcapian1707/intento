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
import { useState, useEffect, useMemo } from 'react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import type { SupplyVariant, InventoryLot, InvimaMasterItem } from '@/lib/types';
import { useAuth } from '@/contexts/AuthContext';
import { doc, serverTimestamp, collection } from 'firebase/firestore';
import { useFirebase } from '@/firebase';
import { Trash2, PlusCircle } from 'lucide-react';


type InvimaItemDialogProps = {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  masterItem: InvimaMasterItem | null;
  variantToEdit?: SupplyVariant | null;
  onSave: (variantData: SupplyVariant) => void;
};

const RiskClassSelect = ({ value, onValueChange }: { value: string, onValueChange: (value: string) => void }) => (
  <div className="space-y-2">
    <Label htmlFor="claseRiesgo">Clase de Riesgo</Label>
    <Select value={value} onValueChange={onValueChange}>
      <SelectTrigger id="claseRiesgo"><SelectValue placeholder="Seleccione un riesgo" /></SelectTrigger>
      <SelectContent>
        <SelectItem value="Clase I">Clase I (Riesgo Bajo)</SelectItem>
        <SelectItem value="Clase IIa">Clase IIa (Riesgo Moderado)</SelectItem>
        <SelectItem value="Clase IIb">Clase IIb (Riesgo Alto)</SelectItem>
        <SelectItem value="Clase III">Clase III (Riesgo Muy Alto)</SelectItem>
      </SelectContent>
    </Select>
  </div>
);

const CommonVariantFields = ({ formData, handleInputChange, handleValueChange }: { formData: any, handleInputChange: any, handleValueChange: any }) => (
  <>
    <div className="space-y-2"><Label htmlFor="marca">Marca</Label><Input id="marca" name="marca" value={formData.marca || ''} onChange={handleInputChange} /></div>
    <div className="space-y-2"><Label htmlFor="presentacionComercial">Presentación Comercial</Label><Input id="presentacionComercial" name="presentacionComercial" value={formData.presentacionComercial || ''} onChange={handleInputChange} /></div>
    <div className="space-y-2"><Label htmlFor="registroInvima">Registro Invima</Label><Input id="registroInvima" name="registroInvima" value={formData.registroInvima || ''} onChange={handleInputChange} /></div>
    <div className="space-y-2"><Label htmlFor="fechaRegistro">Fecha de Registro</Label><Input id="fechaRegistro" name="fechaRegistro" type="date" value={formData.fechaRegistro || ''} onChange={handleInputChange} /></div>
  </>
);

const FormDispositivos = ({ formData, handleInputChange, handleValueChange }: any) => (
  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
    <CommonVariantFields formData={formData} handleInputChange={handleInputChange} handleValueChange={handleValueChange} />
    <div className="space-y-2"><Label htmlFor="serie">Serie (cuando aplique)</Label><Input id="serie" name="serie" value={formData.serie || ''} onChange={handleInputChange} /></div>
    <RiskClassSelect value={formData.claseRiesgo || ''} onValueChange={(value) => handleValueChange('claseRiesgo', value)} />
    <div className="space-y-2"><Label htmlFor="vidaUtil">Vida Útil</Label><Input id="vidaUtil" name="vidaUtil" value={formData.vidaUtil || ''} onChange={handleInputChange} /></div>
  </div>
);

const FormMedicamentos = ({ formData, handleInputChange }: any) => (
  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
    <CommonVariantFields formData={formData} handleInputChange={handleInputChange} handleValueChange={() => {}} />
    <div className="space-y-2"><Label htmlFor="principioActivo">Principio Activo</Label><Input id="principioActivo" name="principioActivo" value={formData.principioActivo || ''} onChange={handleInputChange} /></div>
    <div className="space-y-2"><Label htmlFor="formaFarmaceutica">Forma Farmacéutica</Label><Input id="formaFarmaceutica" name="formaFarmaceutica" value={formData.formaFarmaceutica || ''} onChange={handleInputChange} /></div>
    <div className="space-y-2"><Label htmlFor="concentracion">Concentración</Label><Input id="concentracion" name="concentracion" value={formData.concentracion || ''} onChange={handleInputChange} /></div>
    <div className="space-y-2"><Label htmlFor="unitOfMeasure">Unidad de Medida</Label><Input id="unitOfMeasure" name="unitOfMeasure" value={formData.unitOfMeasure || ''} onChange={handleInputChange} /></div>
  </div>
);

const FormVarios = ({ formData, handleInputChange, handleValueChange }: any) => (
  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
    <CommonVariantFields formData={formData} handleInputChange={handleInputChange} handleValueChange={handleValueChange} />
    <div className="space-y-2"><Label htmlFor="serie">Serie (cuando aplique)</Label><Input id="serie" name="serie" value={formData.serie || ''} onChange={handleInputChange} /></div>
    <RiskClassSelect value={formData.claseRiesgo || ''} onValueChange={(value) => handleValueChange('claseRiesgo', value)} />
  </div>
);

const FormReactivos = ({ formData, handleInputChange, handleValueChange }: any) => (
  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
    <CommonVariantFields formData={formData} handleInputChange={handleInputChange} handleValueChange={handleValueChange} />
    <RiskClassSelect value={formData.claseRiesgo || ''} onValueChange={(value) => handleValueChange('claseRiesgo', value)} />
    <div className="space-y-2"><Label htmlFor="vidaUtil">Vida Útil</Label><Input id="vidaUtil" name="vidaUtil" value={formData.vidaUtil || ''} onChange={handleInputChange} /></div>
  </div>
);

export function InvimaItemDialog({ isOpen, onOpenChange, masterItem, variantToEdit, onSave }: InvimaItemDialogProps) {
  const { firestore } = useFirebase();
  const { userProfile } = useAuth();
  const [formData, setFormData] = useState<Partial<SupplyVariant>>({});
  
  const isEditing = !!variantToEdit;

  useEffect(() => {
    if (isOpen && masterItem) {
      if (isEditing && variantToEdit) {
        setFormData(variantToEdit);
      } else if (firestore) { // Ensure firestore is available
        const newId = doc(collection(firestore, 'supply_items')).id;
        setFormData({
          id: newId,
          name: masterItem.name,
          categoryName: masterItem.category,
          placa: userProfile?.placa,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
          lotes: [{
            id: doc(collection(firestore, 'inventory_lots')).id,
            supplyItemId: newId,
            lotNumber: '',
            expirationDate: '',
            currentQuantity: 0,
            initialQuantity: 0, // Also initialize this
            placa: userProfile?.placa,
            status: 'In Stock'
          }],
        });
      }
    }
  }, [isOpen, masterItem, variantToEdit, isEditing, firestore, userProfile]);

  if (!isOpen || !masterItem) return null;

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleValueChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };
  
  const handleLotChange = (lotIndex: number, e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value, type } = e.target;
    const newLotes = [...(formData.lotes || [])];
    const newLotData = {
        ...newLotes[lotIndex],
        [name]: type === 'number' ? Number(value) : value
    };

    if (name === 'currentQuantity' && !isEditing) {
        newLotData.initialQuantity = Number(value);
    }
    
    newLotes[lotIndex] = newLotData;
    setFormData(prev => ({ ...prev, lotes: newLotes as InventoryLot[] }));
  };

  const addLot = () => {
    if (!firestore || !formData.id) return;
    const newLot: InventoryLot = {
      id: doc(collection(firestore, 'inventory_lots')).id,
      supplyItemId: formData.id,
      lotNumber: '',
      expirationDate: '',
      currentQuantity: 0,
      initialQuantity: 0,
      placa: userProfile?.placa,
      status: 'In Stock'
    };
    setFormData(prev => ({ ...prev, lotes: [...(prev.lotes || []), newLot] }));
  };

  const removeLot = (lotIndex: number) => {
    const newLotes = [...(formData.lotes || [])];
    newLotes.splice(lotIndex, 1);
    setFormData(prev => ({ ...prev, lotes: newLotes }));
  };
  
  const handleSaveClick = () => {
    onSave(formData as SupplyVariant);
  };
  
  const renderForm = () => {
    const props = { formData, handleInputChange, handleValueChange };
    switch (masterItem?.category) {
      case 'Dispositivos Médicos': return <FormDispositivos {...props} />;
      case 'Medicamentos': return <FormMedicamentos {...props} />;
      case 'Varios': return <FormVarios {...props} />;
      case 'Reactivos': return <FormReactivos {...props} />;
      default: return null;
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>{isEditing ? 'Gestionar Variante de' : 'Añadir Nueva Variante para'} {masterItem.name}</DialogTitle>
          <DialogDescription>
            {isEditing ? "Modifique los detalles de la variante y sus lotes." : "Complete los campos para la nueva variante del insumo."}
          </DialogDescription>
        </DialogHeader>
        <div className="py-4 max-h-[70vh] overflow-y-auto pr-4 space-y-6">
          <div>
            <h3 className="text-lg font-medium mb-2">Detalles de la Variante</h3>
            {renderForm()}
          </div>
          <div>
            <div className="flex justify-between items-center mb-2">
              <h3 className="text-lg font-medium">Lotes de esta Variante</h3>
              <Button size="sm" onClick={addLot}><PlusCircle className="mr-2 h-4 w-4" /> Añadir Lote</Button>
            </div>
             <div className="space-y-3">
              {(formData.lotes || []).map((lot, index) => (
                <div key={lot.id || index} className="grid grid-cols-4 gap-3 items-center border p-2 rounded-md">
                   <div className="space-y-1"><Label>No. Lote</Label><Input name="lotNumber" value={lot.lotNumber} onChange={(e) => handleLotChange(index, e)} /></div>
                   <div className="space-y-1"><Label>Vencimiento</Label><Input name="expirationDate" type="date" value={lot.expirationDate} onChange={(e) => handleLotChange(index, e)} /></div>
                   <div className="space-y-1"><Label>Cantidad</Label><Input name="currentQuantity" type="number" value={lot.currentQuantity} onChange={(e) => handleLotChange(index, e)} /></div>
                   <Button variant="ghost" size="icon" className="self-end" onClick={() => removeLot(index)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                </div>
              ))}
              {(formData.lotes || []).length === 0 && <p className="text-sm text-muted-foreground text-center py-4">No hay lotes. Haga clic en "Añadir Lote".</p>}
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
          <Button type="button" onClick={handleSaveClick}>Guardar Cambios</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
