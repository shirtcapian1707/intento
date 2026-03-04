import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Car, Users, AlertTriangle } from "lucide-react";
import { OperationalSummary } from "@/components/admin/OperationalSummary";

export default function AdminDashboard() {
  const stats = [
    { title: "Vehículos Activos", value: "24 / 30", icon: Car },
    { title: "Usuarios Totales", value: "58", icon: Users },
    { title: "Alertas Hoy", value: "3", icon: AlertTriangle, color: "text-destructive" },
  ];

  return (
    <div className="flex flex-col gap-8">
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {stats.map((stat) => (
          <Card key={stat.title}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                {stat.title}
              </CardTitle>
              <stat.icon className={`h-4 w-4 text-muted-foreground ${stat.color || ''}`} />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stat.value}</div>
              <p className="text-xs text-muted-foreground">
                +2.1% desde el último mes
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      <OperationalSummary />

    </div>
  );
}
