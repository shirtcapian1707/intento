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
import { useState, useEffect } from 'react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

export type Category = "dispositivos" | "medicamentos" | "varios" | "reactivos";

type InvimaItemDialogProps = {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  category: Category | null;
  itemToEdit?: any | null;
  onSave: (itemData: any, category: Category, isEditing: boolean) => void;
};

const categoryTitles = {
  dispositivos: "Dispositivo Médico",
  medicamentos: "Medicamento",
  varios: "Insumo Vario",
  reactivos: "Reactivo",
};

const RiskClassSelect = ({ value, onValueChange }: { value: string, onValueChange: (value: string) => void }) => (
  <div className="space-y-2">
    <Label htmlFor="claseRiesgo">Clase de Riesgo</Label>
    <Select value={value} onValueChange={onValueChange}>
      <SelectTrigger id="claseRiesgo">
        <SelectValue placeholder="Seleccione un riesgo" />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="Clase I">Clase I (Riesgo Bajo)</SelectItem>
        <SelectItem value="Clase IIa">Clase IIa (Riesgo Moderado)</SelectItem>
        <SelectItem value="Clase IIb">Clase IIb (Riesgo Alto)</SelectItem>
        <SelectItem value="Clase III">Clase III (Riesgo Muy Alto)</SelectItem>
      </SelectContent>
    </Select>
  </div>
);

const FormDispositivos = ({ formData, handleInputChange, handleValueChange }: { formData: any, handleInputChange: (e: React.ChangeEvent<HTMLInputElement>) => void, handleValueChange: (field: string, value: string) => void }) => (
  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
    <div className="space-y-2"><Label htmlFor="fechaRegistro">Fecha de Registro</Label><Input id="fechaRegistro" name="fechaRegistro" type="date" value={formData.fechaRegistro || ''} onChange={handleInputChange} /></div>
    <div className="space-y-2"><Label htmlFor="item">Descripción del Dispositivo</Label><Input id="item" name="item" value={formData.item || ''} onChange={handleInputChange} /></div>
    <div className="space-y-2"><Label htmlFor="marca">Marca del Dispositivo</Label><Input id="marca" name="marca" value={formData.marca || ''} onChange={handleInputChange} /></div>
    <div className="space-y-2"><Label htmlFor="serie">Serie (cuando aplique)</Label><Input id="serie" name="serie" value={formData.serie || ''} onChange={handleInputChange} /></div>
    <div className="space-y-2"><Label htmlFor="presentacionComercial">Presentación Comercial</Label><Input id="presentacionComercial" name="presentacionComercial" value={formData.presentacionComercial || ''} onChange={handleInputChange} /></div>
    <div className="space-y-2"><Label htmlFor="registroInvima">Registro Invima</Label><Input id="registroInvima" name="registroInvima" value={formData.registroInvima || ''} onChange={handleInputChange} /></div>
    <RiskClassSelect value={formData.claseRiesgo || ''} onValueChange={(value) => handleValueChange('claseRiesgo', value)} />
    <div className="space-y-2"><Label htmlFor="vidaUtil">Vida Útil</Label><Input id="vidaUtil" name="vidaUtil" value={formData.vidaUtil || ''} onChange={handleInputChange} /></div>
    <div className="space-y-2"><Label htmlFor="lote">Lote</Label><Input id="lote" name="lote" value={formData.lote || ''} onChange={handleInputChange} /></div>
    <div className="space-y-2"><Label htmlFor="cantidad">Cantidad</Label><Input id="cantidad" name="cantidad" type="number" value={formData.cantidad || ''} onChange={handleInputChange} /></div>
    <div className="space-y-2"><Label htmlFor="vencimiento">Fecha de Vencimiento</Label><Input id="vencimiento" name="vencimiento" type="date" value={formData.vencimiento !== 'N/A' ? formData.vencimiento : ''} onChange={handleInputChange} /></div>
  </div>
);

const FormMedicamentos = ({ formData, handleInputChange }: { formData: any, handleInputChange: (e: React.ChangeEvent<HTMLInputElement>) => void }) => (
  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
    <div className="space-y-2"><Label htmlFor="fechaRegistro">Fecha de Registro</Label><Input id="fechaRegistro" name="fechaRegistro" type="date" value={formData.fechaRegistro || ''} onChange={handleInputChange} /></div>
    <div className="space-y-2"><Label htmlFor="item">Nombre del Medicamento</Label><Input id="item" name="item" value={formData.item || ''} onChange={handleInputChange} /></div>
    <div className="space-y-2"><Label htmlFor="principioActivo">Principio Activo</Label><Input id="principioActivo" name="principioActivo" value={formData.principioActivo || ''} onChange={handleInputChange} /></div>
    <div className="space-y-2"><Label htmlFor="formaFarmaceutica">Forma Farmacéutica</Label><Input id="formaFarmaceutica" name="formaFarmaceutica" value={formData.formaFarmaceutica || ''} onChange={handleInputChange} /></div>
    <div className="space-y-2"><Label htmlFor="concentracion">Concentración</Label><Input id="concentracion" name="concentracion" value={formData.concentracion || ''} onChange={handleInputChange} /></div>
    <div className="space-y-2"><Label htmlFor="lote">Lote</Label><Input id="lote" name="lote" value={formData.lote || ''} onChange={handleInputChange} /></div>
    <div className="space-y-2"><Label htmlFor="vencimiento">Fecha Vencimiento</Label><Input id="vencimiento" name="vencimiento" type="date" value={formData.vencimiento !== 'N/A' ? formData.vencimiento : ''} onChange={handleInputChange} /></div>
    <div className="space-y-2"><Label htmlFor="unitOfMeasure">Unidad Medida</Label><Input id="unitOfMeasure" name="unitOfMeasure" value={formData.unitOfMeasure || ''} onChange={handleInputChange} /></div>
    <div className="space-y-2"><Label htmlFor="presentacionComercial">Presentación Comercial</Label><Input id="presentacionComercial" name="presentacionComercial" value={formData.presentacionComercial || ''} onChange={handleInputChange} /></div>
    <div className="space-y-2"><Label htmlFor="registroInvima">Registro Invima</Label><Input id="registroInvima" name="registroInvima" value={formData.registroInvima || ''} onChange={handleInputChange} /></div>
    <div className="space-y-2"><Label htmlFor="cantidad">Cantidad</Label><Input id="cantidad" name="cantidad" type="number" value={formData.cantidad || ''} onChange={handleInputChange} /></div>
  </div>
);

const FormVarios = ({ formData, handleInputChange, handleValueChange }: { formData: any, handleInputChange: (e: React.ChangeEvent<HTMLInputElement>) => void, handleValueChange: (field: string, value: string) => void }) => (
  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
    <div className="space-y-2"><Label htmlFor="fechaRegistro">Fecha de Registro</Label><Input id="fechaRegistro" name="fechaRegistro" type="date" value={formData.fechaRegistro || ''} onChange={handleInputChange} /></div>
    <div className="space-y-2"><Label htmlFor="item">Nombre</Label><Input id="item" name="item" value={formData.item || ''} onChange={handleInputChange} /></div>
    <div className="space-y-2"><Label htmlFor="presentacionComercial">Presentación Comercial</Label><Input id="presentacionComercial" name="presentacionComercial" value={formData.presentacionComercial || ''} onChange={handleInputChange} /></div>
    <div className="space-y-2"><Label htmlFor="serie">Serie (cuando aplique)</Label><Input id="serie" name="serie" value={formData.serie || ''} onChange={handleInputChange} /></div>
    <div className="space-y-2"><Label htmlFor="registroInvima">Registro Invima</Label><Input id="registroInvima" name="registroInvima" value={formData.registroInvima || ''} onChange={handleInputChange} /></div>
    <RiskClassSelect value={formData.claseRiesgo || ''} onValueChange={(value) => handleValueChange('claseRiesgo', value)} />
    <div className="space-y-2"><Label htmlFor="lote">Lote</Label><Input id="lote" name="lote" value={formData.lote || ''} onChange={handleInputChange} /></div>
    <div className="space-y-2"><Label htmlFor="cantidad">Cantidad</Label><Input id="cantidad" name="cantidad" type="number" value={formData.cantidad || ''} onChange={handleInputChange} /></div>
    <div className="space-y-2"><Label htmlFor="vencimiento">Fecha de Vencimiento</Label><Input id="vencimiento" name="vencimiento" type="date" value={formData.vencimiento !== 'N/A' ? formData.vencimiento : ''} onChange={handleInputChange} /></div>
  </div>
);

const FormReactivos = ({ formData, handleInputChange, handleValueChange }: { formData: any, handleInputChange: (e: React.ChangeEvent<HTMLInputElement>) => void, handleValueChange: (field: string, value: string) => void }) => (
  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
    <div className="space-y-2"><Label htmlFor="fechaRegistro">Fecha de Registro</Label><Input id="fechaRegistro" name="fechaRegistro" type="date" value={formData.fechaRegistro || ''} onChange={handleInputChange} /></div>
    <div className="space-y-2"><Label htmlFor="item">Nombre</Label><Input id="item" name="item" value={formData.item || ''} onChange={handleInputChange} /></div>
    <div className="space-y-2"><Label htmlFor="marca">Marca</Label><Input id="marca" name="marca" value={formData.marca || ''} onChange={handleInputChange} /></div>
    <div className="space-y-2"><Label htmlFor="presentacionComercial">Presentación Comercial</Label><Input id="presentacionComercial" name="presentacionComercial" value={formData.presentacionComercial || ''} onChange={handleInputChange} /></div>
    <div className="space-y-2"><Label htmlFor="registroInvima">Registro Invima</Label><Input id="registroInvima" name="registroInvima" value={formData.registroInvima || ''} onChange={handleInputChange} /></div>
    <RiskClassSelect value={formData.claseRiesgo || ''} onValueChange={(value) => handleValueChange('claseRiesgo', value)} />
    <div className="space-y-2"><Label htmlFor="vidaUtil">Vida Útil</Label><Input id="vidaUtil" name="vidaUtil" value={formData.vidaUtil || ''} onChange={handleInputChange} /></div>
    <div className="space-y-2"><Label htmlFor="lote">Lote</Label><Input id="lote" name="lote" value={formData.lote || ''} onChange={handleInputChange} /></div>
    <div className="space-y-2"><Label htmlFor="cantidad">Cantidad</Label><Input id="cantidad" name="cantidad" type="number" value={formData.cantidad || ''} onChange={handleInputChange} /></div>
    <div className="space-y-2"><Label htmlFor="vencimiento">Fecha de Vencimiento</Label><Input id="vencimiento" name="vencimiento" type="date" value={formData.vencimiento !== 'N/A' ? formData.vencimiento : ''} onChange={handleInputChange} /></div>
  </div>
);

export function InvimaItemDialog({ isOpen, onOpenChange, category, itemToEdit, onSave }: InvimaItemDialogProps) {
  const [formData, setFormData] = useState<any>({});

  useEffect(() => {
    if (isOpen) {
      setFormData(itemToEdit ? { ...itemToEdit } : {});
    }
  }, [isOpen, itemToEdit]);

  if (!category) return null;

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value, type } = e.target;
    setFormData(prev => ({ ...prev, [name]: type === 'number' ? parseInt(value) : value }));
  };

  const handleValueChange = (field: string, value: string) => {
    setFormData((prev: any) => ({ ...prev, [field]: value }));
  };

  const isEditing = !!itemToEdit?.id;
  const title = `${isEditing ? 'Editar' : 'Agregar'} ${categoryTitles[category]}`;
  const description = isEditing 
    ? "Modifique los campos necesarios para el insumo."
    : "Complete los campos para agregar un nuevo insumo.";
  const buttonText = isEditing ? 'Guardar Cambios' : 'Guardar Insumo';
  
  const handleSaveClick = () => {
    onSave(formData, category, isEditing);
    onOpenChange(false);
  };

  const renderForm = () => {
    switch (category) {
      case 'dispositivos':
        return <FormDispositivos formData={formData} handleInputChange={handleInputChange} handleValueChange={handleValueChange} />;
      case 'medicamentos':
        return <FormMedicamentos formData={formData} handleInputChange={handleInputChange} />;
      case 'varios':
        return <FormVarios formData={formData} handleInputChange={handleInputChange} handleValueChange={handleValueChange} />;
      case 'reactivos':
        return <FormReactivos formData={formData} handleInputChange={handleInputChange} handleValueChange={handleValueChange} />;
      default:
        return null;
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>
            {description}
          </DialogDescription>
        </DialogHeader>
        <div className="py-4 max-h-[70vh] overflow-y-auto pr-4">
          {renderForm()}
        </div>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
          <Button type="submit" onClick={handleSaveClick}>{buttonText}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

    