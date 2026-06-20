const BASE_URL = 'https://api.football-data.org/v4';
const COMPETITION = 'WC';

function getHeaders() {
  return {
    'X-Auth-Token': process.env.FOOTBALL_DATA_API_KEY ?? '',
  };
}

async function fetchApi<T>(path: string): Promise<T> {
  const res = await fetch(`${BASE_URL}${path}`, {
    headers: getHeaders(),
    next: { revalidate: 60 }, // cache 60s
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`football-data.org ${res.status}: ${text.slice(0, 200)}`);
  }

  return res.json() as Promise<T>;
}

// --- Types ---

export interface Standing {
  position: number;
  team: { id: number; name: string; crest: string };
  playedGames: number;
  won: number;
  draw: number;
  lost: number;
  points: number;
  goalsFor: number;
  goalsAgainst: number;
  goalDifference: number;
}

export interface StandingsGroup {
  stage: string;
  type: string;
  group: string | null;
  table: Standing[];
}

export interface StandingsResponse {
  competition: { name: string; code: string };
  season: { startDate: string; endDate: string };
  standings: StandingsGroup[];
}

export interface Match {
  id: number;
  utcDate: string;
  status: string;
  stage: string;
  group: string | null;
  homeTeam: { id: number; name: string };
  awayTeam: { id: number; name: string };
  score: {
    fullTime: { home: number | null; away: number | null };
    halfTime: { home: number | null; away: number | null };
    winner: string | null;
  };
}

export interface MatchesResponse {
  matches: Match[];
}

export interface Scorer {
  player: { id: number; name: string; nationality: string };
  team: { id: number; name: string };
  goals: number;
  assists: number | null;
  penalties: number | null;
}

export interface ScorersResponse {
  competition: { name: string };
  season: { startDate: string; endDate: string };
  scorers: Scorer[];
}

export interface Team {
  id: number;
  name: string;
  shortName: string;
  tla: string;
  crest: string;
  coach: { name: string; nationality: string } | null;
}

export interface TeamsResponse {
  teams: Team[];
}

// --- API functions ---

export async function getStandings(): Promise<StandingsResponse> {
  return fetchApi<StandingsResponse>(`/competitions/${COMPETITION}/standings`);
}

export async function getMatches(status?: 'SCHEDULED' | 'FINISHED' | 'LIVE'): Promise<MatchesResponse> {
  const query = status ? `?status=${status}` : '';
  return fetchApi<MatchesResponse>(`/competitions/${COMPETITION}/matches${query}`);
}

export async function getTopScorers(limit = 10): Promise<ScorersResponse> {
  return fetchApi<ScorersResponse>(`/competitions/${COMPETITION}/scorers?limit=${limit}`);
}

export async function getTeams(): Promise<TeamsResponse> {
  return fetchApi<TeamsResponse>(`/competitions/${COMPETITION}/teams`);
}

export async function getTeamMatches(teamId: number): Promise<MatchesResponse> {
  return fetchApi<MatchesResponse>(`/teams/${teamId}/matches?competitions=${COMPETITION}&status=FINISHED&limit=5`);
}

// --- Formatters (compact text for agent context) ---

export function formatStandings(data: StandingsResponse): string {
  const groups = data.standings
    .filter((g) => g.type === 'TOTAL')
    .map((g) => {
      const name = g.group ?? g.stage;
      const rows = g.table
        .map(
          (t) =>
            `  ${t.position}. ${t.team.name.padEnd(22)} P:${t.playedGames} W:${t.won} D:${t.draw} L:${t.lost} GD:${t.goalDifference > 0 ? '+' : ''}${t.goalDifference} Pts:${t.points}`
        )
        .join('\n');
      return `[${name}]\n${rows}`;
    })
    .join('\n\n');

  return `=== WC 2026 Standings ===\n${groups}`;
}

export function formatMatches(matches: Match[]): string {
  if (matches.length === 0) return 'No matches found.';
  return matches
    .map((m) => {
      const date = new Date(m.utcDate).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        timeZone: 'UTC',
      });
      const score =
        m.score.fullTime.home !== null
          ? `${m.score.fullTime.home} - ${m.score.fullTime.away}`
          : 'vs';
      const group = m.group ? ` [${m.group}]` : '';
      return `${date}${group}: ${m.homeTeam.name} ${score} ${m.awayTeam.name} (${m.status})`;
    })
    .join('\n');
}

export function formatScorers(data: ScorersResponse): string {
  if (data.scorers.length === 0) return 'No scorers data available yet.';
  const rows = data.scorers
    .map(
      (s, i) =>
        `${i + 1}. ${s.player.name} (${s.team.name}) — ${s.goals} goals${s.assists ? `, ${s.assists} assists` : ''}`
    )
    .join('\n');
  return `=== Top Scorers ===\n${rows}`;
}
