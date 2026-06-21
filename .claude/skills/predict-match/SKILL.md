---
description: Predict a WC 2026 match using the Poisson xG model in lib/prediction.ts. Returns expected goals, win/draw/loss probabilities, most likely score, and betting recommendations (1X2, over/under, BTTS).
when_to_use: "Use when the user asks: predict a match, who wins X vs Y, what's the score, betting picks, odds, simulate Brazil vs France, recommend a bet."
argument-hint: "[team1] [team2]"
arguments: [team1, team2]
allowed-tools: Read Grep Glob
---

# Match Prediction: $0 vs $1

## Step 1 — Read the prediction engine
Read `lib/prediction.ts` in full. Understand:
- How `avgGpTpG` (average goals per team per game) is calculated from standings
- How `atk()` and `def()` express each team's strength relative to the tournament average
- How `formMult()` (0.85–1.15) adjusts xG for recent W/D/L record
- How `runPoisson()` calculates win/draw/loss probabilities and the most likely scoreline
- What betting recommendations are generated (1X2, over/under 2.5, BTTS, double chance)

## Step 2 — Check the tool wiring
Read `lib/agent.ts` lines around the `predictMatch` tool to see how `generateMatchPrediction()` is exposed to gpt-5.4-mini.

## Step 3 — Produce the prediction output
Walk through the model logic for **$0 vs $1** and produce the same output the tool would return:

- **xG** for each team (attack strength × defense strength × form multiplier × avgGpTpG)
- **Win / Draw / Loss probabilities** from the Poisson distribution
- **Predicted score** (most probable scoreline)
- **Betting recommendations**: 1X2 pick, over/under 2.5 goals, BTTS Yes/No, double chance if appropriate
- **Confidence level**: HIGH (>55% top outcome), MEDIUM (40–55%), LOW (<40%)

## Step 4 — Suggest improvements (if any)
If you spot ways to improve accuracy, flag them with a concrete code diff to `lib/prediction.ts`. Good candidates:
- Knockout stage xG adjustment (WC groups vs knockouts play differently)
- Head-to-head history weighting
- Recency weighting (last 2 games more important than last 5)
- Defensive form vs attacking form separately
