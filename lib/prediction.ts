import { getStandings, Standing } from './football-api';
import { getPolymarketSentiment } from './markets-api';

// ── Poisson distribution ──────────────────────────────────────────────────────

function poissonPmf(k: number, lambda: number): number {
  if (lambda <= 0) return k === 0 ? 1 : 0;
  let p = Math.exp(-lambda);
  for (let i = 1; i <= k; i++) p *= lambda / i;
  return p;
}

function runPoisson(xg1: number, xg2: number, maxGoals = 7) {
  let p1Win = 0, pDraw = 0, p2Win = 0;
  let bestProb = 0;
  let predictedScore = '1-0';

  for (let i = 0; i <= maxGoals; i++) {
    for (let j = 0; j <= maxGoals; j++) {
      const p = poissonPmf(i, xg1) * poissonPmf(j, xg2);
      if (i > j) p1Win += p;
      else if (i === j) pDraw += p;
      else p2Win += p;
      if (p > bestProb) {
        bestProb = p;
        predictedScore = `${i}-${j}`;
      }
    }
  }

  return { p1Win, pDraw, p2Win, predictedScore };
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function formSummary(won: number, draw: number, lost: number): string {
  const total = won + draw + lost;
  if (total === 0) return 'No games played';
  const pts = won * 3 + draw;
  const pct = Math.round((pts / (total * 3)) * 100);
  return `${won}W-${draw}D-${lost}L (${pct}% of max pts)`;
}

function confidenceLabel(winProb: number): string {
  if (winProb >= 0.55) return 'HIGH';
  if (winProb >= 0.40) return 'MEDIUM';
  return 'LOW';
}

function findRow(allRows: Standing[], name: string): Standing | undefined {
  const lower = name.toLowerCase();
  return allRows.find((r) => r.team.name.toLowerCase().includes(lower));
}

// ── Main prediction function ──────────────────────────────────────────────────

export async function generateMatchPrediction(team1: string, team2: string): Promise<string> {
  const [standingsResult, marketResult] = await Promise.allSettled([
    getStandings(),
    getPolymarketSentiment(team1, team2),
  ]);

  // Flatten all groups into a single pool
  const allRows: Standing[] = [];
  if (standingsResult.status === 'fulfilled') {
    for (const group of standingsResult.value.standings) {
      if (group.type === 'TOTAL') allRows.push(...group.table);
    }
  }

  // Tournament-wide goal average (goals scored per team per game)
  const totalGoalsFor = allRows.reduce((s, r) => s + r.goalsFor, 0);
  const totalGames = allRows.reduce((s, r) => s + r.playedGames, 0);
  const avgGpTpG = totalGames > 0 ? totalGoalsFor / totalGames : 1.35;

  const r1 = findRow(allRows, team1);
  const r2 = findRow(allRows, team2);

  // Attack = goals scored vs average; Defense = goals conceded vs average (higher = leakier)
  const atk = (r: Standing) =>
    r.playedGames > 0 ? r.goalsFor / r.playedGames / avgGpTpG : 1;
  const def = (r: Standing) =>
    r.playedGames > 0 ? r.goalsAgainst / r.playedGames / avgGpTpG : 1;

  // Form multiplier: 0.85 (all losses) → 1.15 (all wins)
  const formMult = (r: Standing) => {
    const total = r.won + r.draw + r.lost;
    if (total === 0) return 1;
    return 0.85 + 0.3 * ((r.won * 3 + r.draw) / (total * 3));
  };

  let xg1: number, xg2: number;
  let statsBlock: string;

  if (r1 && r2) {
    xg1 = Math.max(0.3, Math.min(4.0, atk(r1) * def(r2) * avgGpTpG * formMult(r1)));
    xg2 = Math.max(0.3, Math.min(4.0, atk(r2) * def(r1) * avgGpTpG * formMult(r2)));

    statsBlock = [
      `| Stat | ${r1.team.name} | ${r2.team.name} |`,
      `|---|---|---|`,
      `| **Record** | ${formSummary(r1.won, r1.draw, r1.lost)} | ${formSummary(r2.won, r2.draw, r2.lost)} |`,
      `| **Goals F/A** | ${r1.goalsFor} / ${r1.goalsAgainst} | ${r2.goalsFor} / ${r2.goalsAgainst} |`,
      `| **Attack strength** | ${(atk(r1) * 100).toFixed(0)}% of avg | ${(atk(r2) * 100).toFixed(0)}% of avg |`,
      `| **Defense solidity** | allows ${(def(r1) * 100).toFixed(0)}% of avg | allows ${(def(r2) * 100).toFixed(0)}% of avg |`,
      `| **Points** | ${r1.points} pts (pos ${r1.position}) | ${r2.points} pts (pos ${r2.position}) |`,
    ].join('\n');
  } else {
    xg1 = avgGpTpG;
    xg2 = avgGpTpG;
    const missing = [!r1 && team1, !r2 && team2].filter(Boolean).join(', ');
    statsBlock = `_Teams not yet in standings: ${missing}. Using tournament averages (${avgGpTpG.toFixed(2)} goals/team/game)._`;
  }

  const { p1Win, pDraw, p2Win, predictedScore } = runPoisson(xg1, xg2);
  const totalXg = xg1 + xg2;
  const bttsPct = (1 - poissonPmf(0, xg1)) * (1 - poissonPmf(0, xg2));
  const topProb = Math.max(p1Win, pDraw, p2Win);
  const conf = confidenceLabel(Math.max(p1Win, p2Win));

  // ── Betting recommendations ─────────────────────────────────────────────────
  const recs: string[] = [];

  // 1X2
  if (p1Win >= p2Win && p1Win >= pDraw) {
    recs.push(`**${team1} to Win** — ${(p1Win * 100).toFixed(1)}% model probability`);
  } else if (p2Win > p1Win && p2Win >= pDraw) {
    recs.push(`**${team2} to Win** — ${(p2Win * 100).toFixed(1)}% model probability`);
  } else {
    recs.push(`**Draw** — ${(pDraw * 100).toFixed(1)}% most likely single outcome`);
  }

  // Goals line
  if (totalXg >= 2.8) {
    recs.push(`**Over 2.5 goals** — model expects ${totalXg.toFixed(2)} total goals`);
  } else {
    recs.push(`**Under 2.5 goals** — model expects ${totalXg.toFixed(2)} total goals`);
  }

  // Both teams to score
  if (bttsPct >= 0.50) {
    recs.push(`**BTTS Yes** — ${(bttsPct * 100).toFixed(1)}% chance both teams score`);
  } else {
    recs.push(`**BTTS No** — ${((1 - bttsPct) * 100).toFixed(1)}% chance of a clean sheet`);
  }

  // Double chance hedge when it's tight
  if (p1Win < 0.45 && p2Win < 0.45) {
    const dcTeam = p1Win >= p2Win ? team1 : team2;
    const dcPct = p1Win >= p2Win ? p1Win + pDraw : p2Win + pDraw;
    recs.push(`**Double Chance (${dcTeam}/Draw)** — ${(dcPct * 100).toFixed(1)}% (hedge for close match)`);
  }

  // Exact score note
  recs.push(`**Predicted score: ${predictedScore}** (most probable scoreline)`);

  const market = marketResult.status === 'fulfilled'
    ? marketResult.value
    : '_Polymarket data unavailable_';

  return `# Match Prediction: ${team1} vs ${team2}

## Poisson xG Model
| | Value |
|---|---|
| **${team1} xG** | ${xg1.toFixed(2)} |
| **${team2} xG** | ${xg2.toFixed(2)} |
| **Predicted score** | **${predictedScore}** |
| **${team1} win prob** | ${(p1Win * 100).toFixed(1)}% |
| **Draw prob** | ${(pDraw * 100).toFixed(1)}% |
| **${team2} win prob** | ${(p2Win * 100).toFixed(1)}% |
| **Model confidence** | ${conf} (top outcome: ${(topProb * 100).toFixed(1)}%) |

## Recommendations
${recs.map((r) => `- ${r}`).join('\n')}

## WC 2026 Statistical Basis
${statsBlock}

## Polymarket Tournament Odds
${market}

---
_Poisson model trained on live WC 2026 standings. Not financial advice._`;
}
