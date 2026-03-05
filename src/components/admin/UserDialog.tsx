'use client';

import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { doc, serverTimestamp, collection } from 'firebase/firestore';
import { useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import { useToast } from '@/hooks/use-toast';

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
import { UserProfile } from '@/contexts/AuthContext';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '../ui/form';
import { setDocumentNonBlocking } from '@/firebase/non-blocking-updates';
import { Loader2 } from 'lucide-react';
import type { Vehicle } from '@/lib/types';


const userProfileSchema = z.object({
  id: z.string().min(1, "El UID es requerido. Obtenlo desde la consola de Firebase."),
  username: z.string().min(3, "El nombre de usuario es requerido y debe tener al menos 3 caracteres.").regex(/^[a-z0-9_\\.]+$/, "Solo se permiten minúsculas, números, puntos y guiones bajos."),
  firstName: z.string().min(2, "El nombre es requerido."),
  lastName: z.string().min(2, "El apellido es requerido."),
  email: z.string().email("Email inválido."),
  docType: z.string().min(1, "Tipo de documento es requerido."),
  docNumber: z.string().min(1, "Número de documento es requerido."),
  role: z.enum(['admin', 'auxiliary', 'driver', 'warehouse'], { required_error: "El rol es requerido."}),
  placa: z.string().optional(),
  codSds: z.string().optional(),
  codInt: z.string().optional(),
  isActive: z.boolean().default(true),
});

type UserFormValues = z.infer<typeof userProfileSchema>;

type UserDialogProps = {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  userToEdit?: UserProfile | null;
};

export function UserDialog({ isOpen, onOpenChange, userToEdit }: UserDialogProps) {
  const firestore = useFirestore();
  const { toast } = useToast();
  const isEditing = !!userToEdit;

  const vehiclesQuery = useMemoFirebase(() => firestore ? collection(firestore, 'vehicles') : null, [firestore]);
  const { data: vehicles, isLoading: isLoadingVehicles } = useCollection<Vehicle>(vehiclesQuery);

  const form = useForm<UserFormValues>({
    resolver: zodResolver(userProfileSchema),
    defaultValues: {
      id: '',
      username: '',
      firstName: '',
      lastName: '',
      email: '',
      docType: '',
      docNumber: '',
      role: undefined,
      placa: '',
      codSds: '',
      codInt: '',
      isActive: true,
    },
  });

  useEffect(() => {
    if (userToEdit) {
      form.reset({
        id: userToEdit.id,
        username: userToEdit.username || '',
        firstName: userToEdit.firstName || '',
        lastName: userToEdit.lastName || '',
        email: userToEdit.email || '',
        docType: userToEdit.docType || '',
        docNumber: userToEdit.docNumber || '',
        role: userToEdit.role,
        placa: userToEdit.placa || '',
        codSds: userToEdit.codSds || '',
        codInt: userToEdit.codInt || '',
        isActive: userToEdit.isActive,
      });
    } else {
      form.reset({
        id: '',
        username: '',
        firstName: '',
        lastName: '',
        email: '',
        docType: '',
        docNumber: '',
        role: undefined,
        placa: '',
        codSds: '',
        codInt: '',
        isActive: true,
      });
    }
  }, [userToEdit, form, isOpen]);

  const onSubmit = async (data: UserFormValues) => {
    if (!firestore) {
        toast({ variant: "destructive", title: "Error", description: "La base de datos no está disponible." });
        return;
    }

    try {
        const userDocRef = doc(firestore, 'users', data.id);
        
        const profileData: Partial<UserProfile> = {
            ...data,
            placa: data.placa === 'unassigned' ? undefined : data.placa,
            updatedAt: serverTimestamp(),
        };

        if (!isEditing) {
            profileData.createdAt = serverTimestamp();
        }
        
        setDocumentNonBlocking(userDocRef, profileData, { merge: true });

        toast({
            title: `Usuario ${isEditing ? 'actualizado' : 'creado'}`,
            description: `El perfil para ${data.firstName} ${data.lastName} ha sido guardado.`,
        });

        onOpenChange(false);
    } catch (error) {
        console.error("Error saving user:", error);
        toast({
            variant: "destructive",
            title: "Error al guardar",
            description: "No se pudo guardar el perfil de usuario. Intente de nuevo.",
        });
    }
  };

  const selectedRole = form.watch('role');

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{isEditing ? 'Editar Usuario' : 'Añadir Nuevo Usuario'}</DialogTitle>
          <DialogDescription>
            {isEditing 
              ? "Modifique los detalles del usuario."
              : "Complete el perfil para el nuevo usuario. El UID debe obtenerse desde la consola de Firebase Authentication."
            }
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 max-h-[70vh] overflow-y-auto pr-4 py-4">
            
            <FormField
              control={form.control}
              name="id"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>User UID (de Firebase)</FormLabel>
                  <FormControl>
                    <Input placeholder="Copie el UID aquí" {...field} readOnly={isEditing} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            <FormField
              control={form.control}
              name="username"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Nombre de Usuario</FormLabel>
                  <FormControl>
                    <Input placeholder="juan.perez" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-2 gap-4">
               <FormField
                control={form.control}
                name="firstName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Nombre</FormLabel>
                    <FormControl><Input placeholder="Juan" {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
               <FormField
                control={form.control}
                name="lastName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Apellido</FormLabel>
                    <FormControl><Input placeholder="Perez" {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
             
             <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Email</FormLabel>
                    <FormControl><Input type="email" placeholder="usuario@vom.com" {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="docType"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Tipo Doc.</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                       <FormControl><SelectTrigger><SelectValue placeholder="Seleccione..." /></SelectTrigger></FormControl>
                       <SelectContent>
                          <SelectItem value="C.C.">C.C.</SelectItem>
                          <SelectItem value="C.E.">C.E.</SelectItem>
                          <SelectItem value="T.I.">T.I.</SelectItem>
                          <SelectItem value="Pasaporte">Pasaporte</SelectItem>
                       </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
               <FormField
                control={form.control}
                name="docNumber"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>No. Documento</FormLabel>
                    <FormControl><Input placeholder="123456789" {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="role"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Rol</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl><SelectTrigger><SelectValue placeholder="Seleccione un rol" /></SelectTrigger></FormControl>
                    <SelectContent>
                      <SelectItem value="admin">Administrador</SelectItem>
                      <SelectItem value="auxiliary">Auxiliar</SelectItem>
                      <SelectItem value="driver">Conductor</SelectItem>
                      <SelectItem value="warehouse">Almacén</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            {(selectedRole === 'driver' || selectedRole === 'auxiliary') && (
              <>
                 <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="codSds"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Cod. SDS</FormLabel>
                        <FormControl><Input placeholder="Código SDS" {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="codInt"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Cod. Int</FormLabel>
                        <FormControl><Input placeholder="Código Interno" {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                <FormField
                  control={form.control}
                  name="placa"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Placa de Móvil Asignada</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value || ''}>
                        <FormControl>
                            <SelectTrigger>
                                <SelectValue placeholder={isLoadingVehicles ? "Cargando móviles..." : "Asignar Móvil"} />
                            </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                            <SelectItem value="unassigned">Sin Asignar</SelectItem>
                            {vehicles?.map(v => <SelectItem key={v.id} value={v.licensePlate}>{v.licensePlate} ({v.cardIdentifier})</SelectItem>)}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </>
            )}
             <DialogFooter className="pt-4">
                <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
                <Button type="submit" disabled={form.formState.isSubmitting}>
                  {form.formState.isSubmitting ? <Loader2 className="animate-spin" /> : 'Guardar Cambios'}
                </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
