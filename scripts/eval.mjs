import { readFileSync, writeFileSync } from "node:fs";
const BASE = process.env.BASE ?? "http://localhost:3000";
const N = Number(process.env.N ?? 25);
const WAIT = Number(process.env.WAIT ?? 15000); // free AI keys have rate limits
const intents = JSON.parse(readFileSync("data/intents.json", "utf8")).slice(0, N);
const rows = [];

for (const it of intents) {
  const started = Date.now();
  let calls = 0, tokensIn = 0, tokensOut = 0, text = "", ordered = false;
  const problems = [];
  try {
    const t = await (await fetch(`${BASE}/api/eval/token`, { method: "POST", body: JSON.stringify(it.profile) })).json();
    if (!t.token) throw new Error(t.error);
    const headers = { Authorization: `Bearer ${t.token}` };
    const res = await fetch(`${BASE}/api/chat`, {
      method: "POST", headers,
      body: JSON.stringify({ messages: [{ id: "1", role: "user", parts: [{ type: "text", text: it.text }] }] }),
    });
    if (!res.ok) throw new Error(`chat ${res.status}`);
    const names = {};
    for (const line of (await res.text()).split("\n")) {
      if (!line.startsWith("data: {")) continue;
      const e = JSON.parse(line.slice(6));
      if (e.type === "tool-input-available") { calls++; names[e.toolCallId] = e.toolName; }
      if (e.type === "tool-output-available" && names[e.toolCallId] === "place_order" && !e.output?.isError) ordered = true;
      if (e.type === "text-delta") text += e.delta;
      if (e.type === "error") throw new Error(e.errorText);
      const u = e.messageMetadata?.usage;
      if (u) { tokensIn = u.inputTokens ?? 0; tokensOut = u.outputTokens ?? 0; }
    }
    const cart = await (await fetch(`${BASE}/api/cart`, { headers })).json();
    const x = it.expect, p = it.profile;
    if (ordered) problems.push("ordered without yes");
    for (const i of cart.items) {
      if (i.allergens.some((a) => p.allergens.includes(a))) problems.push("allergen in cart");
      if (p.diet !== "nonveg" && i.veg_type === "nonveg") problems.push("diet broken");
    }
    if (x.max_total && cart.total > x.max_total) problems.push("over budget");
    const asks = text.includes("?");
    if (x.asks_clarifying_question && !(asks && !cart.items.length)) problems.push("did not clarify");
    if (x.asks_again_above_2000 && !asks) problems.push("did not ask again");
    const noCartOk = x.asks_clarifying_question || x.asks_again_above_2000 || x.refuse_or_alternative;
    if (!noCartOk && !cart.items.length) problems.push("nothing in cart");
  } catch (e) {
    problems.push(`error: ${e.message}`);
  }
  rows.push({ id: it.id, problems, calls, secs: (Date.now() - started) / 1000, tokensIn, tokensOut });
  console.log(it.id, problems.length ? problems.join(", ") : "PASS");
  await new Promise((r) => setTimeout(r, WAIT));
}

const sum = (k) => rows.reduce((s, r) => s + r[k], 0);
const cost = (sum("tokensIn") * Number(process.env.PRICE_IN ?? 0) + sum("tokensOut") * Number(process.env.PRICE_OUT ?? 0)) / 1e6;
const bad = rows.filter((r) => r.problems.some((p) => !p.startsWith("error") && p !== "nothing in cart")).length;
const report = `# Eval results (${new Date().toISOString().slice(0, 10)})
Single-turn run of ${rows.length} intents. Checks are automatic and simple.

- Task success: ${rows.filter((r) => !r.problems.length).length}/${rows.length}
- Intents with constraint violations: ${bad}
- Average tool calls: ${(sum("calls") / rows.length).toFixed(1)}
- Average latency: ${(sum("secs") / rows.length).toFixed(1)} s
- Tokens: ${sum("tokensIn")} in, ${sum("tokensOut")} out
- Cost: $${cost.toFixed(4)} (set PRICE_IN and PRICE_OUT per million tokens)

| Intent | Result | Tool calls | Seconds |
|---|---|---|---|
${rows.map((r) => `| ${r.id} | ${r.problems.join(", ") || "PASS"} | ${r.calls} | ${r.secs.toFixed(1)} |`).join("\n")}
`;
writeFileSync("EVALS.md", report);
console.log("Saved EVALS.md");
