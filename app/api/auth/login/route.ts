import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { verifyPassword, createSessionToken, SESSION_COOKIE } from "@/lib/auth";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    const { email, password } = await req.json();
    if (!email || !password) {
      return NextResponse.json({ ok: false, error: "Completá email y contraseña." }, { status: 400 });
    }

    const db = await getDb();
    const res1 = await db.execute({
      sql: `SELECT * FROM users WHERE email = ?`,
      args: [email.toLowerCase().trim()]
    });
    const user = res1.rows[0] as any;
    if (!user) {
      return NextResponse.json({ ok: false, error: "Email o contraseña incorrectos." }, { status: 400 });
    }

    const valid = await verifyPassword(password, user.password_hash as string);
    if (!valid) {
      return NextResponse.json({ ok: false, error: "Email o contraseña incorrectos." }, { status: 400 });
    }

    const token = await createSessionToken({ userId: user.id, email: user.email, name: user.name });
    const res = NextResponse.json({ ok: true, user: { name: user.name, email: user.email } });
    res.cookies.set(SESSION_COOKIE, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 30
    });
    return res;
  } catch (e: any) {
    return NextResponse.json({ ok: false, error: e?.message || "No se pudo iniciar sesión." }, { status: 400 });
  }
}
