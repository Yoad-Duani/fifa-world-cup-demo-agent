import { generateText } from 'ai';
import { MODEL, SYSTEM_PROMPT, agentTools } from '@/lib/agent';
import { sendMessage, sendTyping, type TelegramUpdate } from '@/lib/telegram';

export const maxDuration = 30;

export async function POST(req: Request) {
  // Verify secret token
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
  const userText = message.text;

  // Allowlist check — if TELEGRAM_ALLOWED_IDS is set, only those users can use the bot
  const allowedIds = process.env.TELEGRAM_ALLOWED_IDS;
  if (allowedIds) {
    const allowed = allowedIds.split(',').map((id) => id.trim());
    if (!allowed.includes(String(userId))) {
      await sendMessage(chatId, 'Sorry, this bot is private. Ask the owner to add you.');
      return new Response('OK', { status: 200 });
    }
  }

  // Show typing indicator (fire-and-forget)
  sendTyping(chatId).catch(() => {});

  try {
    const { text } = await generateText({
      model: MODEL,
      system: SYSTEM_PROMPT,
      messages: [{ role: 'user', content: userText }],
      tools: agentTools,
      maxSteps: 5,
    });

    // Telegram HTML mode: strip markdown that could break parsing
    const cleanText = text
      .replace(/\*\*(.*?)\*\*/g, '<b>$1</b>')
      .replace(/\*(.*?)\*/g, '<i>$1</i>')
      .replace(/`(.*?)`/g, '<code>$1</code>');

    await sendMessage(chatId, cleanText);
  } catch (err) {
    console.error('Agent error:', err);
    await sendMessage(chatId, 'Sorry, I ran into an error fetching the data. Please try again.');
  }

  return new Response('OK', { status: 200 });
}
