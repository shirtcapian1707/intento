'use client';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Package, ClipboardPenLine, ArrowRight } from "lucide-react";
import Link from "next/link";
import { AuxiliaryOperationalSummary } from "@/components/auxiliary/AuxiliaryOperationalSummary";

const quickAccess = [
  {
    title: "Gestión Invima",
    description: "Controle los suministros médicos, medicamentos y más.",
    icon: Package,
    href: "/auxiliary/invima",
  },
  {
    title: "Control Diario",
    description: "Verifique insumos y registre faltantes.",
    icon: ClipboardPenLine,
    href: "/auxiliary/daily-control",
  },
];

export default function AuxiliaryDashboard() {
  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="text-3xl font-bold font-headline">Bienvenido, Auxiliar</h1>
        <p className="text-muted-foreground">Seleccione una tarea para comenzar.</p>
      </div>

      <AuxiliaryOperationalSummary />

      <div className="grid gap-6 md:grid-cols-2">
        {quickAccess.map((item) => (
          <Link href={item.href} key={item.title} className="group">
            <Card className="h-full transition-all group-hover:border-primary group-hover:shadow-lg">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-xl font-headline">{item.title}</CardTitle>
                  <item.icon className="h-8 w-8 text-muted-foreground transition-all group-hover:text-primary" />
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground">{item.description}</p>
                 <div className="mt-4 flex items-center font-semibold text-primary">
                  <span>Ir a la sección</span>
                  <ArrowRight className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-1" />
                </div>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
