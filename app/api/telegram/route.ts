import { generateText } from 'ai';
import { MODEL, SYSTEM_PROMPT, agentTools } from '@/lib/agent';
import { sendMessage, sendTyping, markdownToHtml, type TelegramUpdate } from '@/lib/telegram';

export const maxDuration = 30;

export async function POST(req: Request) {
  const secret = req.headers.get('x-telegram-bot-api-secret-token');
  if (process.env.TELEGRAM_SECRET_TOKEN && secret !== process.env.TELEGRAM_SECRET_TOKEN) {
    return new Response('Unauthorized', { status: 401 });
  }

  const update = (await req.json()) as TelegramUpdate;
  const message = update.message;

  if (!message?.text || !message.chat.id) {
    return new Response('OK', { status: 200 });
  }

  const chatId = message.chat.id;
  const userId = message.from.id;
  const username = message.from.username ?? '';
  const userText = message.text;

  // Allowlist — supports both numeric IDs and usernames
  const allowedIds = process.env.TELEGRAM_ALLOWED_IDS;
  if (allowedIds) {
    const allowed = allowedIds.split(',').map((s) => s.trim().toLowerCase());
    const idMatch = allowed.includes(String(userId));
    const usernameMatch = username && allowed.includes(username.toLowerCase());
    if (!idMatch && !usernameMatch) {
      await sendMessage(chatId, 'Sorry, this bot is private. Ask the owner to add you.');
      return new Response('OK', { status: 200 });
    }
  }

  sendTyping(chatId).catch(() => {});

  try {
    const { text } = await generateText({
      model: MODEL,
      system: SYSTEM_PROMPT,
      messages: [{ role: 'user', content: userText }],
      tools: agentTools,
      maxSteps: 5,
    });

    await sendMessage(chatId, markdownToHtml(text));
  } catch (err) {
    console.error('Agent error:', err);
    await sendMessage(chatId, 'Sorry, I ran into an error. Please try again.');
  }

  return new Response('OK', { status: 200 });
}
