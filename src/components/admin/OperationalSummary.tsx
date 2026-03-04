'use client';

import { useFormState, useFormStatus } from 'react-dom';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { getSummaryAction } from '@/app/(auth)/admin/actions';
import { AlertCircle, Bot, Loader2, Sparkles } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '../ui/alert';

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending}>
      {pending ? (
        <>
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          Generando...
        </>
      ) : (
        <>
          <Sparkles className="mr-2 h-4 w-4" />
          Generar Resumen IA
        </>
      )}
    </Button>
  );
}

export function OperationalSummary() {
  const initialState = { summary: null, error: null };
  const [state, formAction] = useFormState(getSummaryAction, initialState);

  return (
    <Card>
      <form action={formAction}>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Bot />
            Resumen Operacional con IA
          </CardTitle>
          <CardDescription>
            Pegue las observaciones de los conductores y auxiliares para generar un resumen diario conciso.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Textarea
            name="observations"
            placeholder="Ej: UNIDAD TAB-1 REPORTA RETRASO DE 15 MINUTOS DEBIDO A TRÁFICO. PACIENTE ESTABLE. EQUIPO DE OXÍGENO AL 80%..."
            rows={6}
            className="normal-case"
          />
          {state.error && (
            <Alert variant="destructive" className="mt-4">
              <AlertCircle className="h-4 w-4" />
              <AlertTitle>Error</AlertTitle>
              <AlertDescription>{state.error}</AlertDescription>
            </Alert>
          )}
        </CardContent>
        <CardFooter>
          <SubmitButton />
        </CardFooter>
      </form>

      {state.summary && (
        <CardContent>
            <CardTitle className="text-lg font-headline mb-2">Resumen Generado</CardTitle>
            <div className="prose prose-sm max-w-none rounded-md border bg-muted p-4 whitespace-pre-wrap normal-case">
              {state.summary}
            </div>
        </CardContent>
      )}
    </Card>
  );
}
