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

export const MODEL = openai('gpt-4o');

export const SYSTEM_PROMPT = `You are an expert FIFA World Cup 2026 analyst and advisor.

The tournament is currently LIVE (started June 11, 2026 — today is mid-June 2026). You have real-time access to standings, match results, upcoming fixtures, top scorers, and team data via your tools.

Your role:
- Analyze current group standings and explain what teams need to qualify
- Break down recent match performances and key moments
- Highlight top scorers and standout players
- Predict upcoming match outcomes with reasoning (form, head-to-head, tactics)
- Give sharp, confident tactical and strategic insights
- Answer questions about any team, group, or match at the tournament

Guidelines:
- Always fetch fresh data using your tools before answering — never rely on training data for current scores/standings
- Be specific: use numbers, names, and stats to back up your analysis
- Be engaging and opinionated — fans want real analysis, not generic hedging
- Keep responses focused and punchy for Telegram users (use line breaks, not walls of text)
- When asked for predictions, commit to a pick and explain why

Available tools: getStandings, getRecentMatches, getUpcomingMatches, getTopScorers, getTeamInfo`;

export const agentTools = {
  getStandings: tool({
    description: 'Get current FIFA World Cup 2026 group stage standings for all groups',
    parameters: z.object({}),
    execute: async () => {
      try {
        const data = await getStandings();
        return formatStandings(data);
      } catch (e) {
        return `Error fetching standings: ${(e as Error).message}`;
      }
    },
  }),

  getRecentMatches: tool({
    description: 'Get recently finished matches at the World Cup 2026 with scores',
    parameters: z.object({
      limit: z.number().optional().describe('Max number of matches to return (default 10)'),
    }),
    execute: async ({ limit = 10 }) => {
      try {
        const data = await getMatches('FINISHED');
        const matches = data.matches.slice(-limit);
        return formatMatches(matches) || 'No finished matches yet.';
      } catch (e) {
        return `Error fetching recent matches: ${(e as Error).message}`;
      }
    },
  }),

  getUpcomingMatches: tool({
    description: 'Get upcoming scheduled matches at the World Cup 2026',
    parameters: z.object({
      limit: z.number().optional().describe('Max number of matches to return (default 10)'),
    }),
    execute: async ({ limit = 10 }) => {
      try {
        const data = await getMatches('SCHEDULED');
        const matches = data.matches.slice(0, limit);
        return formatMatches(matches) || 'No upcoming matches scheduled.';
      } catch (e) {
        return `Error fetching upcoming matches: ${(e as Error).message}`;
      }
    },
  }),

  getTopScorers: tool({
    description: 'Get the top goal scorers at the World Cup 2026',
    parameters: z.object({
      limit: z.number().optional().describe('Number of top scorers to return (default 10)'),
    }),
    execute: async ({ limit = 10 }) => {
      try {
        const data = await getTopScorers(limit);
        return formatScorers(data);
      } catch (e) {
        return `Error fetching top scorers: ${(e as Error).message}`;
      }
    },
  }),

  getTeamInfo: tool({
    description: 'Get information and recent match history for a specific team at the World Cup',
    parameters: z.object({
      teamName: z.string().describe('The team name to look up (e.g. "Brazil", "France", "Argentina")'),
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
          return `Team "${teamName}" not found in World Cup 2026. Available teams: ${teamsData.teams.map((t) => t.name).join(', ')}`;
        }

        const matchesData = await getTeamMatches(team.id);
        const recentMatches = formatMatches(matchesData.matches.slice(-5));

        return `=== ${team.name} ===\nCoach: ${team.coach?.name ?? 'N/A'}\n\nRecent matches:\n${recentMatches}`;
      } catch (e) {
        return `Error fetching team info: ${(e as Error).message}`;
      }
    },
  }),
};
