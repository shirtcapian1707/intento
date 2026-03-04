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

export type Category = "dispositivos" | "medicamentos" | "varios" | "reactivos";

type InvimaItemDialogProps = {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  category: Category | null;
  itemToEdit?: any | null;
};

const categoryTitles = {
  dispositivos: "Dispositivo Médico",
  medicamentos: "Medicamento",
  varios: "Insumo Vario",
  reactivos: "Reactivo",
};

const FormDispositivos = ({ item }: { item?: any }) => (
  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
    <div className="space-y-2"><Label>Fecha de Registro</Label><Input type="date" /></div>
    <div className="space-y-2"><Label>Descripción del Dispositivo</Label><Input defaultValue={item?.item} /></div>
    <div className="space-y-2"><Label>Marca del Dispositivo</Label><Input /></div>
    <div className="space-y-2"><Label>Serie (cuando aplique)</Label><Input /></div>
    <div className="space-y-2"><Label>Presentación Comercial</Label><Input /></div>
    <div className="space-y-2"><Label>Registro Invima</Label><Input /></div>
    <div className="space-y-2"><Label>Clase de Riesgo</Label><Input /></div>
    <div className="space-y-2"><Label>Vida Útil</Label><Input /></div>
    <div className="space-y-2"><Label>Lote</Label><Input defaultValue={item?.lote} /></div>
    <div className="space-y-2"><Label>Cantidad</Label><Input type="number" defaultValue={item?.cantidad} /></div>
    <div className="space-y-2"><Label>Fecha de Vencimiento</Label><Input type="date" defaultValue={item?.vencimiento !== 'N/A' ? item?.vencimiento : ''} /></div>
  </div>
);

const FormMedicamentos = ({ item }: { item?: any }) => (
  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
    <div className="space-y-2"><Label>Fecha de Registro</Label><Input type="date" /></div>
    <div className="space-y-2"><Label>Nombre del Medicamento</Label><Input defaultValue={item?.item} /></div>
    <div className="space-y-2"><Label>Principio Activo</Label><Input /></div>
    <div className="space-y-2"><Label>Forma Farmacéutica</Label><Input /></div>
    <div className="space-y-2"><Label>Concentración</Label><Input /></div>
    <div className="space-y-2"><Label>Lote</Label><Input defaultValue={item?.lote} /></div>
    <div className="space-y-2"><Label>Fecha Vencimiento</Label><Input type="date" defaultValue={item?.vencimiento !== 'N/A' ? item?.vencimiento : ''} /></div>
    <div className="space-y-2"><Label>Unidad Medida</Label><Input /></div>
    <div className="space-y-2"><Label>Presentación Comercial</Label><Input /></div>
    <div className="space-y-2"><Label>Registro Invima</Label><Input /></div>
    <div className="space-y-2"><Label>Cantidad</Label><Input type="number" defaultValue={item?.cantidad} /></div>
  </div>
);

const FormVarios = ({ item }: { item?: any }) => (
  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
    <div className="space-y-2"><Label>Fecha de Registro</Label><Input type="date" /></div>
    <div className="space-y-2"><Label>Nombre</Label><Input defaultValue={item?.item} /></div>
    <div className="space-y-2"><Label>Presentación Comercial</Label><Input /></div>
    <div className="space-y-2"><Label>Serie (cuando aplique)</Label><Input /></div>
    <div className="space-y-2"><Label>Registro Invima</Label><Input /></div>
    <div className="space-y-2"><Label>Clase de Riesgo</Label><Input /></div>
    <div className="space-y-2"><Label>Lote</Label><Input defaultValue={item?.lote} /></div>
    <div className="space-y-2"><Label>Cantidad</Label><Input type="number" defaultValue={item?.cantidad} /></div>
    <div className="space-y-2"><Label>Fecha de Vencimiento</Label><Input type="date" defaultValue={item?.vencimiento !== 'N/A' ? item?.vencimiento : ''} /></div>
  </div>
);

const FormReactivos = ({ item }: { item?: any }) => (
  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
    <div className="space-y-2"><Label>Fecha de Registro</Label><Input type="date" /></div>
    <div className="space-y-2"><Label>Nombre</Label><Input defaultValue={item?.item} /></div>
    <div className="space-y-2"><Label>Marca</Label><Input /></div>
    <div className="space-y-2"><Label>Presentación Comercial</Label><Input /></div>
    <div className="space-y-2"><Label>Registro Invima</Label><Input /></div>
    <div className="space-y-2"><Label>Clase de Riesgo</Label><Input /></div>
    <div className="space-y-2"><Label>Vida Útil</Label><Input /></div>
    <div className="space-y-2"><Label>Lote</Label><Input defaultValue={item?.lote} /></div>
    <div className="space-y-2"><Label>Cantidad</Label><Input type="number" defaultValue={item?.cantidad} /></div>
    <div className="space-y-2"><Label>Fecha de Vencimiento</Label><Input type="date" defaultValue={item?.vencimiento !== 'N/A' ? item?.vencimiento : ''} /></div>
  </div>
);

export function InvimaItemDialog({ isOpen, onOpenChange, category, itemToEdit }: InvimaItemDialogProps) {
  if (!category) return null;

  const isEditing = !!itemToEdit;
  const title = `${isEditing ? 'Editar' : 'Agregar'} ${categoryTitles[category]}`;
  const description = isEditing 
    ? "Modifique los campos necesarios para el insumo."
    : "Complete los campos para agregar un nuevo insumo.";
  const buttonText = isEditing ? 'Guardar Cambios' : 'Guardar Insumo';

  const renderForm = () => {
    switch (category) {
      case 'dispositivos':
        return <FormDispositivos item={itemToEdit} />;
      case 'medicamentos':
        return <FormMedicamentos item={itemToEdit} />;
      case 'varios':
        return <FormVarios item={itemToEdit} />;
      case 'reactivos':
        return <FormReactivos item={itemToEdit} />;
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
          <Button type="submit" onClick={() => onOpenChange(false)}>{buttonText}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
