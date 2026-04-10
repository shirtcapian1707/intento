'use client';

import { useState, useMemo } from 'react';
import { useFirestore, useCollection, useMemoFirebase, useFirebase } from '@/firebase';
import { collection, doc, deleteDoc, getDocs, updateDoc } from 'firebase/firestore';
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { PlusCircle, Search, Loader2, Trash2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { UserDialog } from '@/components/admin/UserDialog';
import type { UserProfile, Vehicle } from '@/lib/types';
import { useAuth } from '@/contexts/AuthContext';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useToast } from '@/hooks/use-toast';


export default function UsersPage() {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<UserProfile | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [userToDelete, setUserToDelete] = useState<UserProfile | null>(null);

  const { firestore, auth } = useFirebase();
  const { user, isLoading: isAuthLoading } = useAuth();
  const { toast } = useToast();


  const usersQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return collection(firestore, 'users');
  }, [firestore, user]);

  const { data: users, isLoading: isLoadingUsers } = useCollection<UserProfile>(usersQuery);

  const isLoading = isAuthLoading || isLoadingUsers;

  const handleAddNew = () => {
    setEditingUser(null);
    setIsDialogOpen(true);
  };

  const handleEdit = (user: UserProfile) => {
    setEditingUser(user);
    setIsDialogOpen(true);
  };
  
  const handleDeleteClick = (selectedUser: UserProfile) => {
    if (user?.uid === selectedUser.id) {
        toast({
            variant: "destructive",
            title: "Acción no permitida",
            description: "No puede eliminar su propia cuenta de administrador.",
        });
        return;
    }
    setUserToDelete(selectedUser);
    setIsDeleteDialogOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!firestore || !userToDelete) return;

    try {
        // 1. Unassign user from all vehicles
        const vehiclesRef = collection(firestore, 'vehicles');
        const allVehiclesSnap = await getDocs(vehiclesRef);
        const vehicleUpdates: Promise<void>[] = [];
        
        allVehiclesSnap.forEach(vehicleDoc => {
            const vehicleData = vehicleDoc.data() as Vehicle;
            const needsUpdate = (vehicleData.assignedDriverIds && vehicleData.assignedDriverIds.includes(userToDelete.id)) ||
                                (vehicleData.assignedAuxiliaryIds && vehicleData.assignedAuxiliaryIds.includes(userToDelete.id));

            if (needsUpdate) {
                const newDrivers = vehicleData.assignedDriverIds?.filter(id => id !== userToDelete.id);
                const newAuxiliaries = vehicleData.assignedAuxiliaryIds?.filter(id => id !== userToDelete.id);
                vehicleUpdates.push(updateDoc(vehicleDoc.ref, {
                    assignedDriverIds: newDrivers,
                    assignedAuxiliaryIds: newAuxiliaries
                }));
            }
        });
        await Promise.all(vehicleUpdates);

        // 2. Delete user document from 'users' collection
        const userRef = doc(firestore, 'users', userToDelete.id);
        await deleteDoc(userRef);

        // 3. If user is admin, delete from 'system_roles_admin' collection
        if (userToDelete.role === 'admin') {
            const adminRoleRef = doc(firestore, 'system_roles_admin', userToDelete.id);
            await deleteDoc(adminRoleRef);
        }

        toast({
            title: 'Usuario Eliminado',
            description: `El perfil de ${userToDelete.firstName} ${userToDelete.lastName} ha sido eliminado y desasignado de todos los vehículos.`,
        });
        
         toast({
            title: 'Nota Importante',
            description: 'La cuenta de autenticación del usuario no se elimina automáticamente. Debe ser eliminada desde la consola de Firebase.',
            duration: 9000,
        });

    } catch (error) {
        console.error("Error deleting user:", error);
        toast({
            variant: 'destructive',
            title: 'Error al eliminar',
            description: 'No se pudo eliminar el usuario. Revise los permisos.',
        });
    } finally {
        setIsDeleteDialogOpen(false);
        setUserToDelete(null);
    }
  };

  const filteredUsers = useMemo(() => {
    if (!users) return [];
    return users.filter(user => 
      user.firstName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.lastName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.username?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.role?.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [users, searchTerm]);

  return (
    <div className="flex flex-col gap-6">
       <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
         <div>
          <h1 className="text-2xl font-bold font-headline">Gestión de Usuarios</h1>
          <p className="text-muted-foreground">Añada, edite y gestione los usuarios del sistema.</p>
        </div>
        <Button onClick={handleAddNew}>
          <PlusCircle className="mr-2 h-4 w-4" />
          Añadir Usuario
        </Button>
      </div>

       <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input 
          placeholder="Buscar por nombre, usuario o rol..." 
          className="pl-10"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>

      <div className="border rounded-lg overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nombre</TableHead>
              <TableHead>Usuario</TableHead>
              <TableHead>Documento</TableHead>
              <TableHead>Rol (Cargo)</TableHead>
              <TableHead>Estado</TableHead>
              <TableHead className="text-right">Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={6} className="h-24 text-center">
                  <Loader2 className="mx-auto h-6 w-6 animate-spin" />
                </TableCell>
              </TableRow>
            ) : filteredUsers.length > 0 ? (
              filteredUsers.map((user) => (
                <TableRow key={user.id}>
                  <TableCell className="font-medium">{user.firstName} {user.lastName}</TableCell>
                  <TableCell className="text-muted-foreground">{user.username}</TableCell>
                  <TableCell className="text-muted-foreground">{user.docType} {user.docNumber}</TableCell>
                  <TableCell>{user.role}</TableCell>
                  <TableCell>
                    <Badge variant={user.isActive ? "success" : "destructive"}>
                      {user.isActive ? "Activo" : "Inactivo"}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end items-center gap-2">
                        <Button variant="ghost" size="sm" onClick={() => handleEdit(user)}>Editar</Button>
                        <Button variant="ghost" size="icon" onClick={() => handleDeleteClick(user)}>
                            <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            ) : (
               <TableRow>
                <TableCell colSpan={6} className="h-24 text-center">
                  No se encontraron usuarios.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
      <UserDialog 
        isOpen={isDialogOpen} 
        onOpenChange={setIsDialogOpen} 
        userToEdit={editingUser}
      />
      <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Está seguro que desea eliminar este usuario?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta acción no se puede deshacer. Se eliminará permanentemente el perfil de 
              <strong> {userToDelete?.firstName} {userToDelete?.lastName}</strong> de la base de datos y se desasignará de cualquier vehículo. La cuenta de autenticación deberá eliminarse manualmente.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive hover:bg-destructive/90"
              onClick={handleConfirmDelete}
            >
              Eliminar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
