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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { FileDown, PlusCircle } from "lucide-react";

const inventoryData = {
  dispositivos: [
    { item: "GUANTES DE MANEJO", stock: 50, status: "OK" },
    { item: "JERINGAS 5CC", stock: 100, status: "OK" },
    { item: "MASCARILLA N95", stock: 5, status: "FALTANTE" },
  ],
  medicamentos: [
    { item: "ADRENALINA", stock: 10, status: "OK" },
    { item: "AGUA DESTILADA", stock: 2, status: "FALTANTE" },
    { item: "DIPIRONA", stock: 20, status: "OK" },
  ],
  varios: [
    { item: "BOLSA ROJA", stock: 30, status: "OK" },
    { item: "GUARDIAN", stock: 4, status: "OK" },
  ],
  reactivos: [
    { item: "PRUEBA COVID-19", stock: 15, status: "OK" },
  ],
};

const tabsConfig = [
  { value: "dispositivos", label: "Dispositivos Médicos" },
  { value: "medicamentos", label: "Medicamentos" },
  { value: "varios", label: "Varios" },
  { value: "reactivos", label: "Reactivos" },
];

export default function InventoryPage() {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold font-headline">Control de Inventario Diario</h1>
          <p className="text-muted-foreground">Gestione el stock de suministros y registre las salidas.</p>
        </div>
        <div className="flex gap-2">
           <Button variant="outline">
            <FileDown className="mr-2 h-4 w-4" />
            Descargar Plantilla
          </Button>
          <Button>
            <PlusCircle className="mr-2 h-4 w-4" />
            Registrar Salida
          </Button>
        </div>
      </div>

      <Tabs defaultValue="dispositivos">
        <TabsList className="grid w-full grid-cols-2 md:grid-cols-4">
          {tabsConfig.map(tab => (
            <TabsTrigger key={tab.value} value={tab.value}>{tab.label}</TabsTrigger>
          ))}
        </TabsList>
        {tabsConfig.map(tab => (
          <TabsContent key={tab.value} value={tab.value}>
            <div className="border rounded-lg overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Ítem</TableHead>
                    <TableHead>Stock Actual</TableHead>
                    <TableHead>Estado</TableHead>
                    <TableHead className="text-right">Acciones</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {inventoryData[tab.value as keyof typeof inventoryData].map((supply) => (
                    <TableRow key={supply.item}>
                      <TableCell className="font-medium">{supply.item}</TableCell>
                      <TableCell>{supply.stock}</TableCell>
                      <TableCell>
                        <Badge variant={supply.status === "OK" ? "secondary" : "destructive"}>
                          {supply.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <Button variant="ghost" size="sm">Ver Lotes</Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </TabsContent>
        ))}
      </Tabs>
    </div>
  );
}
