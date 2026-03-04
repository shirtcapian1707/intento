'use client';

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { AlertCircle, Clock } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';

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

      <div className="flex justify-end mt-4">
        <Button size="lg">Guardar Controles del Día</Button>
      </div>
    </div>
  );
}
