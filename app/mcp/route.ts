import { createMcpHandler, withMcpAuth } from "mcp-handler";
import { z } from "zod";
import { getUser } from "@/lib/auth";
import * as shop from "@/lib/commerce";

const dish = z.object({
  dish_id: z.string(), name: z.string(), price: z.number(), spice_level: z.number(),
  veg_type: z.string(), allergens: z.array(z.string()), eta_minutes: z.number(),
});
const cart = { items: z.array(dish.extend({ qty: z.number() })), total: z.number() };
const order = { order_id: z.number(), status: z.string(), total: z.number(), eta_minutes: z.number() };
const id = { order_id: z.number().int() };
const allergens = z.array(z.string()).optional();

const handler = createMcpHandler((server) => {
  // Every tool runs as the user who owns the bearer token.
  function tool(name: string, description: string, input: z.ZodRawShape, output: z.ZodRawShape,
    run: (u: shop.User, args: any) => Promise<object>) {
    server.registerTool(
      name,
      { description, inputSchema: z.object(input), outputSchema: z.object(output) },
      async (args: any, ctx: any) => {
        try {
          const data = (await run(ctx.http.authInfo.extra.user, args)) as Record<string, unknown>;
          return { content: [{ type: "text" as const, text: JSON.stringify(data) }], structuredContent: data };
        } catch (e) {
          return { content: [{ type: "text" as const, text: (e as Error).message }], isError: true };
        }
      }
    );
  }

  tool("search_restaurants", "Search open restaurants and safe dishes in the user's city",
    { query: z.string().optional(), cuisine: z.string().optional(), veg_only: z.boolean().optional(),
      max_price: z.number().optional(), min_rating: z.number().optional(), max_eta: z.number().optional(),
      min_spice: z.number().optional(), exclude_allergens: allergens },
    { restaurants: z.array(z.object({ restaurant_id: z.string(), name: z.string(), cuisine: z.string(),
      rating: z.number(), dishes: z.array(dish) })) },
    (u, a) => shop.search(u, a));
  tool("get_menu", "Menu of one restaurant, only dishes safe for the user",
    { restaurant_id: z.string() }, { open: z.boolean(), dishes: z.array(dish) },
    (u, a) => shop.menu(u, a.restaurant_id));
  tool("add_to_cart", "Set a dish quantity (0 removes it). Pass allergens the user mentioned",
    { dish_id: z.string(), qty: z.number().int().min(0).max(50).default(1), exclude_allergens: allergens },
    cart, (u, a) => shop.addToCart(u, a.dish_id, a.qty, a.exclude_allergens));
  tool("view_cart", "Show the cart", {}, cart, (u) => shop.viewCart(u));
  tool("preview_order", "Preview the order. Show it to the user and wait for yes",
    {}, { ...cart, address: z.string(), confirmation_id: z.string(), needs_extra_confirmation: z.boolean() },
    (u) => shop.previewOrder(u));
  tool("place_order", "Place the order only after the user said yes to the preview",
    { confirmation_id: z.string(), confirmed_total: z.number().optional() }, order,
    (u, a) => shop.placeOrder(u, a.confirmation_id, a.confirmed_total));
  tool("track_order", "Order status", id, order, (u, a) => shop.trackOrder(u, a.order_id));
  tool("cancel_order", "Cancel an order not yet being prepared", id,
    { order_id: z.number(), status: z.string() }, (u, a) => shop.cancelOrder(u, a.order_id));
});

const authed = withMcpAuth(handler, async (_req, token) => {
  const user = await getUser(token);
  return user ? { token: token!, clientId: String(user.id), scopes: [], extra: { user } } : undefined;
}, { required: true });

export { authed as GET, authed as POST, authed as DELETE };
