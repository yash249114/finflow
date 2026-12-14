import { NextResponse } from "next/server";
import { adminClient, clientIp, EMAIL_RE, findUserByUsername, sessionClient, tooMany } from "@/lib/auth-server";

const BAD = { error: "Invalid username/email or password." };

export async function POST(request: Request) {
  let body: { identifier?: string; password?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  const identifier = String(body.identifier || "").trim();
  const password = String(body.password || "");
  if (!identifier || !password) {
    return NextResponse.json({ error: "Enter your username or email and password." }, { status: 400 });
  }
  if (tooMany(`login:${clientIp(request)}:${identifier.toLowerCase()}`)) {
    return NextResponse.json({ error: "Too many attempts. Wait a minute and try again." }, { status: 429 });
  }

  let email = identifier;
  if (!EMAIL_RE.test(identifier)) {
    const admin = adminClient();
    if (!admin) {
      return NextResponse.json({ error: "Username login is not configured. Use your email." }, { status: 501 });
    }
    try {
      const user = await findUserByUsername(admin, identifier);
      if (!user?.email) return NextResponse.json(BAD, { status: 401 });
      email = user.email;
    } catch {
      return NextResponse.json({ error: "Sign-in failed. Try again." }, { status: 500 });
    }
  }

  const supabase = sessionClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return NextResponse.json(BAD, { status: 401 });
  return NextResponse.json({ ok: true });
}
