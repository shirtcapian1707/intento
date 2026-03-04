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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useState } from 'react';
import { vehicles } from '@/lib/mock-data';

type UserDialogProps = {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
};

export function UserDialog({ isOpen, onOpenChange }: UserDialogProps) {
  const [role, setRole] = useState('');
  
  const isWarehouse = role === 'warehouse';

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Gestionar Usuario</DialogTitle>
          <DialogDescription>
            Añada o edite los detalles del usuario.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-4 max-h-[70vh] overflow-y-auto pr-4">
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="fullName" className="text-right">
              Nombre
            </Label>
            <Input id="fullName" placeholder="Nombre Completo" className="col-span-3" />
          </div>
          
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="docType" className="text-right">
              Tipo Doc.
            </Label>
            <Select>
              <SelectTrigger className="col-span-3">
                <SelectValue placeholder="Seleccione un tipo" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="cc">C.C.</SelectItem>
                <SelectItem value="ti">T.I.</SelectItem>
                <SelectItem value="ce">C.E.</SelectItem>
                <SelectItem value="pasaporte">Pasaporte</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="docNumber" className="text-right">
              No. Doc.
            </Label>
            <Input id="docNumber" placeholder="Número de Documento" className="col-span-3" />
          </div>

          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="role" className="text-right">
              Rol
            </Label>
            <Select onValueChange={setRole}>
              <SelectTrigger className="col-span-3">
                <SelectValue placeholder="Seleccione un rol" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="admin">Administrador</SelectItem>
                <SelectItem value="auxiliary">Auxiliar</SelectItem>
                <SelectItem value="driver">Conductor</SelectItem>
                <SelectItem value="warehouse">Almacén</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {!isWarehouse && (
            <>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="codSds" className="text-right">
                  Cod. SDS
                </Label>
                <Input id="codSds" placeholder="Código SDS" className="col-span-3" />
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="codInt" className="text-right">
                  Cod. Int
                </Label>
                <Input id="codInt" placeholder="Código Interno" className="col-span-3" />
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="plate" className="text-right">
                  Placa
                </Label>
                <Select>
                  <SelectTrigger className="col-span-3">
                    <SelectValue placeholder="Asignar Placa" />
                  </SelectTrigger>
                  <SelectContent>
                    {vehicles.map(v => <SelectItem key={v.id} value={v.plate}>{v.plate}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="username" className="text-right">
                  Usuario
                </Label>
                <Input id="username" placeholder="nombre.apellido" className="col-span-3" />
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="password" className="text-right">
                  Contraseña
                </Label>
                <Input id="password" type="password" placeholder="••••••••" className="col-span-3" />
              </div>
            </>
          )}

        </div>
        <DialogFooter>
          <Button type="submit" onClick={() => onOpenChange(false)}>Guardar Cambios</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
