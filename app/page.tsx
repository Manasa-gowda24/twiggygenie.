"use client";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import { useCallback, useEffect, useState, type FormEvent } from "react";

const box = "w-full rounded-xl border border-zinc-700 bg-zinc-900 p-3 text-zinc-100 outline-none focus:border-orange-500";
const btn = "rounded-xl bg-orange-600 px-5 py-3 font-semibold text-white hover:bg-orange-700 disabled:opacity-50";
const page = "min-h-screen bg-gradient-to-b from-zinc-950 to-zinc-900 text-zinc-100";
const IDEAS = ["Veg dinner under ₹300", "Something spicy in 30 minutes", "Paneer biryani under ₹400", "Kuch meetha mangao"];

export default function Home() {
  const [token, setToken] = useState("");
  useEffect(() => setToken(localStorage.getItem("token") ?? ""), []);
  const save = (t: string) => {
    localStorage.setItem("token", t);
    setToken(t);
  };
  return (
    <div className="min-h-screen bg-gradient-to-b from-zinc-950 to-zinc-900 text-zinc-100">
      <header className="border-b border-zinc-800 bg-black/60 p-4 text-center text-orange-400 shadow-lg">
        <h1 className="text-2xl font-bold">🍛 Twiggy Genie</h1>
        <p className="text-sm text-zinc-400">Tell me what you feel like eating</p>
      </header>
      {token ? <Chat token={token} logout={() => save("")} /> : <Login done={save} />}
    </div>
  );
}

function Login({ done }: { done: (t: string) => void }) {
  const [signup, setSignup] = useState(true);
  const [error, setError] = useState("");

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f: any = Object.fromEntries(new FormData(e.currentTarget));
    if (signup) {
      f.allergens = f.allergens.split(",").map((a: string) => a.trim()).filter(Boolean);
      f.budget = Number(f.budget);
    }
    const res = await fetch(`/api/auth/${signup ? "signup" : "login"}`, {
      method: "POST",
      body: JSON.stringify(f),
    });
    const data = await res.json();
    if (data.token) done(data.token);
    else setError(data.error);
  }

  return (
    <div className={`${page} flex items-center justify-center p-4`}>
    <form onSubmit={submit} className="w-full max-w-sm space-y-3 rounded-3xl bg-white p-6 shadow-xl">
      <h1 className="text-center text-3xl font-extrabold text-orange-600">🧞 Twiggy Genie</h1>
      <p className="text-center text-zinc-400">Tell me what you are craving.</p>
      <input name="email" type="email" placeholder="Email" required className={box} />
      <input name="password" type="password" placeholder="Password (8+ characters)" required className={box} />
      {signup && (
        <>
          <input name="address" placeholder="House no, street, area, PIN code" pattern=".*\d{6}.*" title="Include your 6-digit PIN code" required className={box} />
          <select name="city" className={box}>
            {["Bengaluru", "Mumbai", "Delhi", "Hyderabad", "Chennai", "Pune"].map((c) => (
              <option key={c} className="text-black">{c}</option>
            ))}
          </select>
          <select name="diet" className={box}>
            {["veg", "jain", "eggetarian", "nonveg"].map((d) => (
              <option key={d} className="text-black">{d}</option>
            ))}
          </select>
          <input name="allergens" placeholder="Allergies, e.g. peanut, dairy" className={box} />
          <input name="budget" type="number" defaultValue={500} className={box} />
        </>
      )}
      <button className={btn}>{signup ? "Sign up" : "Log in"}</button>
      <p className="text-red-500">{error}</p>
      <button type="button" className="underline" onClick={() => setSignup(!signup)}>
        {signup ? "I already have an account" : "Create an account"}
      </button>
    </form>
    </div>
  );
}

// Search results come back from the MCP tool either structured or as JSON text.
function dishesOf(output: any): any[] {
  try {
    const data = output?.structuredContent ?? JSON.parse(output.content[0].text);
    return (data.restaurants ?? []).flatMap((r: any) => r.dishes.map((d: any) => ({ ...d, restaurant: r.name })));
  } catch {
    return [];
  }
}

const LABELS: Record<string, string> = {
  search_restaurants: "🔎 Searching restaurants", get_menu: "📖 Reading the menu",
  add_to_cart: "🛒 Updating your cart", view_cart: "🛒 Checking your cart",
  preview_order: "🧾 Preparing your bill", place_order: "✅ Placing your order",
  track_order: "🛵 Tracking your order", cancel_order: "❌ Cancelling the order",
};

function Chat({ token, logout }: { token: string; logout: () => void }) {
  const [input, setInput] = useState("");
  const [voice, setVoice] = useState(false);
  const [listening, setListening] = useState(false);
  const [cart, setCart] = useState<{ items: any[]; total: number }>({ items: [], total: 0 });
  const [transport] = useState(
    () => new DefaultChatTransport({ api: "/api/chat", headers: { Authorization: `Bearer ${token}` } })
  );
  const { messages, sendMessage, status, error } = useChat({ transport });
  const busy = status === "submitted" || status === "streaming";

  const loadCart = useCallback(async () => {
    const res = await fetch("/api/cart", { headers: { Authorization: `Bearer ${token}` } });
    if (res.ok) setCart(await res.json());
  }, [token]);
  useEffect(() => { loadCart(); }, [messages, loadCart]);

  // Read Genie's finished reply aloud when voice is on.
  useEffect(() => {
    const last = messages.at(-1);
    if (!voice || busy || last?.role !== "assistant") return;
    const text = last.parts.map((p: any) => (p.type === "text" ? p.text : "")).join(" ").replace(/\*/g, "");
    speechSynthesis.cancel();
    speechSynthesis.speak(new SpeechSynthesisUtterance(text));
  }, [busy]); // eslint-disable-line react-hooks/exhaustive-deps

  function say(text: string) {
    if (text.trim() && !busy) sendMessage({ text });
    setInput("");
  }

  // Voice input uses the browser's speech recognition (Chrome and Edge).
  function listen() {
    const w = window as any;
    const Recognition = w.SpeechRecognition ?? w.webkitSpeechRecognition;
    if (!Recognition) return alert("Voice works in Chrome or Edge");
    const r = new Recognition();
    r.lang = "en-IN";
    r.onresult = (e: any) => { setVoice(true); say(e.results[0][0].transcript); };
    r.onend = () => setListening(false);
    setListening(true);
    r.start();
  }

  return (
    <main className="mx-auto grid max-w-5xl gap-4 p-4 md:grid-cols-[1fr_300px]">
      <section className="space-y-3">
        {!messages.length && (
          <div className="flex flex-wrap gap-2">
            {["Veg dinner under ₹300", "Something spicy, no peanuts", "Paneer biryani", "Kuch meetha mangao"].map((t) => (
              <button key={t} onClick={() => say(t)} className="rounded-full border border-orange-500/50 bg-zinc-900 hover:bg-zinc-800 px-4 py-2 text-sm">
                {t}
              </button>
            ))}
          </div>
        )}
        {messages.map((m) => (
          <div key={m.id} className={`rounded-2xl p-3 shadow-sm ${m.role === "user" ? "ml-12 bg-orange-600 text-white" : "mr-4 border border-zinc-800 bg-zinc-900"}`}>
            {m.parts.map((p: any, i) => {
              if (p.type === "text") return <p key={i} className="whitespace-pre-wrap">{p.text.replace(/\*\*/g, "")}</p>;
              if (!p.type.includes("tool")) return null;
              const name = p.toolName ?? p.type.replace("tool-", "");
              return (
                <div key={i} className="my-2">
                  <details className="text-sm text-zinc-400">
                    <summary>{LABELS[name] ?? name}</summary>
                    <pre className="overflow-x-auto">{JSON.stringify({ input: p.input, output: p.output }, null, 1)}</pre>
                  </details>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {name === "search_restaurants" && dishesOf(p.output).slice(0, 6).map((d) => (
                      <div key={d.dish_id} className="rounded-xl border border-zinc-700 bg-zinc-800 p-3 transition hover:-translate-y-0.5 hover:border-orange-500">
                        <p className="font-semibold">{d.veg_type === "veg" ? "🟢" : d.veg_type === "egg" ? "🟡" : "🔴"} {d.name}</p>
                        <p className="text-sm text-zinc-400">{d.restaurant} · {d.eta_minutes} min {"🌶️".repeat(Math.min(d.spice_level, 3))}</p>
                        <div className="mt-2 flex items-center justify-between">
                          <b>₹{d.price}</b>
                          <button disabled={busy} onClick={() => say(`Add ${d.name} (dish ${d.dish_id}) to my cart`)}
                            className="rounded-lg border border-orange-600 px-3 py-1 text-sm font-semibold text-orange-600">ADD</button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        ))}
        {busy && <p className="animate-pulse text-orange-600">Genie is thinking…</p>}
        {error && <p className="text-red-600">{error.message}</p>}
        <form onSubmit={(e) => { e.preventDefault(); say(input); }} className="flex gap-2">
          <button type="button" onClick={listen} className={btn} aria-label="Speak">{listening ? "👂" : "🎤"}</button>
          <input value={input} onChange={(e) => setInput(e.target.value)} className={box} placeholder="Something spicy under ₹300" />
          <button className={btn} disabled={busy}>Send</button>
        </form>
      </section>
      <aside className="h-fit rounded-2xl border border-zinc-800 bg-zinc-900 p-4 shadow-lg">
        <h2 className="text-lg font-bold">🛒 Your cart</h2>
        {!cart.items.length && <p className="text-sm text-zinc-400">Nothing yet</p>}
        {cart.items.map((i) => (
          <p key={i.dish_id} className="flex justify-between gap-2 border-b border-zinc-800 py-2">
            <span>{i.qty} × {i.name}</span><b>₹{i.price * i.qty}</b>
          </p>
        ))}
        <p className="mt-2 flex justify-between text-lg font-bold"><span>Total</span><span>₹{cart.total}</span></p>
        {cart.items.length > 0 && (
          <button className={`${btn} mt-3 w-full`} disabled={busy} onClick={() => say("Show me the order preview")}>Checkout</button>
        )}
        <div className="mt-3 flex justify-between text-sm underline">
          <button onClick={() => { setVoice(!voice); speechSynthesis.cancel(); }}>{voice ? "🔊 Voice on" : "🔇 Voice off"}</button>
          <button onClick={logout}>Log out</button>
        </div>
      </aside>
    </main>
  );
}
