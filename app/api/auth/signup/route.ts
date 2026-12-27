import bcrypt from "bcryptjs";
import { createUser, issueToken } from "@/lib/auth";

export async function POST(req: Request) {
  try {
    const { email, password, ...profile } = await req.json();
    if (!email || !password || password.length < 8)
      throw new Error("Email and a password of 8+ characters are required");
    if (!profile.address) throw new Error("Address is required");
    const userId = await createUser(profile, email.toLowerCase(), await bcrypt.hash(password, 10));
    return Response.json({ token: await issueToken(userId) });
  } catch (e) {
    const msg = (e as Error).message;
    const error = msg.includes("duplicate key") ? "Email already registered" : msg;
    return Response.json({ error }, { status: 400 });
  }
}
