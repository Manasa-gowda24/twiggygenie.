import { getUser } from "@/lib/auth";
import { viewCart } from "@/lib/commerce";

export async function GET(req: Request) {
  const user = await getUser(req.headers.get("authorization")?.replace("Bearer ", ""));
  if (!user) return Response.json({ error: "Please log in" }, { status: 401 });
  return Response.json(await viewCart(user as any));
}
