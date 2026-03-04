'use server';
/**
 * @fileOverview An AI agent that summarizes free-text observations into concise daily operational insights.
 *
 * - summarizeOperationalInsights - A function that handles the summarization process.
 * - SummarizeOperationalInsightsInput - The input type for the summarizeOperationalInsights function.
 * - SummarizeOperationalInsightsOutput - The return type for the summarizeOperationalInsights function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const SummarizeOperationalInsightsInputSchema = z.object({
  observationsText: z
    .string()
    .describe(
      'A consolidated string of all free-text observations from drivers and auxiliary staff.'
    ),
});
export type SummarizeOperationalInsightsInput = z.infer<
  typeof SummarizeOperationalInsightsInputSchema
>;

const SummarizeOperationalInsightsOutputSchema = z.object({
  summary: z.string().describe('A concise daily operational insight summary.'),
});
export type SummarizeOperationalInsightsOutput = z.infer<
  typeof SummarizeOperationalInsightsOutputSchema
>;

export async function summarizeOperationalInsights(
  input: SummarizeOperationalInsightsInput
): Promise<SummarizeOperationalInsightsOutput> {
  return summarizeOperationalInsightsFlow(input);
}

const summarizeOperationalInsightsPrompt = ai.definePrompt({
  name: 'summarizeOperationalInsightsPrompt',
  input: {schema: SummarizeOperationalInsightsInputSchema},
  output: {schema: SummarizeOperationalInsightsOutputSchema},
  prompt: `You are an AI assistant designed to summarize daily operational observations from drivers and auxiliary staff.
Your goal is to extract key events, issues, trends, and important insights from the provided raw observations,
and present them as a concise daily operational summary.

Focus on:
- Identifying critical incidents or deviations.
- Highlighting recurring issues or positive trends.
- Summarizing overall status and key takeaways.
- Ensuring the summary is easy to read and understand for supervisors and administrators.

Raw Observations:
{{{observationsText}}}

Provide a concise daily operational insight summary based on the above observations.`,
});

const summarizeOperationalInsightsFlow = ai.defineFlow(
  {
    name: 'summarizeOperationalInsightsFlow',
    inputSchema: SummarizeOperationalInsightsInputSchema,
    outputSchema: SummarizeOperationalInsightsOutputSchema,
  },
  async input => {
    const {output} = await summarizeOperationalInsightsPrompt(input);
    return output!;
  }
);
