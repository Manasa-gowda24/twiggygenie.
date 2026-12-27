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
# Twiggy Genie
AI food ordering assistant with chat and voice, also usable over MCP.

Live app: https://twiggygenie-topaz.vercel.app/

## Setup
1. Run `scripts/schema.sql` in Postgres (Neon).
2. Copy `.env.example` to `.env.local` and fill in the values.
3. Run `npm install`
4. Run `node --env-file=.env.local scripts/seed.mjs`
5. Run `npm run dev`

## Test login
Email: <test email>
Password: <test password>

## Feature status
- Working: signup/login, chat ordering, voice, multiple languages, cart, delivery address
- Limits: search may list dishes above budget, but the chat cart blocks them. Order status is simulated. Evals are single-turn.

## MCP
Endpoint `/mcp`, header `Authorization: Bearer <token>`.
Test token: `POST /api/eval/token` with `{"diet":"veg","allergens":["peanut"],"city":"Bengaluru","budget":500}`

## Tests
`node --test tests/rules.test.mjs`

## AI usage log
- <AI tool you built with>: <what it helped with>
- Claude: budget limit, text cleanup, PIN check, search error fix
