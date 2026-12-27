# Twiggy Genie
# ✨ Twiggy Genie – AI-Powered Food Discovery & Ordering Assistant

Twiggy Genie lets users find and order food by chatting or speaking in natural language.

## 🔗 Links
| Name | Link | Use |
|---|---|---|
| Live app | https://twiggygenie-topaz.vercel.app/ | Open and order food |
| MCP endpoint | https://twiggygenie-topaz.vercel.app/mcp | For AI assistants (needs token) |
| Local app | http://localhost:3000 | After running the project on your computer |

## 🚀 Key Features
- AI food assistant with voice input and voice reply, in multiple languages
- Restaurant and dish search by budget, diet and spice level
- Vegetarian, Jain, eggetarian and non-vegetarian support
- Allergen filtering
- Cart, order preview, confirmation, tracking and cancellation
- Signup and login
- MCP server so other AI assistants can order too

## 💻 Technology Stack
| Area | Technology |
|---|---|
| Languages | TypeScript, JavaScript, SQL, CSS |
| Frontend | Next.js, React, Tailwind CSS |
| Backend | Node.js, Next.js API routes |
| AI | Groq (openai/gpt-oss-120b), Vercel AI SDK, MCP |
| Database | PostgreSQL (Neon) |
| Deployment | Vercel |

## 🧠 How It Works
1. The user types or speaks a request.
2. The AI understands it and calls MCP tools.
3. Matching restaurants and dishes are shown.
4. The user adds dishes to the cart.
5. The user previews and confirms the order.
6. The order can be tracked.

## 🗄️ Database Design
| Table | Purpose |
|---|---|
| users | User profiles |
| tokens | Login tokens (hashed) |
| restaurants | Restaurant details |
| dishes | Menu items |
| cart_items | Cart |
| previews | Order previews |
| orders | Orders |

**Dataset:** 120 restaurants, about 3,000 dishes

## 📂 Project Structure
```
app/
  api/        REST, auth, cart and chat routes
  mcp/        MCP server
  page.tsx    Login and chat UI
lib/          auth, commerce, db, rules
data/         Dataset
scripts/      schema, seed, eval
tests/        Rule tests
```

## ⚙️ Setup
```
git clone https://github.com/Manasa-gowda24/twiggygenie..git
cd twiggygenie.
npm install
```
Create `.env.local`:
```
DATABASE_URL=your_neon_database_url
GROQ_API_KEY=your_groq_api_key
```
Run `scripts/schema.sql` in Neon, then:
```
node --env-file=.env.local scripts/seed.mjs
npm run dev
```

## 🔑 Test Login
| Email | Password |
|---|---|
| <test email> | <test password> |

## 📌 Project Status
Developed and deployed.
Known limits: search may list dishes above budget (the chat cart blocks them), and order tracking is simulated.

## 🤖 AI Usage Log
| Tool | What it helped with |
|---|---|
| <AI tool you used> | <what it did> |
| Claude | Budget limit, text cleanup, PIN check, search error fix, documentation |

## 🔮 Future Enhancements
- Online payments
- Real-time delivery tracking
- Restaurant owner dashboard
- Reviews and better recommendations
## API Endpoints
| Method | Endpoint | What it does |
|---|---|---|
| POST | /api/eval/token | Get a test token |
| GET | /api/restaurants | Search restaurants |
| GET | /api/restaurants/{id}/menu | See a menu |
| POST | /api/cart | Add to cart |
| POST | /api/preview | Preview order |
| POST | /api/orders | Place order |
| GET | /api/orders/{id} | Order status |
| POST | /api/orders/{id}/cancel | Cancel order |
| POST | /mcp | For AI assistants |

## MCP Tool Names
search_restaurants, get_menu, add_to_cart, view_cart, preview_order, place_order, track_order, cancel_order


