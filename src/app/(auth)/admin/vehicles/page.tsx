'use client';

import { useState, useMemo } from 'react';
import { useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import { collection } from 'firebase/firestore';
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
import { PlusCircle, Search, Loader2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { VehicleDialog } from '@/components/admin/VehicleDialog';
import type { Vehicle, UserProfile } from '@/lib/types';


export default function VehiclesPage() {
  const [isVehicleDialogOpen, setIsVehicleDialogOpen] = useState(false);
  const [editingVehicle, setEditingVehicle] = useState<Vehicle | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  
  const firestore = useFirestore();

  // Fetch Vehicles
  const vehiclesQuery = useMemoFirebase(() => {
    if (!firestore) return null;
    return collection(firestore, 'vehicles');
  }, [firestore]);
  const { data: vehicles, isLoading: isLoadingVehicles } = useCollection<Vehicle>(vehiclesQuery);

  // Fetch Users to map IDs to names
  const usersQuery = useMemoFirebase(() => {
    if (!firestore) return null;
    return collection(firestore, 'users');
  }, [firestore]);
  const { data: users, isLoading: isLoadingUsers } = useCollection<UserProfile>(usersQuery);

  const usersMap = useMemo(() => {
    if (!users) return new Map<string, string>();
    return new Map(users.map(u => [u.id, `${u.firstName} ${u.lastName}`]));
  }, [users]);

  const handleAddNew = () => {
    setEditingVehicle(null);
    setIsVehicleDialogOpen(true);
  };

  const handleEdit = (vehicle: Vehicle) => {
    setEditingVehicle(vehicle);
    setIsVehicleDialogOpen(true);
  };
  
  const filteredVehicles = useMemo(() => {
    if (!vehicles) return [];
    const lowercasedTerm = searchTerm.toLowerCase();
    
    const filtered = vehicles.filter(vehicle => {
      const driverNames = vehicle.assignedDriverIds?.map(id => usersMap.get(id) || '').join(' ').toLowerCase() || '';
      const auxiliaryNames = vehicle.assignedAuxiliaryIds?.map(id => usersMap.get(id) || '').join(' ').toLowerCase() || '';
      
      return vehicle.cardIdentifier.toLowerCase().includes(lowercasedTerm) ||
             vehicle.licensePlate.toLowerCase().includes(lowercasedTerm) ||
             driverNames.includes(lowercasedTerm) ||
             auxiliaryNames.includes(lowercasedTerm);
    });

    return filtered.sort((a, b) => a.cardIdentifier.localeCompare(b.cardIdentifier, undefined, { numeric: true }));
  }, [vehicles, searchTerm, usersMap]);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold font-headline">Gestión de Vehículos</h1>
          <p className="text-muted-foreground">Crea y administra la flota de vehículos.</p>
        </div>
        <div className="flex gap-2">
          <Button onClick={handleAddNew}>
            <PlusCircle className="mr-2 h-4 w-4" />
            Añadir Vehículo
          </Button>
        </div>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input 
          placeholder="Buscar por ID, placa o personal asignado..." 
          className="pl-10"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>

      <div className="border rounded-lg overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>ID</TableHead>
              <TableHead>Placa</TableHead>
              <TableHead>Tipo</TableHead>
              <TableHead>Conductor(es)</TableHead>
              <TableHead>Auxiliar(es)</TableHead>
              <TableHead>Estado</TableHead>
              <TableHead className="text-right">Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoadingVehicles || isLoadingUsers ? (
              <TableRow>
                <TableCell colSpan={7} className="h-24 text-center">
                  <Loader2 className="mx-auto h-6 w-6 animate-spin" />
                </TableCell>
              </TableRow>
            ) : filteredVehicles.length > 0 ? (
              filteredVehicles.map((vehicle) => (
                <TableRow key={vehicle.id}>
                  <TableCell className="font-medium">{vehicle.cardIdentifier}</TableCell>
                  <TableCell>{vehicle.licensePlate}</TableCell>
                  <TableCell>{vehicle.vehicleType}</TableCell>
                  <TableCell className="text-muted-foreground">
                    {vehicle.assignedDriverIds && vehicle.assignedDriverIds.length > 0 ? (
                    <div className="flex flex-col gap-1">
                        {vehicle.assignedDriverIds.map(id => (
                        <div key={id}>{usersMap.get(id) || 'ID no válido'}</div>
                        ))}
                    </div>
                    ) : (
                    'Sin asignar'
                    )}
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {vehicle.assignedAuxiliaryIds && vehicle.assignedAuxiliaryIds.length > 0 ? (
                    <div className="flex flex-col gap-1">
                        {vehicle.assignedAuxiliaryIds.map(id => (
                        <div key={id}>{usersMap.get(id) || 'ID no válido'}</div>
                        ))}
                    </div>
                    ) : (
                    'Sin asignar'
                    )}
                  </TableCell>
                  <TableCell>
                    <Badge variant={vehicle.isActive ? "success" : "destructive"}>
                      {vehicle.isActive ? "Activo" : "Inactivo"}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <Button variant="ghost" size="sm" onClick={() => handleEdit(vehicle)}>Editar</Button>
                  </TableCell>
                </TableRow>
              ))
            ) : (
               <TableRow>
                <TableCell colSpan={7} className="h-24 text-center">
                  No se encontraron vehículos.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
      <VehicleDialog 
        isOpen={isVehicleDialogOpen} 
        onOpenChange={setIsVehicleDialogOpen} 
        vehicleToEdit={editingVehicle}
      />
    </div>
  );
}
