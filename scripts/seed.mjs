import { readFileSync } from "node:fs";
import { neon } from "@neondatabase/serverless";

const sql = neon(process.env.DATABASE_URL);
const read = (name) => readFileSync(`data/${name}.json`, "utf8");

// Restaurants go first because every dish points to a restaurant.
// "on conflict do nothing" makes it safe to run this twice.
for (const table of ["restaurants", "dishes"]) {
  await sql.query(
    `insert into ${table}
     select * from jsonb_populate_recordset(null::${table}, $1::jsonb)
     on conflict (id) do nothing`,
    [read(table)]
  );
  const [row] = await sql.query(`select count(*) from ${table}`);
  console.log(table, row.count);
}
