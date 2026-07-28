import { NextRequest, NextResponse } from "next/server";
import { nanoid } from "nanoid";
import { getDb } from "@/lib/db";
import { hashPassword, createSessionToken, SESSION_COOKIE } from "@/lib/auth";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    const { email, password, name } = await req.json();
    if (!email || !password || !name) {
      return NextResponse.json({ ok: false, error: "Completá nombre, email y contraseña." }, { status: 400 });
    }
    if (password.length < 6) {
      return NextResponse.json({ ok: false, error: "La contraseña debe tener al menos 6 caracteres." }, { status: 400 });
    }

    const db = await getDb();
    const cleanEmail = email.toLowerCase().trim();
    const existing = await db.execute({ sql: `SELECT id FROM users WHERE email = ?`, args: [cleanEmail] });
    if (existing.rows.length > 0) {
      return NextResponse.json({ ok: false, error: "Ya existe una cuenta con ese email." }, { status: 400 });
    }

    const userId = nanoid(12);
    const passwordHash = await hashPassword(password);
    await db.execute({
      sql: `INSERT INTO users (id, email, password_hash, name) VALUES (?, ?, ?, ?)`,
      args: [userId, cleanEmail, passwordHash, name.trim()]
    });

    const token = await createSessionToken({ userId, email: cleanEmail, name: name.trim() });
    const res = NextResponse.json({ ok: true, user: { name: name.trim(), email: cleanEmail } });
    res.cookies.set(SESSION_COOKIE, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 30
    });
    return res;
  } catch (e: any) {
    return NextResponse.json({ ok: false, error: e?.message || "No se pudo crear la cuenta." }, { status: 400 });
  }
}

