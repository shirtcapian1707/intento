'use server';

import { summarizeOperationalInsights } from '@/ai/flows/summarize-operational-insights';

interface SummaryState {
    summary: string | null;
    error: string | null;
}

export async function getSummaryAction(
  prevState: SummaryState,
  formData: FormData
): Promise<SummaryState> {
  const observationsText = formData.get('observations') as string;

  if (!observationsText || observationsText.trim().length < 10) {
    return { summary: null, error: 'Por favor ingrese observaciones (mínimo 10 caracteres).' };
  }

  try {
    const result = await summarizeOperationalInsights({ observationsText });
    return { summary: result.summary, error: null };
  } catch (e) {
    console.error(e);
    return { summary: null, error: 'No se pudo generar el resumen. Inténtelo de nuevo.' };
  }
}
