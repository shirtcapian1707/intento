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
import { PlusCircle, Search } from "lucide-react";
import { Input } from "@/components/ui/input";

const users = [
  { name: "Juan Perez", role: "Conductor", status: "Activo", email: "juan.perez@example.com" },
  { name: "Maria Rojas", role: "Auxiliar", status: "Activo", email: "maria.rojas@example.com" },
  { name: "Carlos Diaz", role: "Administrador", status: "Activo", email: "carlos.diaz@example.com" },
  { name: "Luisa Gomez", role: "Almacén", status: "Inactivo", email: "luisa.gomez@example.com" },
  { name: "Fernando Solano", role: "Conductor", status: "Activo", email: "fernando.solano@example.com" },
];

export default function UsersPage() {
  return (
    <div className="flex flex-col gap-6">
       <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
         <div>
          <h1 className="text-2xl font-bold font-headline">Gestión de Usuarios</h1>
          <p className="text-muted-foreground">Añada, edite y gestione los usuarios del sistema.</p>
        </div>
        <Button>
          <PlusCircle className="mr-2 h-4 w-4" />
          Añadir Usuario
        </Button>
      </div>

       <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input placeholder="Buscar por nombre, rol o email..." className="pl-10" />
      </div>

      <div className="border rounded-lg overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nombre</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Rol</TableHead>
              <TableHead>Estado</TableHead>
              <TableHead className="text-right">Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {users.map((user) => (
              <TableRow key={user.email}>
                <TableCell className="font-medium">{user.name}</TableCell>
                <TableCell className="text-muted-foreground">{user.email}</TableCell>
                <TableCell>{user.role}</TableCell>
                <TableCell>
                  <Badge variant={user.status === "Activo" ? "secondary" : "outline"}>
                    {user.status}
                  </Badge>
                </TableCell>
                <TableCell className="text-right">
                  <Button variant="ghost" size="sm">Editar</Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
