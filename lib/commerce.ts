import { db } from "./db";
import { cleanAllergen, dietAllows, hasAllergen, isOpen, needsExtraConfirmation, type Diet } from "./rules";

export type User = { id: number; city: string; lat: number; lng: number; diet: Diet; allergens: string[] };
export type Filters = {
  query?: string; cuisine?: string; veg_only?: boolean; max_price?: number; min_rating?: number;
  max_eta?: number; min_spice?: number; exclude_allergens?: string[];
};

// Straight-line distance at 20 km/h is 3 minutes per km, plus cooking time.
function eta(u: User, lat: number, lng: number, prep: number) {
  const km = 111 * Math.hypot(lat - u.lat, (lng - u.lng) * Math.cos((u.lat * Math.PI) / 180));
  return Math.round(prep + km * 3);
}

// Restaurant descriptions are never selected, so injected text cannot reach the model.
const SELECT = `select d.*, r.name as restaurant, r.cuisine, r.lat, r.lng, r.city, r.is_open,
  r.open_hours, r.rating as restaurant_rating
  from dishes d join restaurants r on r.id = d.restaurant_id`;

const safe = (u: User, d: any, extra: string[] = []) =>
  dietAllows(u.diet, d) && !hasAllergen(d, [...u.allergens, ...extra]);

const view = (u: User, d: any) => ({
  dish_id: d.id, name: d.name, price: d.price, spice_level: d.spice_level, veg_type: d.veg_type,
  allergens: d.allergens, eta_minutes: eta(u, d.lat, d.lng, d.prep_minutes),
});

export async function search(u: User, f: Filters) {
  const rows = await db().query(`${SELECT} where r.city = $1 order by r.rating desc, d.rating desc`, [u.city]);
  const found = new Map<string, any>();
  for (const d of rows as any[]) {
    const text = `${d.name} ${d.restaurant}`.toLowerCase();
    if (!isOpen(d) || !safe(u, d, f.exclude_allergens?.map(cleanAllergen))) continue;
    if (f.query && !text.includes(f.query.toLowerCase())) continue;
    if (f.cuisine && d.cuisine.toLowerCase() !== f.cuisine.toLowerCase()) continue;
    if (f.veg_only && d.veg_type !== "veg") continue;
    if (f.max_price && d.price > f.max_price) continue;
    if (f.min_rating && d.restaurant_rating < f.min_rating) continue;
    if (f.min_spice && d.spice_level < f.min_spice) continue;
    const item = view(u, d);
    if (f.max_eta && item.eta_minutes > f.max_eta) continue;
    const r = found.get(d.restaurant_id) ?? {
      restaurant_id: d.restaurant_id, name: d.restaurant, cuisine: d.cuisine,
      rating: d.restaurant_rating, dishes: [],
    };
    if (r.dishes.length < 2) r.dishes.push(item);
    found.set(d.restaurant_id, r);
  }
  return { restaurants: [...found.values()].slice(0, 4) };
}

export async function menu(u: User, restaurantId: string) {
  const rows = (await db().query(`${SELECT} where r.id = $1 and r.city = $2`, [restaurantId, u.city])) as any[];
  if (!rows.length) throw new Error("Restaurant not found in your city");
  return { open: isOpen(rows[0]), dishes: rows.filter((d) => safe(u, d)).map((d) => view(u, d)) };
}

async function cartRows(u: User) {
  return (await db().query(
    `${SELECT} join cart_items c on c.dish_id = d.id where c.user_id = $1 order by d.id`, [u.id]
  )) as any[];
}

export async function viewCart(u: User) {
  const rows = await db().query("select dish_id, qty from cart_items where user_id = $1", [u.id]);
  const qty = new Map((rows as any[]).map((r) => [r.dish_id, r.qty]));
  const items = (await cartRows(u)).map((d) => ({ ...view(u, d), qty: qty.get(d.id) as number }));
  return { items, total: items.reduce((s, i) => s + i.price * i.qty, 0) };
}

// qty is the new quantity: 2 means "make it two", 0 removes the dish.
export async function addToCart(u: User, dishId: string, qty: number, exclude: string[] = []) {
  if (qty === 0) {
    await db().query("delete from cart_items where user_id = $1 and dish_id = $2", [u.id, dishId]);
    return viewCart(u);
  }
  const [d] = (await db().query(`${SELECT} where d.id = $1`, [dishId])) as any[];
  if (!d || d.city !== u.city) throw new Error("Dish not available in your city");
  if (!isOpen(d)) throw new Error("Restaurant is closed");
  if (!safe(u, d, exclude)) throw new Error("Blocked: this dish breaks your diet or allergen rules");
  if ((await cartRows(u)).some((c) => c.restaurant_id !== d.restaurant_id))
    throw new Error("Cart has another restaurant. Remove those items first");
  await db().query(
    `insert into cart_items (user_id, dish_id, qty) values ($1,$2,$3)
     on conflict (user_id, dish_id) do update set qty = $3`, [u.id, dishId, qty]);
  return viewCart(u);
}

async function checkedCart(u: User) {
  const rows = await cartRows(u);
  if (!rows.length) throw new Error("Cart is empty");
  if (rows.some((d) => !isOpen(d))) throw new Error("Restaurant is closed");
  if (rows.some((d) => !safe(u, d))) throw new Error("Cart has a dish that is unsafe for you");
  return viewCart(u);
}

const snapshot = (items: { dish_id: string; qty: number; price: number }[]) =>
  JSON.stringify(items.map(({ dish_id, qty, price }) => ({ dish_id, qty, price })));

export async function previewOrder(u: User) {
  const cart = await checkedCart(u);
  const [p] = (await db().query(
    `insert into previews (user_id, cart, total, expires_at)
     values ($1, $2::jsonb, $3, now() + interval '5 minutes') returning id`,
    [u.id, snapshot(cart.items), cart.total])) as any[];
  return { confirmation_id: p.id as string, address: (u as any).address ?? u.city, ...cart, needs_extra_confirmation: needsExtraConfirmation(cart.total) };
}

export async function placeOrder(u: User, confirmationId: string, confirmedTotal?: number) {
  const cart = await checkedCart(u);
  if (needsExtraConfirmation(cart.total) && confirmedTotal !== cart.total)
    throw new Error(`Above ₹2000: ask the user again, then send confirmed_total=${cart.total}`);
  const etaMinutes = Math.max(...cart.items.map((i) => i.eta_minutes));
  // One statement, so an id can never be used twice.
  const [order] = (await db().query(
    `with p as (
       update previews set used = true
       where id::text = $1 and user_id = $2 and not used and expires_at > now() and cart = $3::jsonb
       returning total
     ), o as (
       insert into orders (user_id, items, total, eta_minutes)
       select $2, $4::jsonb, total, $5 from p returning id, total, eta_minutes
     ), c as (
       delete from cart_items where user_id = $2 and exists (select 1 from p)
     )
     select * from o`,
    [confirmationId, u.id, snapshot(cart.items), JSON.stringify(cart.items), etaMinutes])) as any[];
  if (!order) throw new Error("Invalid or expired confirmation id. Run preview_order again");
  return { order_id: order.id as number, total: order.total, eta_minutes: order.eta_minutes, status: "PLACED" };
}

// Simulator: status comes from elapsed time. 1 real minute = 10 delivery minutes.
export async function trackOrder(u: User, orderId: number) {
  const [o] = (await db().query(
    `select *, extract(epoch from now() - placed_at) / 6 as minutes
     from orders where id = $1 and user_id = $2`, [orderId, u.id])) as any[];
  if (!o) throw new Error("Order not found");
  const m = Number(o.minutes);
  const status = o.cancelled ? "CANCELLED" : m < 2 ? "PLACED" : m < 5 ? "ACCEPTED"
    : m < o.eta_minutes * 0.6 ? "PREPARING" : m < o.eta_minutes ? "OUT_FOR_DELIVERY" : "DELIVERED";
  return { order_id: orderId, total: o.total as number, eta_minutes: o.eta_minutes as number, status };
}

export async function cancelOrder(u: User, orderId: number) {
  const { status } = await trackOrder(u, orderId);
  if (status !== "PLACED" && status !== "ACCEPTED") throw new Error(`Cannot cancel: order is ${status}`);
  await db().query("update orders set cancelled = true where id = $1 and user_id = $2", [orderId, u.id]);
  return { order_id: orderId, status: "CANCELLED" };
}
