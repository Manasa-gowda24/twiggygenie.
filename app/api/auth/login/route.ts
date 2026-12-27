import bcrypt from "bcryptjs";
import { issueToken } from "@/lib/auth";
import { db } from "@/lib/db";

export async function POST(req: Request) {
  const { email, password } = await req.json().catch(() => ({}));
  const [user] = await db().query(
    "select id, password_hash from users where email = $1",
    [String(email ?? "").toLowerCase()]
  );
  if (!user || !(await bcrypt.compare(String(password ?? ""), user.password_hash)))
    return Response.json({ error: "Wrong email or password" }, { status: 401 });
  return Response.json({ token: await issueToken(user.id) });
}
