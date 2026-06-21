const GAMMA_API = 'https://gamma-api.polymarket.com';

interface PolymarketMarket {
  id: string;
  question: string;
  outcomes: string;      // JSON string: '["Yes","No"]'
  outcomePrices: string; // JSON string: '["0.20","0.80"]'
  volume: string;
  active: boolean;
  closed: boolean;
  groupItemTitle?: string;
}

interface PolymarketEvent {
  id: string;
  title: string;
  slug: string;
  volume: string;
  active: boolean;
  closed: boolean;
  markets: PolymarketMarket[];
}

async function fetchEvent(slug: string): Promise<PolymarketEvent | null> {
  try {
    const res = await fetch(`${GAMMA_API}/events?slug=${slug}`, {
      next: { revalidate: 300 },
    });
    if (!res.ok) return null;
    const data = await res.json();
    const arr: PolymarketEvent[] = Array.isArray(data) ? data : [data];
    return arr[0] ?? null;
  } catch {
    return null;
  }
}

function parseYesProb(market: PolymarketMarket): number {
  try {
    const prices: string[] = JSON.parse(market.outcomePrices);
    return parseFloat(prices[0]);
  } catch {
    return 0;
  }
}

function teamFromQuestion(q: string): string {
  return q
    .replace(/^Will /, '')
    .replace(/ win the 2026 FIFA World Cup\?$/, '')
    .replace(/ win Group .+ in the 2026 FIFA World Cup\?$/, '')
    .trim();
}

// ── Public functions ──────────────────────────────────────────────────────────

export async function getTournamentWinnerOdds(): Promise<string> {
  const event = await fetchEvent('world-cup-winner');
  if (!event) return 'Tournament winner odds unavailable from Polymarket.';

  const ranked = event.markets
    .filter((m) => !m.closed && m.active)
    .map((m) => ({ name: teamFromQuestion(m.question), prob: parseYesProb(m) }))
    .sort((a, b) => b.prob - a.prob)
    .slice(0, 12);

  if (ranked.length === 0) return 'No active tournament winner markets on Polymarket.';

  const lines = ranked.map((m, i) => `${i + 1}. **${m.name}**: ${(m.prob * 100).toFixed(1)}%`);
  const totalVol = (parseFloat(event.volume) / 1_000_000).toFixed(0);
  return `## Polymarket — WC 2026 Winner Odds\n_${totalVol}M in real-money bets_\n\n${lines.join('\n')}`;
}

export async function getPolymarketSentiment(team1: string, team2: string): Promise<string> {
  const event = await fetchEvent('world-cup-winner');
  if (!event) return 'Polymarket data unavailable.';

  const find = (name: string) =>
    event.markets.find((m) => m.question.toLowerCase().includes(name.toLowerCase()));

  const m1 = find(team1);
  const m2 = find(team2);

  if (!m1 && !m2) return `No Polymarket markets found for ${team1} or ${team2}.`;

  const fmt = (m: PolymarketMarket | undefined, name: string) => {
    if (!m) return `${name}: not found`;
    const prob = (parseYesProb(m) * 100).toFixed(1);
    const vol = parseFloat(m.volume).toLocaleString('en-US', { maximumFractionDigits: 0 });
    const status = m.closed ? ' _(eliminated)_' : '';
    return `**${teamFromQuestion(m.question)}**: ${prob}% to win WC${status} · vol $${vol}`;
  };

  const totalVol = (parseFloat(event.volume) / 1_000_000).toFixed(0);
  return `## Polymarket Tournament Odds\n_$${totalVol}M market — higher % = stronger overall tournament pick_\n\n${fmt(m1, team1)}\n${fmt(m2, team2)}`;
}

// Keep alias for agent tool
export async function getTopWorldCupMarkets(): Promise<string> {
  return getTournamentWinnerOdds();
}
