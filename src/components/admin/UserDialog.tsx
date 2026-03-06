'use client';

import { useEffect, useState, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { doc, serverTimestamp, collection, setDoc, deleteDoc } from 'firebase/firestore';
import { useFirebase, useCollection, useMemoFirebase } from '@/firebase';
import { useToast } from '@/hooks/use-toast';
import { getAuth, createUserWithEmailAndPassword } from 'firebase/auth';
import { initializeApp, deleteApp } from 'firebase/app';
import { firebaseConfig } from '@/firebase/config';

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
import { Loader2, Eye, EyeOff } from 'lucide-react';
import type { Vehicle } from '@/lib/types';

const userCreationSchema = z.object({
  username: z.string().min(1, "El nombre de usuario es requerido."),
  firstName: z.string().min(2, "El nombre es requerido."),
  lastName: z.string().min(2, "El apellido es requerido."),
  password: z.string().min(6, "La contraseña debe tener al menos 6 caracteres."),
  docType: z.string().min(1, "Tipo de documento es requerido."),
  docNumber: z.string().min(1, "Número de documento es requerido."),
  role: z.enum(['admin', 'auxiliary', 'driver', 'warehouse'], { required_error: "El rol es requerido."}),
  placa: z.string().optional(),
  codSds: z.string().optional(),
  codInt: z.string().optional(),
  isActive: z.boolean().default(true),
});

const userEditingSchema = userCreationSchema.omit({ password: true }).extend({
    username: z.string().min(1, "El nombre de usuario es requerido.").readonly(), // Make username readonly on edit
});

type UserDialogProps = {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  userToEdit?: UserProfile | null;
};

export function UserDialog({ isOpen, onOpenChange, userToEdit }: UserDialogProps) {
  const { firestore, auth } = useFirebase();
  const { toast } = useToast();
  const isEditing = !!userToEdit;
  const [showPassword, setShowPassword] = useState(false);

  const vehiclesQuery = useMemoFirebase(() => firestore ? collection(firestore, 'vehicles') : null, [firestore]);
  const { data: vehicles, isLoading: isLoadingVehicles } = useCollection<Vehicle>(vehiclesQuery);

  const form = useForm({
    resolver: zodResolver(isEditing ? userEditingSchema : userCreationSchema),
    defaultValues: {
      username: '',
      firstName: '',
      lastName: '',
      password: '',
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
        username: userToEdit.username.toLowerCase() || '',
        firstName: userToEdit.firstName.toUpperCase() || '',
        lastName: userToEdit.lastName.toUpperCase() || '',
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
        username: '',
        firstName: '',
        lastName: '',
        password: '',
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

  const onSubmit = async (data: any) => {
    if (!firestore || !auth) {
        toast({ variant: "destructive", title: "Error", description: "La base de datos no está disponible." });
        return;
    }

    try {
        let userId = userToEdit?.id;
        
        const lowercasedUsername = data.username.toLowerCase();
        const uppercasedFirstName = data.firstName.toUpperCase();
        const uppercasedLastName = data.lastName.toUpperCase();
        const email = `${lowercasedUsername}@vom.app`;
        const placaValue = data.placa === 'unassigned' ? '' : data.placa;

        if (isEditing && userId) {
            const userDocRef = doc(firestore, 'users', userId);
            
            const { username, ...updateData } = data;
            const profileData: Partial<UserProfile> = {
                ...updateData,
                firstName: uppercasedFirstName,
                lastName: uppercasedLastName,
                placa: placaValue,
                updatedAt: serverTimestamp(),
            };
            await setDoc(userDocRef, profileData, { merge: true });
            
        } else {
            // Create a temporary app instance to create the user without signing out the admin
            const tempAppName = `user-creation-${Date.now()}`;
            const tempApp = initializeApp(firebaseConfig, tempAppName);
            const tempAuth = getAuth(tempApp);

            try {
                const userCredential = await createUserWithEmailAndPassword(tempAuth, email, data.password);
                userId = userCredential.user.uid;

                const userDocRef = doc(firestore, 'users', userId);

                const { password, ...profileData } = data; 
                const newProfileData: UserProfile = {
                    ...profileData,
                    username: lowercasedUsername,
                    firstName: uppercasedFirstName,
                    lastName: uppercasedLastName,
                    id: userId,
                    email: email,
                    placa: placaValue,
                    createdAt: serverTimestamp(),
                    updatedAt: serverTimestamp(),
                };
                
                await setDoc(userDocRef, newProfileData);
            } catch (creationError) {
                // Re-throw to be caught by the outer catch block which shows the toast.
                throw creationError;
            } finally {
                // Clean up the temporary app instance
                await deleteApp(tempApp);
            }
        }

        // Manage admin role in `system_roles_admin` collection
        if (userId) {
            const adminRoleDocRef = doc(firestore, 'system_roles_admin', userId);
            if (data.role === 'admin') {
                // For new or edited admin, create/ensure the role document exists.
                await setDoc(adminRoleDocRef, {}); // Empty doc is sufficient for `exists()` check.
            } else if (isEditing && userToEdit.role === 'admin') {
                // If editing and the role is changed *from* admin, remove the role doc.
                await deleteDoc(adminRoleDocRef);
            }
        }


        toast({
            title: `Usuario ${isEditing ? 'actualizado' : 'creado'}`,
            description: `El perfil para ${uppercasedFirstName} ${uppercasedLastName} ha sido guardado.`,
        });

        onOpenChange(false);
    } catch (error: any) {
        console.error("Error saving user:", error);
        let description = "No se pudo guardar el perfil de usuario. Intente de nuevo.";
        if (error.code === 'permission-denied') {
            description = "Permiso denegado. Asegúrese de tener rol de administrador para crear o editar usuarios."
        } else if (error.code === 'auth/email-already-in-use') {
            description = 'El nombre de usuario ya está en uso. Por favor, elija otro.';
        } else if (error.code === 'auth/invalid-email') {
            description = 'El nombre de usuario no es válido para generar un email interno. Evite caracteres especiales.';
        }
        toast({
            variant: "destructive",
            title: "Error al guardar",
            description: description,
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
              : "Complete el perfil para el nuevo usuario."
            }
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 max-h-[70vh] overflow-y-auto pr-4 py-4">
            
            <FormField
              control={form.control}
              name="username"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Nombre de Usuario</FormLabel>
                  <FormControl>
                    <Input placeholder="juan.perez" {...field} disabled={isEditing} />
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
                    <FormControl><Input placeholder="JUAN" {...field} /></FormControl>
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
                    <FormControl><Input placeholder="PEREZ" {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            
            {!isEditing && (
                <FormField
                    control={form.control}
                    name="password"
                    render={({ field }) => (
                    <FormItem>
                        <FormLabel>Contraseña</FormLabel>
                        <FormControl>
                          <div className="relative">
                            <Input
                              type={showPassword ? 'text' : 'password'}
                              placeholder="Mínimo 6 caracteres"
                              {...field}
                            />
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className="absolute inset-y-0 right-0 h-full px-3 text-muted-foreground hover:text-foreground"
                              onClick={() => setShowPassword((prev) => !prev)}
                            >
                              {showPassword ? (
                                <EyeOff className="h-4 w-4" />
                              ) : (
                                <Eye className="h-4 w-4" />
                              )}
                              <span className="sr-only">
                                {showPassword ? 'Ocultar' : 'Mostrar'} contraseña
                              </span>
                            </Button>
                          </div>
                        </FormControl>
                        <FormMessage />
                    </FormItem>
                    )}
                />
            )}

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="docType"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Tipo Doc.</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value} defaultValue={field.value}>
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
                  <Select onValueChange={field.onChange} value={field.value} defaultValue={field.value}>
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
