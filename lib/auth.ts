import { createHash, randomBytes } from "node:crypto";
import { db } from "./db";
import { DIETS, cleanAllergen, type Diet } from "./rules";

// Only the hash is stored, so a leaked database does not leak usable tokens.
const hash = (token: string) => createHash("sha256").update(token).digest("hex");

export async function issueToken(userId: number) {
  const token = randomBytes(32).toString("hex");
  await db().query("insert into tokens (token_hash, user_id) values ($1, $2)", [hash(token), userId]);
  return token;
}

export async function getUser(token?: string) {
  if (!token) return null;
  const rows = await db().query(
    `select u.id, u.city, u.lat, u.lng, u.diet, u.allergens, u.budget, u.address
     from tokens t join users u on u.id = t.user_id where t.token_hash = $1`,
    [hash(token)]
  );
  return rows[0] ?? null;
}

export type Profile = {
  diet?: string; allergens?: string[]; city?: string; budget?: number; address?: string;
};

export async function createUser(p: Profile, email: string | null, passwordHash: string | null) {
  if (!DIETS.includes(p.diet as Diet)) throw new Error("Invalid diet");
  if (p.allergens && !Array.isArray(p.allergens)) throw new Error("allergens must be a list");
  // A user with only a city is placed at the centre of that city's restaurants.
  const [c] = await db().query(
    "select min(city) as city, avg(lat) as lat, avg(lng) as lng from restaurants where lower(city) = lower($1)",
    [p.city ?? ""]
  );
  if (!c?.city) throw new Error("Unknown city");
  const [user] = await db().query(
    `insert into users (email, password_hash, address, city, lat, lng, diet, allergens, budget)
     values ($1,$2,$3,$4,$5,$6,$7,$8,$9) returning id`,
    [email, passwordHash, p.address ?? null, c.city, c.lat, c.lng, p.diet,
     (p.allergens ?? []).map(cleanAllergen), p.budget ?? 500]
  );
  return user.id as number;
}
