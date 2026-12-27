# Architecture
Genie chat -> /api/chat (agent) -> /mcp (8 tools) -> lib/commerce.ts -> Postgres.
Outside assistants connect to /mcp directly. The REST API uses the same functions.

## Safety in code
- Diet and allergens are checked on search, add, preview and place (lib/rules.ts).
- place_order needs an unused, unexpired confirmation id that matches the current cart.
- Genie blocks place_order unless the user's last message is a yes.
- Restaurant descriptions are never sent to the model.
- Tokens are stored as hashes.

## Limit
Outside MCP clients are trusted to ask the user before calling place_order.
