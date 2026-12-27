import assert from "node:assert/strict";
import { test } from "node:test";
import { dietAllows, hasAllergen, isOpen, needsExtraConfirmation } from "../lib/rules.ts";

const dish = { veg_type: "veg", jain_friendly: false, allergens: ["peanut"] };
test("jain blocks non-jain dishes", () => assert.equal(dietAllows("jain", dish), false));
test("allergen spelling variants match", () => assert.equal(hasAllergen(dish, ["Peanuts"]), true));
test("extra confirmation above 2000", () => assert.equal(needsExtraConfirmation(2001), true));
test("overnight hours", () =>
  assert.equal(isOpen({ is_open: true, open_hours: "18:00-02:00" }, new Date("2026-12-26T01:00:00+05:30")), true));
