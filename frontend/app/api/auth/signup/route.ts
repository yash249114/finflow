import { NextResponse } from "next/server";
import {
  adminClient,
  clientIp,
  EMAIL_RE,
  findUserByUsername,
  sessionClient,
  tooMany,
  USERNAME_RE,
} from "@/lib/auth-server";

export async function POST(request: Request) {
  let body: { username?: string; email?: string; password?: string; confirmPassword?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  const username = String(body.username || "").trim();
  const email = String(body.email || "").trim().toLowerCase();
  const password = String(body.password || "");

  if (!username || !email || !password || !body.confirmPassword) {
    return NextResponse.json({ error: "Fill in all fields." }, { status: 400 });
  }
  if (!USERNAME_RE.test(username.toLowerCase())) {
    return NextResponse.json(
      { error: "Username must be 3-24 characters: letters, numbers, dot or underscore." },
      { status: 400 }
    );
  }
  if (!EMAIL_RE.test(email)) {
    return NextResponse.json({ error: "Enter a valid email address." }, { status: 400 });
  }
  if (password.length < 8) {
    return NextResponse.json({ error: "Password must be at least 8 characters." }, { status: 400 });
  }
  if (password !== body.confirmPassword) {
    return NextResponse.json({ error: "Passwords do not match." }, { status: 400 });
  }
  if (tooMany(`signup:${clientIp(request)}`, 10)) {
    return NextResponse.json({ error: "Too many attempts. Wait a minute and try again." }, { status: 429 });
  }

  const admin = adminClient();
  if (!admin) {
    // No service key: let the browser use plain Supabase signUp (email confirmation may apply).
    return NextResponse.json({ fallback: true }, { status: 501 });
  }

  try {
    if (await findUserByUsername(admin, username)) {
      return NextResponse.json({ error: "That username is taken." }, { status: 409 });
    }
    const { error } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { username, username_lc: username.toLowerCase(), full_name: username },
    });
    if (error) {
      const taken = /already|registered|exists/i.test(error.message);
      return NextResponse.json(
        { error: taken ? "An account with this email already exists." : error.message },
        { status: taken ? 409 : 400 }
      );
    }
  } catch {
    return NextResponse.json({ error: "Could not create the account. Try again." }, { status: 500 });
  }

  const { error: signInError } = await sessionClient().auth.signInWithPassword({ email, password });
  if (signInError) {
    return NextResponse.json({ ok: true, signedIn: false });
  }
  return NextResponse.json({ ok: true, signedIn: true });
}
