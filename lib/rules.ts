// All safety rules live here, in code, so the AI model cannot skip them.
export type Diet = "veg" | "jain" | "eggetarian" | "nonveg";
export const DIETS: Diet[] = ["veg", "jain", "eggetarian", "nonveg"];

type Dish = { veg_type: string; jain_friendly: boolean; allergens: string[] };

export function dietAllows(diet: Diet, dish: Dish): boolean {
  if (diet === "jain") return dish.veg_type === "veg" && dish.jain_friendly;
  if (diet === "veg") return dish.veg_type === "veg";
  if (diet === "eggetarian") return dish.veg_type !== "nonveg";
  return diet === "nonveg";
}

// "Tree nuts", "tree-nut" and "peanuts" must match the dataset's spelling.
export const cleanAllergen = (a: string) =>
  a.trim().toLowerCase().replace(/[\s-]+/g, "_").replace(/s$/, "");

export function hasAllergen(dish: Dish, allergens: string[]): boolean {
  const blocked = allergens.map(cleanAllergen);
  return dish.allergens.some((a) => blocked.includes(cleanAllergen(a)));
}

export const needsExtraConfirmation = (total: number) => total > 2000;

// hours looks like "10:00-23:00" or "18:00-02:00", in India time.
export function isOpen(r: { is_open: boolean; open_hours: string }, now = new Date()) {
  if (!r.is_open) return false;
  const ist = new Date(now.getTime() + 330 * 60_000);
  const mins = ist.getUTCHours() * 60 + ist.getUTCMinutes();
  const [start, end] = r.open_hours.split("-").map((t) => {
    const [h, m] = t.split(":").map(Number);
    return h * 60 + m;
  });
  return start <= end ? mins >= start && mins < end : mins >= start || mins < end;
}
