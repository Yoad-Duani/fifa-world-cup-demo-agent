---
description: Scaffold and wire a new tool into the WC 2026 agent. Reads existing tools as reference, implements the new one following project patterns, and updates the system prompt.
when_to_use: "Use when the user says: add a tool, create a new skill for the agent, I want the agent to be able to do X, extend the agent."
argument-hint: "[tool description]"
disable-model-invocation: true
allowed-tools: Read Edit Write Grep Glob Bash
---

# Add Agent Tool: $ARGUMENTS

You are adding a new tool to the **Mundial 2026 Analyzer** agent.

## Step 1 — Understand the existing pattern
Read `lib/agent.ts` in full. Note:
- How each tool is defined with `tool()` from `'ai'` and `z.object()` from `'zod'`
- How execute functions return plain strings (the agent reads them as context)
- How the `SYSTEM_PROMPT` tells GPT-4.1 **when** to call each tool

## Step 2 — Check available data sources
Skim these files to know what's already available before writing new fetch logic:
- `lib/football-api.ts` — standings, matches, scorers, teams, team matches
- `lib/markets-api.ts` — Polymarket tournament winner odds
- `lib/prediction.ts` — Poisson xG model functions

## Step 3 — Implement the tool
Based on "$ARGUMENTS", implement the new tool:

1. If the tool needs a new data-fetching function, add it to the appropriate `lib/` file (or create a new one)
2. Add the tool to `agentTools` in `lib/agent.ts`:

```typescript
toolName: tool({
  description: 'Specific description — tells GPT-4.1 exactly when to call this',
  parameters: z.object({
    param: z.string().describe('What this parameter means'),
  }),
  execute: async ({ param }) => {
    try {
      // fetch or compute data
      return 'formatted string result';
    } catch (e) {
      return `Error: ${(e as Error).message}`;
    }
  },
}),
```

3. Update `SYSTEM_PROMPT` in `lib/agent.ts` — add a bullet point explaining when GPT-4.1 should call the new tool

## Step 4 — Verify TypeScript
Check that all imports are present and types match the existing codebase patterns. The project uses:
- `@ai-sdk/openai` for the model
- `ai` for `tool`, `streamText`, `generateText`
- `zod` for parameter schemas

## Step 5 — Report
Tell the user:
- What the tool is named and what it does
- Which file(s) were created or edited
- What prompt to type in the web chat or Telegram to test it
