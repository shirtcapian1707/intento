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
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";

const requests = [
  { unit: "TAB-3", item: "MASCARILLA N95", quantity: 50, date: "2024-05-20", status: "Pendiente" },
  { unit: "TAM-2", item: "AGUA DESTILADA", quantity: 10, date: "2024-05-20", status: "Pendiente" },
  { unit: "TAB-1", item: "JERINGAS 5CC", quantity: 200, date: "2024-05-19", status: "Listo" },
  { unit: "TAB-6", item: "GUANTES DE MANEJO", quantity: 100, date: "2024-05-18", status: "Entregado" },
];

export default function RequestsPage() {
  return (
    <div className="flex flex-col gap-6">
       <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
         <div>
          <h1 className="text-2xl font-bold font-headline">Solicitudes de Suministros</h1>
          <p className="text-muted-foreground">Gestione las solicitudes automáticas generadas por las unidades.</p>
        </div>
      </div>

       <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input placeholder="Buscar por unidad o ítem..." className="pl-10" />
      </div>

      <div className="border rounded-lg overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Unidad</TableHead>
              <TableHead>Ítem Solicitado</TableHead>
              <TableHead>Cantidad</TableHead>
              <TableHead>Fecha</TableHead>
              <TableHead>Estado</TableHead>
              <TableHead className="text-right">Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {requests.map((req) => (
              <TableRow key={`${req.unit}-${req.item}-${req.date}`}>
                <TableCell className="font-medium">{req.unit}</TableCell>
                <TableCell>{req.item}</TableCell>
                <TableCell>{req.quantity}</TableCell>
                <TableCell>{req.date}</TableCell>
                <TableCell>
                  <Badge variant={
                    req.status === "Pendiente" ? "destructive" : 
                    req.status === "Listo" ? "default" : "secondary"
                  }>
                    {req.status}
                  </Badge>
                </TableCell>
                <TableCell className="text-right">
                  {req.status === "Pendiente" && (
                    <Button variant="secondary" size="sm">Marcar como Listo</Button>
                  )}
                   {req.status === "Listo" && (
                    <Button variant="outline" size="sm">Imprimir Rótulo</Button>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
