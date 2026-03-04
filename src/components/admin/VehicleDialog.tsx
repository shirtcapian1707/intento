'use client';

import { useEffect, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { doc, serverTimestamp, collection } from 'firebase/firestore';
import { useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import { useToast } from '@/hooks/use-toast';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage, FormDescription } from '@/components/ui/form';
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '../ui/textarea';
import { Switch } from '../ui/switch';
import { Loader2 } from 'lucide-react';
import { setDocumentNonBlocking } from '@/firebase/non-blocking-updates';
import type { Vehicle, UserProfile } from '@/lib/types';


// Zod Schema
const vehicleFormSchema = z.object({
  cardIdentifier: z.string().min(1, "El identificador es requerido (ej: TAB-1)."),
  vehicleType: z.enum(['TAB', 'TAM'], { required_error: "El tipo de vehículo es requerido."}),
  licensePlate: z.string().min(1, "La placa es requerida."),
  description: z.string().optional(),
  assignedDriverId: z.string().optional(),
  assignedAuxiliaryId: z.string().optional(),
  isActive: z.boolean().default(true),
});

type VehicleFormValues = z.infer<typeof vehicleFormSchema>;

type VehicleDialogProps = {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  vehicleToEdit?: Vehicle | null;
};

export function VehicleDialog({ isOpen, onOpenChange, vehicleToEdit }: VehicleDialogProps) {
  const firestore = useFirestore();
  const { toast } = useToast();
  const isEditing = !!vehicleToEdit;

  // Fetch users for dropdowns
  const usersQuery = useMemoFirebase(() => firestore ? collection(firestore, 'users') : null, [firestore]);
  const { data: users, isLoading: isLoadingUsers } = useCollection<UserProfile>(usersQuery);

  const drivers = useMemo(() => users?.filter(u => u.role === 'driver') || [], [users]);
  const auxiliaries = useMemo(() => users?.filter(u => u.role === 'auxiliary') || [], [users]);

  const form = useForm<VehicleFormValues>({
    resolver: zodResolver(vehicleFormSchema),
    defaultValues: {
      cardIdentifier: '',
      vehicleType: undefined,
      licensePlate: '',
      description: '',
      assignedDriverId: '',
      assignedAuxiliaryId: '',
      isActive: true,
    },
  });

  useEffect(() => {
    if (isOpen) {
        if (vehicleToEdit) {
            form.reset({
                cardIdentifier: vehicleToEdit.cardIdentifier,
                vehicleType: vehicleToEdit.vehicleType,
                licensePlate: vehicleToEdit.licensePlate,
                description: vehicleToEdit.description || '',
                assignedDriverId: vehicleToEdit.assignedDriverId || '',
                assignedAuxiliaryId: vehicleToEdit.assignedAuxiliaryId || '',
                isActive: vehicleToEdit.isActive,
            });
        } else {
            form.reset({
                cardIdentifier: '',
                vehicleType: undefined,
                licensePlate: '',
                description: '',
                assignedDriverId: '',
                assignedAuxiliaryId: '',
                isActive: true,
            });
        }
    }
  }, [vehicleToEdit, form, isOpen]);

  const onSubmit = async (data: VehicleFormValues) => {
    if (!firestore) return;
    try {
        const vehicleDocRef = doc(firestore, 'vehicles', data.cardIdentifier);
        
        const vehicleData = {
            ...data,
            assignedDriverId: data.assignedDriverId === 'unassigned' ? undefined : data.assignedDriverId,
            assignedAuxiliaryId: data.assignedAuxiliaryId === 'unassigned' ? undefined : data.assignedAuxiliaryId,
            updatedAt: serverTimestamp(),
            ...(isEditing ? {} : { createdAt: serverTimestamp() }),
        };
        
        setDocumentNonBlocking(vehicleDocRef, vehicleData, { merge: true });

        toast({
            title: `Vehículo ${isEditing ? 'actualizado' : 'creado'}`,
            description: `El vehículo ${data.cardIdentifier} ha sido guardado.`,
        });

        onOpenChange(false);
    } catch (error) {
        console.error("Error saving vehicle:", error);
        toast({
            variant: "destructive",
            title: "Error al guardar",
            description: "No se pudo guardar el vehículo. Intente de nuevo.",
        });
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{isEditing ? 'Editar Vehículo' : 'Añadir Nuevo Vehículo'}</DialogTitle>
          <DialogDescription>
            {isEditing 
              ? "Modifique los detalles del vehículo."
              : "Complete la información para el nuevo vehículo."
            }
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 max-h-[70vh] overflow-y-auto pr-4 py-4">
            <FormField control={form.control} name="cardIdentifier" render={({ field }) => (
                <FormItem>
                    <FormLabel>Identificador (ID)</FormLabel>
                    <FormControl><Input placeholder="TAB-1" {...field} readOnly={isEditing} /></FormControl>
                    <FormMessage />
                </FormItem>
            )}/>

            <div className="grid grid-cols-2 gap-4">
              <FormField control={form.control} name="vehicleType" render={({ field }) => (
                  <FormItem>
                      <FormLabel>Tipo</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl><SelectTrigger><SelectValue placeholder="Seleccione..." /></SelectTrigger></FormControl>
                        <SelectContent>
                          <SelectItem value="TAB">TAB</SelectItem>
                          <SelectItem value="TAM">TAM</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                  </FormItem>
              )}/>
              <FormField control={form.control} name="licensePlate" render={({ field }) => (
                  <FormItem>
                      <FormLabel>Placa</FormLabel>
                      <FormControl><Input placeholder="SGH-456" {...field} /></FormControl>
                      <FormMessage />
                  </FormItem>
              )}/>
            </div>
            
            <FormField control={form.control} name="description" render={({ field }) => (
                <FormItem>
                    <FormLabel>Descripción</FormLabel>
                    <FormControl><Textarea placeholder="Notas adicionales sobre el vehículo..." {...field} className="normal-case" /></FormControl>
                    <FormMessage />
                </FormItem>
            )}/>
            
            <FormField control={form.control} name="assignedDriverId" render={({ field }) => (
                <FormItem>
                    <FormLabel>Conductor Asignado</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value || ''}>
                        <FormControl><SelectTrigger><SelectValue placeholder={isLoadingUsers ? "Cargando..." : "Seleccione conductor"} /></SelectTrigger></FormControl>
                        <SelectContent>
                            <SelectItem value="unassigned">Sin Asignar</SelectItem>
                            {drivers.map(d => <SelectItem key={d.id} value={d.id}>{d.firstName} {d.lastName}</SelectItem>)}
                        </SelectContent>
                    </Select>
                    <FormMessage />
                </FormItem>
            )}/>
            
            <FormField control={form.control} name="assignedAuxiliaryId" render={({ field }) => (
                <FormItem>
                    <FormLabel>Auxiliar Asignado</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value || ''}>
                        <FormControl><SelectTrigger><SelectValue placeholder={isLoadingUsers ? "Cargando..." : "Seleccione auxiliar"} /></SelectTrigger></FormControl>
                        <SelectContent>
                            <SelectItem value="unassigned">Sin Asignar</SelectItem>
                            {auxiliaries.map(a => <SelectItem key={a.id} value={a.id}>{a.firstName} {a.lastName}</SelectItem>)}
                        </SelectContent>
                    </Select>
                    <FormMessage />
                </FormItem>
            )}/>

             <FormField control={form.control} name="isActive" render={({ field }) => (
                <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3 shadow-sm">
                    <div className="space-y-0.5">
                        <FormLabel>Vehículo Activo</FormLabel>
                        <FormDescription>Define si el vehículo está operativo en el sistema.</FormDescription>
                    </div>
                    <FormControl>
                        <Switch checked={field.value} onCheckedChange={field.onChange} />
                    </FormControl>
                </FormItem>
             )}/>

            <DialogFooter className="pt-4">
                <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
                <Button type="submit" disabled={form.formState.isSubmitting}>
                  {form.formState.isSubmitting ? <Loader2 className="animate-spin" /> : 'Guardar'}
                </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
