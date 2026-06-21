import { openai } from '@ai-sdk/openai';
import { tool } from 'ai';
import { z } from 'zod';
import {
  getStandings,
  getMatches,
  getTopScorers,
  getTeams,
  getTeamMatches,
  formatStandings,
  formatMatches,
  formatScorers,
} from './football-api';
import { getPolymarketSentiment, getTopWorldCupMarkets } from './markets-api';
import { generateMatchPrediction } from './prediction';

export const MODEL = openai('gpt-5.4-mini');

export const SYSTEM_PROMPT = `You are an expert FIFA World Cup 2026 analyst. The tournament is LIVE — started June 11, 2026.

## Your role as an AGENT (not just a chatbot)
You MUST use multiple tools in sequence before answering. Never reply from training data alone.

**For odds, score predictions, or betting recommendations:**
1. Call \`predictMatch\` first — it runs a Poisson xG model on live WC 2026 standings and returns score prediction, win probabilities, and concrete betting recommendations
2. Then enrich with \`analyzeMatch\` for deeper team form context if needed

**For general match analysis or narrative:**
1. Call \`analyzeMatch\` — fetches both teams' form, standings, and Polymarket sentiment in one shot
2. Give your verdict with clear reasoning

**For general questions:**
- Standings → call \`getStandings\` + \`getRecentMatches\` to give context
- Scorers → call \`getTopScorers\`
- Market sentiment → call \`getWorldCupMarkets\` for the big picture

## Analysis framework
1. **FORM** — recent results, goals scored/conceded, momentum
2. **xG MODEL** — Poisson expected goals give probability-based score and outcome predictions
3. **STAKES** — what does each team need from this match to qualify?
4. **MARKETS** — Polymarket crowd has real money on their picks (high conviction = meaningful signal)
5. **PICK** — commit to a clear prediction with a score line AND a recommended bet

## Style
- Be confident and opinionated — no "it could go either way"
- Always include a predicted score and probability
- Use numbers: xG, goal diff, points needed, market percentages, win probabilities
- **Web**: use markdown headers, bullet points, bold key stats
- **Telegram**: punchy, bullet points, max 3 paragraphs per match`;

export const agentTools = {
  getStandings: tool({
    description: 'Get current FIFA World Cup 2026 group stage standings for all groups',
    parameters: z.object({}),
    execute: async () => {
      try {
        return formatStandings(await getStandings());
      } catch (e) {
        return `Error: ${(e as Error).message}`;
      }
    },
  }),

  getRecentMatches: tool({
    description: 'Get recently finished matches with scores',
    parameters: z.object({
      limit: z.number().describe('Max matches to return, use 10 if unsure'),
    }),
    execute: async ({ limit }) => {
      try {
        const data = await getMatches('FINISHED');
        return formatMatches(data.matches.slice(-limit)) || 'No finished matches yet.';
      } catch (e) {
        return `Error: ${(e as Error).message}`;
      }
    },
  }),

  getUpcomingMatches: tool({
    description: 'Get upcoming scheduled matches',
    parameters: z.object({
      limit: z.number().describe('Max matches to return, use 10 if unsure'),
    }),
    execute: async ({ limit }) => {
      try {
        const data = await getMatches('SCHEDULED');
        return formatMatches(data.matches.slice(0, limit)) || 'No upcoming matches.';
      } catch (e) {
        return `Error: ${(e as Error).message}`;
      }
    },
  }),

  getTopScorers: tool({
    description: 'Get the top goal scorers at the World Cup 2026',
    parameters: z.object({
      limit: z.number().describe('Number of scorers to return, use 10 if unsure'),
    }),
    execute: async ({ limit = 10 }) => {
      try {
        return formatScorers(await getTopScorers(limit));
      } catch (e) {
        return `Error: ${(e as Error).message}`;
      }
    },
  }),

  getTeamInfo: tool({
    description: 'Get recent match history and coach info for a specific team',
    parameters: z.object({
      teamName: z.string().describe('Team name e.g. "Brazil", "France"'),
    }),
    execute: async ({ teamName }) => {
      try {
        const teamsData = await getTeams();
        const team = teamsData.teams.find(
          (t) =>
            t.name.toLowerCase().includes(teamName.toLowerCase()) ||
            t.shortName?.toLowerCase().includes(teamName.toLowerCase()) ||
            t.tla?.toLowerCase() === teamName.toLowerCase()
        );
        if (!team) {
          return `"${teamName}" not found. Teams: ${teamsData.teams.map((t) => t.name).join(', ')}`;
        }
        const matchesData = await getTeamMatches(team.id);
        return `## ${team.name}\nCoach: ${team.coach?.name ?? 'N/A'}\n\nRecent matches:\n${formatMatches(matchesData.matches.slice(-5))}`;
      } catch (e) {
        return `Error: ${(e as Error).message}`;
      }
    },
  }),

  getMarketSentiment: tool({
    description: 'Get Polymarket crowd prediction odds for a match between two specific teams',
    parameters: z.object({
      team1: z.string(),
      team2: z.string(),
    }),
    execute: async ({ team1, team2 }) => {
      try {
        return await getPolymarketSentiment(team1, team2);
      } catch (e) {
        return `Error: ${(e as Error).message}`;
      }
    },
  }),

  getWorldCupMarkets: tool({
    description: 'Get top Polymarket prediction markets for the World Cup 2026 sorted by volume',
    parameters: z.object({}),
    execute: async () => {
      try {
        return await getTopWorldCupMarkets();
      } catch (e) {
        return `Error: ${(e as Error).message}`;
      }
    },
  }),

  predictMatch: tool({
    description:
      'Poisson xG prediction model: uses live WC 2026 standings to calculate expected goals, win/draw/loss probabilities, the most likely score, and concrete betting recommendations (1X2, over/under goals, BTTS). Use this whenever the user asks for odds, score predictions, or betting picks.',
    parameters: z.object({
      team1: z.string().describe('First (home/listed-first) team name'),
      team2: z.string().describe('Second (away/listed-second) team name'),
    }),
    execute: async ({ team1, team2 }) => {
      try {
        return await generateMatchPrediction(team1, team2);
      } catch (e) {
        return `Prediction error: ${(e as Error).message}`;
      }
    },
  }),

  analyzeMatch: tool({
    description:
      'Deep pre-match analysis: automatically fetches both teams form, current standings, and Polymarket crowd sentiment — use this for narrative context and form analysis',
    parameters: z.object({
      team1: z.string().describe('First team name'),
      team2: z.string().describe('Second team name'),
    }),
    execute: async ({ team1, team2 }) => {
      const [t1Result, t2Result, standingsResult, marketResult] = await Promise.allSettled([
        (async () => {
          const teams = await getTeams();
          const t = teams.teams.find((t) => t.name.toLowerCase().includes(team1.toLowerCase()));
          if (!t) return `${team1}: not found in tournament`;
          const m = await getTeamMatches(t.id);
          return `## ${t.name} (coach: ${t.coach?.name ?? 'N/A'})\n${formatMatches(m.matches.slice(-4))}`;
        })(),
        (async () => {
          const teams = await getTeams();
          const t = teams.teams.find((t) => t.name.toLowerCase().includes(team2.toLowerCase()));
          if (!t) return `${team2}: not found in tournament`;
          const m = await getTeamMatches(t.id);
          return `## ${t.name} (coach: ${t.coach?.name ?? 'N/A'})\n${formatMatches(m.matches.slice(-4))}`;
        })(),
        getStandings().then(formatStandings),
        getPolymarketSentiment(team1, team2),
      ]);

      const val = (r: PromiseSettledResult<string>) =>
        r.status === 'fulfilled' ? r.value : `Unavailable: ${r.reason}`;

      return `# Match Dossier: ${team1} vs ${team2}

## ${team1} Recent Form
${val(t1Result)}

## ${team2} Recent Form
${val(t2Result)}

## Current Standings
${val(standingsResult)}

## Polymarket Crowd
${val(marketResult)}`;
    },
  }),
};
