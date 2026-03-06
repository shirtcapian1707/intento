'use client';

import { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useFirestore } from '@/firebase';
import { doc, getDoc, collection, query, where, getDocs, limit } from 'firebase/firestore';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { getAuxiliarySummaryAction } from '@/app/(auth)/auxiliary/actions';
import { AlertCircle, Bot, Loader2, Sparkles } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '../ui/alert';
import { DailySupplyUsage } from '@/lib/types';

export function AuxiliaryOperationalSummary() {
  const { userProfile } = useAuth();
  const firestore = useFirestore();
  const [isLoading, setIsLoading] = useState(false);
  const [summary, setSummary] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleGenerateSummary = async () => {
    if (!firestore || !userProfile || !userProfile.placa) {
      setError("No se puede generar el resumen. Faltan datos del usuario o del vehículo.");
      return;
    }
    
    setIsLoading(true);
    setSummary(null);
    setError(null);

    try {
      const today = new Date();
      const day = today.getDate();
      const monthId = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;
      const dateString = today.toISOString().split('T')[0];
      const placa = userProfile.placa;

      let observationsText = `Reporte de operaciones para el vehículo con placa ${placa} para la fecha ${dateString}.\n\n`;
      let dataFound = false;

      // Find vehicle document ID (cardIdentifier) to query supply usage
      const vehiclesRef = collection(firestore, 'vehicles');
      const q = query(vehiclesRef, where('licensePlate', '==', placa), limit(1));
      const vehicleSnap = await getDocs(q);

      if (vehicleSnap.empty) {
        setError("No se pudo encontrar el vehículo asignado a su perfil para buscar los consumos.");
        // Continue without supply usage if not found, as other reports might exist
      }
      const vehicleDocId = vehicleSnap.empty ? null : vehicleSnap.docs[0].id;
      
      const reportTypes = [
        { name: 'Aseo y Desinfección', collection: 'monthly_cleaning_reports', key: 'aseo' },
        { name: 'Niveles de Oxígeno', collection: 'monthly_oxygen_reports', key: 'oxigeno' },
        { name: 'Temperatura y Humedad', collection: 'monthly_temperature_reports', key: 'temperatura' },
        { name: 'Gestión de Residuos', collection: 'monthly_waste_reports', key: 'residuos' },
        { name: 'Checklist Biomédico', collection: 'monthly_biomedical_reports', key: 'biomedico' }
      ];
      
      for (const reportType of reportTypes) {
        const docId = `${placa}_${monthId}`;
        const docRef = doc(firestore, reportType.collection, docId);
        const docSnap = await getDoc(docRef);
        
        if (docSnap.exists()) {
          const data = docSnap.data();
          const todayEntry = data.dailyEntries?.[day];
          if (todayEntry) {
            dataFound = true;
            observationsText += `--- ${reportType.name} ---\n`;
            if (reportType.key === 'aseo') {
              observationsText += `Tareas realizadas: ${Object.keys(todayEntry.tasks || {}).filter(k => todayEntry.tasks[k]).join(', ') || 'Ninguna'}. Observaciones: ${todayEntry.observaciones || 'N/A'}\n\n`;
            } else if (reportType.key === 'oxigeno' && Array.isArray(todayEntry)) {
              const records = todayEntry.map((r: any) => `Bala Central: ${r.balaCentral} PSI, Bala Portátil: ${r.balaPortatil} PSI`).join('; ');
              observationsText += `Se tomaron ${todayEntry.length} lecturas. ${records}\n\n`;
            } else if (reportType.key === 'temperatura') {
              observationsText += `Registro AM: Temp ${todayEntry.am?.temp}°C, Humedad ${todayEntry.am?.hum}%. Registro PM: Temp ${todayEntry.pm?.temp}°C, Humedad ${todayEntry.pm?.hum}%. Observaciones: ${todayEntry.observations || 'N/A'}\n\n`;
            } else if (reportType.key === 'residuos') {
              const wasteValues = Object.entries(todayEntry.values || {}).map(([k,v]) => `${k}: ${v} kg`).join(', ');
              observationsText += `Residuos registrados: ${wasteValues || 'Ninguno'}\n\n`;
            } else if (reportType.key === 'biomedico') {
              const checkedItems = Object.values(todayEntry.checklistValues || {}).flatMap(Object.values).filter(v => v === 'no').length;
              observationsText += `Se completó el checklist. ${checkedItems} items marcados con 'NO'. Observaciones generales: ${todayEntry.observations || 'N/A'}\n\n`;
            }
          }
        }
      }

      if (vehicleDocId) {
        const supplyUsageQuery = query(
          collection(firestore, 'daily_supply_usage'), 
          where('vehicleId', '==', vehicleDocId),
          where('usageDate', '==', dateString)
        );
        const supplyUsageSnap = await getDocs(supplyUsageQuery);
        if (!supplyUsageSnap.empty) {
          dataFound = true;
          observationsText += `--- CONSUMO DE INSUMOS (FALTANTES REPORTADOS) ---\n`;
          supplyUsageSnap.docs.forEach(docSnap => {
            const usage = docSnap.data() as DailySupplyUsage;
            observationsText += `Insumo con faltante (Lote ID ${usage.inventoryLotId}), Cantidad: ${usage.quantityUsed}, Estado: ${usage.statusIndicator}, Notas: ${usage.notes || 'N/A'}\n`;
          });
          observationsText += '\n';
        }
      }
      
      if (!dataFound) {
         setError("No se encontraron registros para hoy para generar un resumen.");
         setIsLoading(false);
         return;
      }

      const result = await getAuxiliarySummaryAction(observationsText);
      
      if (result.error) {
        setError(result.error);
      } else if (result.summary) {
        setSummary(result.summary);
      }

    } catch (e) {
      console.error(e);
      setError('No se pudo generar el resumen. Ocurrió un error al buscar los datos.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Bot />
          Reporte de Operaciones con IA
        </CardTitle>
        <CardDescription>
          Genera un resumen consolidado de todas las actividades registradas hoy para tu móvil.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {error && (
          <Alert variant="destructive" className="mt-4">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>Error</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
         {summary && !isLoading && (
            <div className="prose prose-sm max-w-none rounded-md border bg-muted p-4 whitespace-pre-wrap">
              {summary}
            </div>
        )}
      </CardContent>
      <CardFooter>
        <Button onClick={handleGenerateSummary} disabled={isLoading}>
          {isLoading ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Analizando datos...
            </>
          ) : (
            <>
              <Sparkles className="mr-2 h-4 w-4" />
              Generar Reporte del Día
            </>
          )}
        </Button>
      </CardFooter>
    </Card>
  );
}
