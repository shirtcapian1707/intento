import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Truck, ArrowRight } from "lucide-react";
import Link from "next/link";

export default function DriverDashboard() {
  return (
    <div className="flex flex-col gap-8 items-center text-center">
      <div className="max-w-2xl">
        <h1 className="text-3xl font-bold font-headline">Bienvenido, Conductor</h1>
        <p className="text-muted-foreground mt-2">
          Su primera tarea del día es completar la inspección del vehículo. Asegúrese de revisar todos los puntos cuidadosamente.
        </p>
      </div>
      <Card className="w-full max-w-lg">
        <CardHeader>
          <CardTitle className="flex items-center justify-center gap-2 text-xl font-headline">
            <Truck />
            Inspección Preoperacional
          </CardTitle>
          <CardDescription>
            Este checklist es obligatorio antes de iniciar su ruta.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Link href="/driver/inspection" passHref>
            <Button size="lg" className="w-full">
              Comenzar Inspección
              <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}
