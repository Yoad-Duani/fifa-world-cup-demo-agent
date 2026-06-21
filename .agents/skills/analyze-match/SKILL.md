---
description: Full pre-match dossier for a WC 2026 game — combines Poisson xG model, team form, standings stakes, and Polymarket odds into one opinionated analysis with a final bet.
when_to_use: "Use when the user asks: analyze this match, give me the full breakdown, preview X vs Y, what does the form say, who has the edge, deep dive on tonight's game."
argument-hint: "[team1] [team2]"
arguments: [team1, team2]
allowed-tools: Read Grep Glob
context: fork
agent: Explore
---

# Full Match Dossier: $0 vs $1

Research this match thoroughly and produce a complete analyst-grade dossier.

## Files to read
- `lib/prediction.ts` — Poisson xG engine (attack/defense strengths, form multiplier, scoreline probabilities)
- `lib/agent.ts` — `analyzeMatch` and `predictMatch` tool implementations + system prompt
- `lib/markets-api.ts` — how Polymarket tournament-winner odds are fetched and formatted
- `lib/football-api.ts` — what team form and standings data is available

## Output format

### 1. Statistical Model (predictMatch)
- xG for each team
- Win / Draw / Loss probabilities
- Predicted scoreline
- Model confidence

### 2. Team Form (analyzeMatch)
- Last 4–5 results for each team
- Goals scored and conceded trend
- Momentum (winning run, losing streak, etc.)

### 3. Tournament Stakes
- What each team needs from this game (points, group position, qualification math)
- Knockout stage implications

### 4. Market Signal
- Polymarket tournament-winner odds for each team — higher % = stronger overall pick
- What the crowd believes vs what the Poisson model says

### 5. Verdict (be opinionated)
- **Winner**: commit to one side or draw — no hedging
- **Predicted score**: exact scoreline
- **Top bet**: one clear recommendation with reasoning
- **Value angle**: where the model and market disagree (that's where the edge is)

## Notes
- Cite specific numbers: xG values, win probabilities, Polymarket percentages
- If standings data isn't yet available (early tournament), note it and rely on market odds + form
