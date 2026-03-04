import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Warehouse, ArrowRight } from "lucide-react";
import Link from "next/link";

export default function WarehouseDashboard() {
  return (
    <div className="flex flex-col gap-8 items-center text-center">
      <div className="max-w-2xl">
        <h1 className="text-3xl font-bold font-headline">Bienvenido, Personal de Almacén</h1>
        <p className="text-muted-foreground mt-2">
          Revise las nuevas solicitudes de suministros de las unidades y prepare los despachos.
        </p>
      </div>
      <Card className="w-full max-w-lg">
        <CardHeader>
          <CardTitle className="flex items-center justify-center gap-2 text-xl font-headline">
            <Warehouse />
            Solicitudes de Suministros
          </CardTitle>
          <CardDescription>
            Vea la lista de items solicitados por las unidades auxiliares.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Link href="/warehouse/requests" passHref>
            <Button size="lg" className="w-full">
              Ver Solicitudes
              <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}
