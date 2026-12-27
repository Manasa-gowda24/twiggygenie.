# Twiggy Genie
Order food from any AI assistant over MCP.

## Run
1. Run `scripts/schema.sql` in Postgres (Neon).
2. `.env.local`: `DATABASE_URL`, `GROQ_API_KEY`
3. Put the dataset JSON files in `data/`.
4. `npm install`, `node --env-file=.env.local scripts/seed.mjs`, `npm run dev`

## Test token
`POST /api/eval/token` with `{"diet":"veg","allergens":["peanut"],"city":"Bengaluru","budget":500}`

## MCP
Endpoint `/mcp` (Streamable HTTP), header `Authorization: Bearer <token>`.

## Tests and evals
`node --test tests/rules.test.mjs`
`node scripts/eval.mjs` (app must be running). Results are written to `EVALS.md`.

## Known limits
Evals are single-turn. Order status is simulated from elapsed time.
