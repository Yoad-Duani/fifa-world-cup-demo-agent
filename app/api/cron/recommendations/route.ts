import { generateText } from 'ai';
import { MODEL, SYSTEM_PROMPT, agentTools } from '@/lib/agent';
import { sendMessage, markdownToHtml } from '@/lib/telegram';

export const maxDuration = 60;

export async function GET(req: Request) {
  const auth = req.headers.get('authorization');
  if (!process.env.CRON_SECRET || auth !== `Bearer ${process.env.CRON_SECRET}`) {
    return new Response('Unauthorized', { status: 401 });
  }

  const chatIds = (process.env.TELEGRAM_CRON_CHAT_IDS ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  if (chatIds.length === 0) {
    return Response.json({ ok: true, message: 'No TELEGRAM_CRON_CHAT_IDS configured' });
  }

  const dateStr = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC',
  });

  try {
    const { text } = await generateText({
      model: MODEL,
      system: SYSTEM_PROMPT,
      messages: [
        {
          role: 'user',
          content: `Generate today's match briefing for ${dateStr}. For each upcoming match in the next 24 hours: name the teams, explain what's at stake in the group, give your predicted score, and your confidence pick. Also pull Polymarket crowd sentiment where available. Keep it punchy and formatted for Telegram.`,
        },
      ],
      tools: agentTools,
      maxSteps: 8,
    });

    const header = `🏆 <b>Mundial 2026 Briefing — ${dateStr}</b>\n\n`;
    const body = markdownToHtml(text);

    await Promise.all(chatIds.map((id) => sendMessage(id, header + body)));

    return Response.json({ ok: true, sentTo: chatIds.length });
  } catch (err) {
    console.error('Cron error:', err);
    return Response.json({ ok: false, error: String(err) }, { status: 500 });
  }
}
