'use client';

import { useState, useMemo } from 'react';
import * as ExcelJS from 'exceljs';
import { es } from 'date-fns/locale';
import { format } from 'date-fns';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { AlertCircle, Clock, Download } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { useMockAuth } from '@/contexts/MockAuthContext';
import { users, vehicles } from '@/lib/mock-data';

const TEMP_MIN = 5;
const TEMP_MAX = 31;
const HUM_MIN = 49;
const HUM_MAX = 71;

type Reading = {
  temp: string;
  hum: string;
  time: string | null;
  tempError: boolean;
  humError: boolean;
};

export default function TemperaturePage() {
  const { toast } = useToast();
  const { role } = useMockAuth();
  const [observations, setObservations] = useState('');
  const [amReading, setAmReading] = useState<Reading>({
    temp: '',
    hum: '',
    time: null,
    tempError: false,
    humError: false,
  });

  const [pmReading, setPmReading] = useState<Reading>({
    temp: '',
    hum: '',
    time: null,
    tempError: false,
    humError: false,
  });

  const { currentUser, assignedVehicle } = useMemo(() => {
    if (role !== 'auxiliary') return { currentUser: null, assignedVehicle: null };
    
    const currentUserName = 'Maria Rojas'; 
    const user = users.find(u => u.name === currentUserName);
    
    if (!user) return { currentUser: null, assignedVehicle: null };

    const userLastName = user.name.split(' ')[1]?.toUpperCase();
    const vehicle = vehicles.find(v => v.personnel.includes(userLastName));
    
    return { currentUser: user, assignedVehicle: vehicle || null };
  }, [role]);

  const handleInputChange = (
    period: 'am' | 'pm',
    field: 'temp' | 'hum',
    value: string
  ) => {
    const numericValue = parseFloat(value);
    const updater = period === 'am' ? setAmReading : setPmReading;

    updater((prev) => {
      let tempError = prev.tempError;
      let humError = prev.humError;

      if (field === 'temp') {
        tempError = !isNaN(numericValue) && (numericValue < TEMP_MIN || numericValue > TEMP_MAX);
      } else {
        humError = !isNaN(numericValue) && (numericValue < HUM_MIN || numericValue > HUM_MAX);
      }
      
      return {
        ...prev,
        [field]: value,
        tempError,
        humError
      };
    });
  };

  const handleRegister = (period: 'am' | 'pm') => {
    const updater = period === 'am' ? setAmReading : setPmReading;
    updater((prev) => ({
      ...prev,
      time: new Date().toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit', hour12: true }),
    }));
  };

  const handleExport = async () => {
    if (!currentUser || !assignedVehicle) {
        toast({ variant: "destructive", title: "Error", description: "No se pueden cargar los datos del usuario o del vehículo." });
        return;
    }

    try {
        const response = await fetch(`/templates/temperatura_y_humedad.xlsx`);
        if (!response.ok) throw new Error(`Plantilla no encontrada: temperatura_y_humedad.xlsx`);
        
        const arrayBuffer = await response.arrayBuffer();
        const workbook = new ExcelJS.Workbook();
        await workbook.xlsx.load(arrayBuffer);
        const worksheet = workbook.worksheets[0];

        const now = new Date();
        const monthName = format(now, 'MMMM', { locale: es }).toUpperCase();
        const year = now.getFullYear();
        const dayOfMonth = now.getDate();

        // 1. Fill Header
        worksheet.getCell('G4').value = assignedVehicle.id;
        worksheet.getCell('F5').value = monthName;
        worksheet.getCell('U5').value = year;
        worksheet.getCell('AQ5').value = currentUser.name;
        worksheet.getCell('L6').value = currentUser.docType;
        worksheet.getCell('AT6').value = currentUser.docNumber;
        worksheet.getCell('F7').value = currentUser.role;

        // 2. Data processing
        const dayColumns = [
            'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M', 'N', 'O', 'P', 'Q', 'R', 'S',
            'T', 'U', 'V', 'W', 'X', 'Y', 'Z', 'AA', 'AB', 'AC', 'AD', 'AE',
            'AF', 'AG', 'AH', 'AI', 'AJ', 'AK', 'AL', 'AM', 'AN', 'AO', 'AP',
            'AQ', 'AR', 'AS', 'AT', 'AU', 'AV', 'AW', 'AX', 'AY', 'AZ', 'BA',
            'BB', 'BC', 'BD', 'BE', 'BF', 'BG', 'BH', 'BI', 'BJ', 'BK', 'BL', 'BM', 'BN'
        ];

        if (dayOfMonth >= 1) {
            const amColIndex = (dayOfMonth - 1) * 2;
            const pmColIndex = amColIndex + 1;

            if (amColIndex < dayColumns.length && pmColIndex < dayColumns.length) {
                const amCol = dayColumns[amColIndex];
                const pmCol = dayColumns[pmColIndex];

                // Temperature
                if (amReading.temp) {
                    const tempValue = Math.round(parseFloat(amReading.temp));
                    if (tempValue >= TEMP_MIN && tempValue <= TEMP_MAX) {
                        const tempRow = 10 + (TEMP_MAX - tempValue);
                        worksheet.getCell(`${amCol}${tempRow}`).value = 'X';
                    }
                }
                if (pmReading.temp) {
                    const tempValue = Math.round(parseFloat(pmReading.temp));
                     if (tempValue >= TEMP_MIN && tempValue <= TEMP_MAX) {
                        const tempRow = 10 + (TEMP_MAX - tempValue);
                        worksheet.getCell(`${pmCol}${tempRow}`).value = 'X';
                    }
                }

                // Humidity
                if (amReading.hum) {
                    const humValue = Math.round(parseFloat(amReading.hum));
                     if (humValue >= HUM_MIN && humValue <= HUM_MAX) {
                        const humRow = 40 + (HUM_MAX - humValue);
                        worksheet.getCell(`${amCol}${humRow}`).value = 'X';
                    }
                }
                 if (pmReading.hum) {
                    const humValue = Math.round(parseFloat(pmReading.hum));
                     if (humValue >= HUM_MIN && humValue <= HUM_MAX) {
                        const humRow = 40 + (HUM_MAX - humValue);
                        worksheet.getCell(`${pmCol}${humRow}`).value = 'X';
                    }
                }
                
                // Time
                if (amReading.time) {
                    worksheet.getCell(`${amCol}66`).value = amReading.time;
                }
                if (pmReading.time) {
                    worksheet.getCell(`${pmCol}66`).value = pmReading.time;
                }
            }
        }
        
        // 3. Footer
        worksheet.getCell('B67').value = currentUser.name;
        worksheet.getCell('N67').value = observations;

        // 4. Download
        const buffer = await workbook.xlsx.writeBuffer();
        const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `temperatura_y_humedad_${assignedVehicle.id}_${now.toISOString().split('T')[0]}.xlsx`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        a.remove();
        toast({ title: "Exportación Exitosa", description: `Se ha generado el reporte de temperatura y humedad.` });

    } catch (error) {
        console.error("Error exporting temperature/humidity:", error);
        toast({ variant: "destructive", title: "Error de Exportación", description: `No se pudo generar el archivo Excel. ${error instanceof Error ? error.message : ''}` });
    }
  };

  const renderReadingCard = (
    title: string,
    period: 'am' | 'pm',
    reading: Reading,
  ) => {
    return (
      <Card>
        <CardHeader>
          <CardTitle>{title}</CardTitle>
          <CardDescription>Registre la temperatura y humedad del ambiente.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor={`${period}-temp`}>Temperatura (°C)</Label>
            <Input
              id={`${period}-temp`}
              type="number"
              placeholder={`Ej: ${TEMP_MIN} - ${TEMP_MAX}`}
              value={reading.temp}
              onChange={(e) => handleInputChange(period, 'temp', e.target.value)}
              className={reading.tempError ? 'border-destructive focus-visible:ring-destructive' : ''}
            />
            {reading.tempError && (
               <Alert variant="destructive" className="mt-2">
                <AlertCircle className="h-4 w-4" />
                <AlertTitle>Alerta de Temperatura</AlertTitle>
                <AlertDescription>
                  El valor debe estar entre {TEMP_MIN}°C y {TEMP_MAX}°C.
                </AlertDescription>
              </Alert>
            )}
          </div>
          <div className="space-y-2">
            <Label htmlFor={`${period}-hum`}>Humedad (%)</Label>
            <Input
              id={`${period}-hum`}
              type="number"
              placeholder={`Ej: ${HUM_MIN} - ${HUM_MAX}`}
              value={reading.hum}
              onChange={(e) => handleInputChange(period, 'hum', e.target.value)}
               className={reading.humError ? 'border-destructive focus-visible:ring-destructive' : ''}
            />
             {reading.humError && (
               <Alert variant="destructive" className="mt-2">
                <AlertCircle className="h-4 w-4" />
                <AlertTitle>Alerta de Humedad</AlertTitle>
                <AlertDescription>
                   El valor debe estar entre {HUM_MIN}% y {HUM_MAX}%.
                </AlertDescription>
              </Alert>
            )}
          </div>
        </CardContent>
        <CardFooter className="flex justify-between items-center">
          <Button onClick={() => handleRegister(period)} disabled={!reading.temp || !reading.hum}>
            Registrar {period.toUpperCase()}
          </Button>
          {reading.time && (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Clock className="h-4 w-4" />
              <span>Registrado a las: {reading.time}</span>
            </div>
          )}
        </CardFooter>
      </Card>
    );
  };
  

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold font-headline">Control de Temperatura y Humedad</h1>
        <p className="text-muted-foreground">Realice los registros para los turnos de AM y PM.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {renderReadingCard('Registro AM', 'am', amReading)}
        {renderReadingCard('Registro PM', 'pm', pmReading)}
      </div>

       <Card>
        <CardHeader>
          <CardTitle>Observaciones</CardTitle>
          <CardDescription>Añada cualquier observación o evento relevante ocurrido durante el turno.</CardDescription>
        </CardHeader>
        <CardContent>
          <Textarea 
            placeholder="Ej: Se realizó limpieza del sensor de temperatura a las 10:00 AM..." 
            rows={4} 
            className="normal-case"
            value={observations}
            onChange={(e) => setObservations(e.target.value)}
          />
        </CardContent>
      </Card>

      <div className="flex justify-end mt-4 gap-4">
        <Button size="lg" variant="outline" onClick={handleExport}>
          <Download className="mr-2" />
          Exportar Reporte
        </Button>
        <Button size="lg">Guardar Controles del Día</Button>
      </div>
    </div>
  );
}
