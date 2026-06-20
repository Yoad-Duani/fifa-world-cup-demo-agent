'use client';

interface ToolCallBadgeProps {
  toolName: string;
  state: 'call' | 'result' | 'partial-call';
}

const TOOL_LABELS: Record<string, { label: string; icon: string }> = {
  getStandings: { label: 'Fetching standings', icon: '📊' },
  getRecentMatches: { label: 'Loading recent matches', icon: '⚽' },
  getUpcomingMatches: { label: 'Checking upcoming fixtures', icon: '📅' },
  getTopScorers: { label: 'Looking up top scorers', icon: '🥇' },
  getTeamInfo: { label: 'Fetching team info', icon: '🏳️' },
};

export default function ToolCallBadge({ toolName, state }: ToolCallBadgeProps) {
  const meta = TOOL_LABELS[toolName] ?? { label: toolName, icon: '🔍' };
  const isLoading = state === 'call' || state === 'partial-call';

  return (
    <div
      className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium border transition-all duration-300 ${
        isLoading
          ? 'bg-pitch-800 border-green-800 text-green-300 animate-pulse'
          : 'bg-pitch-900 border-green-900 text-green-600'
      }`}
    >
      <span>{meta.icon}</span>
      <span>{meta.label}</span>
      {isLoading && (
        <span className="flex gap-0.5">
          <span className="typing-dot w-1 h-1 bg-green-400 rounded-full" />
          <span className="typing-dot w-1 h-1 bg-green-400 rounded-full" />
          <span className="typing-dot w-1 h-1 bg-green-400 rounded-full" />
        </span>
      )}
      {!isLoading && <span className="text-green-500">✓</span>}
    </div>
  );
}
