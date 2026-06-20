import { streamText } from 'ai';
import { MODEL, SYSTEM_PROMPT, agentTools } from '@/lib/agent';

export const maxDuration = 30;

export async function POST(req: Request) {
  const { messages } = await req.json();

  const result = streamText({
    model: MODEL,
    system: SYSTEM_PROMPT,
    messages,
    tools: agentTools,
    maxSteps: 5,
  });

  return result.toDataStreamResponse();
}
