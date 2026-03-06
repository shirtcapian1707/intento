'use server';

import { summarizeOperationalInsights } from '@/ai/flows/summarize-operational-insights';

interface SummaryState {
    summary: string | null;
    error: string | null;
}

export async function getAuxiliarySummaryAction(
  observationsText: string
): Promise<SummaryState> {
  if (!observationsText || observationsText.trim().length < 50) {
    return { summary: null, error: 'No hay suficientes datos para generar un resumen.' };
  }

  try {
    const result = await summarizeOperationalInsights({ observationsText });
    return { summary: result.summary, error: null };
  } catch (e) {
    console.error(e);
    return { summary: null, error: 'No se pudo generar el resumen. Inténtelo de nuevo.' };
  }
}
