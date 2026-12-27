// REST Commerce API. It calls the same functions as the MCP tools.
import { getUser } from "@/lib/auth";
import * as shop from "@/lib/commerce";

async function handle(req: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const user: any = await getUser(req.headers.get("authorization")?.replace("Bearer ", ""));
  if (!user) return Response.json({ error: "Please log in" }, { status: 401 });
  const [a, b, c] = (await params).path;
  const q = Object.fromEntries(new URL(req.url).searchParams);
  const body = req.method === "POST" ? await req.json().catch(() => ({})) : {};
  const num = (v?: string) => (v ? Number(v) : undefined);
  const route = `${req.method} ${a}${b ? "/:id" : ""}${c ? `/${c}` : ""}`;
  const routes: Record<string, () => Promise<object>> = {
    "GET restaurants": () => shop.search(user, {
      query: q.query, cuisine: q.cuisine, veg_only: q.veg === "true", max_price: num(q.max_price),
      min_rating: num(q.min_rating), max_eta: num(q.max_eta),
    }),
    "GET restaurants/:id/menu": () => shop.menu(user, b),
    "POST cart": () => shop.addToCart(user, body.dish_id, body.qty ?? 1),
    "POST preview": () => shop.previewOrder(user),
    "POST orders": () => shop.placeOrder(user, body.confirmation_id, body.confirmed_total),
    "GET orders/:id": () => shop.trackOrder(user, Number(b)),
    "POST orders/:id/cancel": () => shop.cancelOrder(user, Number(b)),
  };
  if (!routes[route]) return Response.json({ error: "Not found" }, { status: 404 });
  try {
    return Response.json(await routes[route]());
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 400 });
  }
}
export { handle as GET, handle as POST };
