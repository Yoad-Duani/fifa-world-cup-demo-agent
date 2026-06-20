const GAMMA_API = 'https://gamma-api.polymarket.com';

interface PolymarketMarket {
  id: string;
  question: string;
  outcomes: string; // JSON string e.g. '["Brazil","Mexico","Draw"]'
  outcomePrices: string; // JSON string e.g. '["0.62","0.20","0.18"]'
  volume: string;
  active: boolean;
}

async function fetchGamma(path: string): Promise<PolymarketMarket[]> {
  const res = await fetch(`${GAMMA_API}${path}`, { next: { revalidate: 300 } });
  if (!res.ok) throw new Error(`Polymarket ${res.status}`);
  return res.json();
}

function formatMarket(m: PolymarketMarket): string {
  try {
    const outcomes: string[] = JSON.parse(m.outcomes);
    const prices: string[] = JSON.parse(m.outcomePrices);
    const vol = parseFloat(m.volume ?? '0').toLocaleString('en-US', { maximumFractionDigits: 0 });
    const pairs = outcomes
      .map((o, i) => `${o}: **${(parseFloat(prices[i]) * 100).toFixed(1)}%**`)
      .join(' | ');
    return `**${m.question}**\n${pairs} _(vol $${vol})_`;
  } catch {
    return m.question;
  }
}

export async function getPolymarketSentiment(team1: string, team2: string): Promise<string> {
  try {
    const query = `${team1} ${team2}`;
    const markets = await fetchGamma(
      `/markets?q=${encodeURIComponent(query)}&closed=false&limit=5&sortBy=volume&order=DESC`
    );
    if (markets.length === 0) return `No Polymarket markets found for ${team1} vs ${team2}.`;
    const lines = markets.slice(0, 3).map(formatMarket);
    return `## Polymarket Crowd Picks\n${lines.join('\n\n')}`;
  } catch (e) {
    return `Polymarket data unavailable: ${(e as Error).message}`;
  }
}

export async function getTopWorldCupMarkets(): Promise<string> {
  try {
    // Try both tag slugs since Polymarket may use either
    const [byTag, bySearch] = await Promise.allSettled([
      fetchGamma('/markets?tag_slug=world-cup&closed=false&limit=15&sortBy=volume&order=DESC'),
      fetchGamma('/markets?q=World+Cup+2026&closed=false&limit=15&sortBy=volume&order=DESC'),
    ]);

    const markets =
      byTag.status === 'fulfilled' && byTag.value.length > 0
        ? byTag.value
        : bySearch.status === 'fulfilled'
          ? bySearch.value
          : [];

    if (markets.length === 0) return 'No Polymarket World Cup markets found.';

    const lines = markets.slice(0, 8).map(formatMarket);
    return `## Polymarket — Top WC 2026 Markets\n${lines.join('\n\n')}`;
  } catch (e) {
    return `Polymarket unavailable: ${(e as Error).message}`;
  }
}
