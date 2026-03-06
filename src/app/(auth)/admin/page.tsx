'use client';

import { useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import { collection, query, where } from 'firebase/firestore';
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Car, Users, AlertTriangle, Loader2 } from "lucide-react";
import { OperationalSummary } from "@/components/admin/OperationalSummary";
import type { Vehicle, UserProfile, DailySupplyUsage } from '@/lib/types';
import { useAuth } from '@/contexts/AuthContext';
import { useMemo } from 'react';

export default function AdminDashboard() {
  const firestore = useFirestore();
  const { user } = useAuth();

  // Fetch Vehicles
  const vehiclesQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return collection(firestore, 'vehicles');
  }, [firestore, user]);
  const { data: vehicles, isLoading: isLoadingVehicles } = useCollection<Vehicle>(vehiclesQuery);

  // Fetch Users
  const usersQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return collection(firestore, 'users');
  }, [firestore, user]);
  const { data: users, isLoading: isLoadingUsers } = useCollection<UserProfile>(usersQuery);

  // Fetch Today's Supply Usage records to count alerts
  const todayDateString = useMemo(() => new Date().toISOString().split('T')[0], []);
  const supplyUsageQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return query(
        collection(firestore, 'daily_supply_usage'), 
        where('usageDate', '==', todayDateString)
    );
  }, [firestore, user, todayDateString]);
  const { data: todaysSupplyUsage, isLoading: isLoadingAlerts } = useCollection<DailySupplyUsage>(supplyUsageQuery);
  
  const alertsToday = useMemo(() => {
      if (!todaysSupplyUsage) return 0;
      return todaysSupplyUsage.filter(usage => usage.statusIndicator !== 'OK').length;
  }, [todaysSupplyUsage]);

  const activeVehicles = vehicles?.filter(v => v.isActive).length ?? 0;
  const totalVehicles = vehicles?.length ?? 0;
  const totalUsers = users?.length ?? 0;

  const stats = [
    { title: "Vehículos Activos", value: `${activeVehicles} / ${totalVehicles}`, icon: Car, loading: isLoadingVehicles },
    { title: "Usuarios Totales", value: totalUsers.toString(), icon: Users, loading: isLoadingUsers },
    { title: "Alertas Hoy", value: alertsToday.toString(), icon: AlertTriangle, color: alertsToday > 0 ? "text-destructive" : "", loading: isLoadingAlerts },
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
              {stat.loading ? (
                <div className="h-8 flex items-center">
                  <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
                </div>
              ) : (
                <div className="text-2xl font-bold">{stat.value}</div>
              )}
              <p className="text-xs text-muted-foreground">
                Datos en tiempo real
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      <OperationalSummary />

    </div>
  );
}
