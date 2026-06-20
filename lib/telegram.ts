const TELEGRAM_API = `https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}`;

export async function sendMessage(chatId: number | string, text: string): Promise<void> {
  // Telegram HTML has a 4096 char limit — chunk if needed
  const chunks = chunkText(text, 4000);
  for (const chunk of chunks) {
    const res = await fetch(`${TELEGRAM_API}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: chatId, text: chunk, parse_mode: 'HTML' }),
    });
    if (!res.ok) {
      const err = await res.text();
      console.error('Telegram sendMessage error:', err);
    }
  }
}

export async function sendTyping(chatId: number | string): Promise<void> {
  await fetch(`${TELEGRAM_API}/sendChatAction`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ chat_id: chatId, action: 'typing' }),
  });
}

export function markdownToHtml(text: string): string {
  return (
    text
      // Code blocks (must come before inline code)
      .replace(/```[\w]*\n?([\s\S]*?)```/g, (_, code) => `<pre>${escapeHtml(code.trim())}</pre>`)
      // Inline code
      .replace(/`([^`]+)`/g, (_, code) => `<code>${escapeHtml(code)}</code>`)
      // Headers → bold with newline
      .replace(/^#{1,3} (.+)$/gm, '<b>$1</b>')
      // Bold
      .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')
      .replace(/__(.+?)__/g, '<b>$1</b>')
      // Italic
      .replace(/\*(.+?)\*/g, '<i>$1</i>')
      .replace(/_(.+?)_/g, '<i>$1</i>')
      // Bullet lists
      .replace(/^[ \t]*[-*+] (.+)$/gm, '• $1')
      // Horizontal rule
      .replace(/^---+$/gm, '─────────────────')
      // Trim excess blank lines
      .replace(/\n{3,}/g, '\n\n')
      .trim()
  );
}

function escapeHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function chunkText(text: string, limit: number): string[] {
  if (text.length <= limit) return [text];
  const chunks: string[] = [];
  let i = 0;
  while (i < text.length) {
    let end = Math.min(i + limit, text.length);
    // Try to break at a newline
    const nl = text.lastIndexOf('\n', end);
    if (nl > i) end = nl + 1;
    chunks.push(text.slice(i, end));
    i = end;
  }
  return chunks;
}

export interface TelegramUpdate {
  update_id: number;
  message?: {
    message_id: number;
    from: { id: number; first_name: string; username?: string };
    chat: { id: number; type: string };
    text?: string;
    date: number;
  };
}
