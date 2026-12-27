import { createUser, issueToken } from "@/lib/auth";

export async function POST(req: Request) {
  try {
    const profile = await req.json();
    const userId = await createUser(profile, null, null);
    return Response.json({ token: await issueToken(userId) });
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 400 });
  }
}
