import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import {
  createSignedSessionToken,
  getSessionTokenFromCookies,
  SESSION_COOKIE,
  verifyPassword,
} from "@/lib/auth";
import { ensureFreshDb, getSessionUser, logAudit } from "@/lib/db";

const RATE_WINDOW_MS = 15 * 60 * 1000;
const MAX_EMAIL_ATTEMPTS = 6;
const MAX_IP_ATTEMPTS = 12;

function getClientIp(req: NextRequest): string {
  const xff = req.headers.get("x-forwarded-for");
  if (xff) return xff.split(",")[0].trim();
  return req.headers.get("x-real-ip")?.trim() || "local";
}

export async function GET() {
  await ensureFreshDb(false);
  const token = await getSessionTokenFromCookies();
  const user = getSessionUser(token);
  return NextResponse.json({ user });
}

export async function POST(req: NextRequest) {
  try {
    const { email, password } = await req.json();
    const cleanEmail = String(email || "").trim().toLowerCase();
    const cleanPass = String(password || "");
    const clientIp = getClientIp(req);

    if (!cleanEmail || !cleanPass) {
      return NextResponse.json({ error: "Email and password are required." }, { status: 400 });
    }

    const db = await ensureFreshDb(true);
    const windowStartIso = new Date(Date.now() - RATE_WINDOW_MS).toISOString();

    const recentEmailFailures = (
      db
        .prepare(
          `SELECT COUNT(*) as c FROM audit_logs
           WHERE action = 'failed_login' AND entity_id = ? AND created_at >= ?`
        )
        .get(cleanEmail, windowStartIso) as { c: number }
    ).c;

    const recentIpFailures = (
      db
        .prepare(
          `SELECT COUNT(*) as c FROM audit_logs
           WHERE action = 'failed_login' AND details LIKE ? AND created_at >= ?`
        )
        .get(`%[ip:${clientIp}]%`, windowStartIso) as { c: number }
    ).c;

    if (recentEmailFailures >= MAX_EMAIL_ATTEMPTS || recentIpFailures >= MAX_IP_ATTEMPTS) {
      return NextResponse.json(
        { error: "Too many failed sign-in attempts. Please wait 15 minutes before trying again." },
        { status: 429 }
      );
    }

    const row = db
      .prepare("SELECT id, name, email, password_hash, role, active FROM staff_users WHERE lower(email) = ?")
      .get(cleanEmail) as
      | { id: number; name: string; email: string; password_hash: string; role: "owner" | "manager" | "support"; active: number }
      | undefined;

    if (!row || !row.active || !verifyPassword(cleanPass, row.password_hash)) {
      await logAudit(
        { email: cleanEmail || "unknown", role: "unauthorized" },
        "failed_login",
        "staff_user",
        cleanEmail || "unknown",
        `Failed sign-in attempt [ip:${clientIp}]`
      );
      return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
    }

    const token = createSignedSessionToken({
      id: row.id,
      name: row.name,
      email: row.email,
      role: row.role,
    });
    const now = new Date();
    const nowIso = now.toISOString();
    const expiresAt = new Date(now.getTime() + 7 * 86400000).toISOString();

    db.prepare("DELETE FROM sessions WHERE expires_at < ?").run(nowIso);
    db.prepare("INSERT INTO sessions (token, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)").run(
      token,
      row.id,
      expiresAt,
      nowIso
    );
    db.prepare("UPDATE staff_users SET last_login_at = ? WHERE id = ?").run(nowIso, row.id);

    await logAudit(
      { email: row.email, role: row.role },
      "staff_login",
      "staff_user",
      String(row.id),
      `${row.name} signed in`
    );

    const store = await cookies();
    store.set(SESSION_COOKIE, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 7 * 86400,
    });

    return NextResponse.json({
      user: { id: row.id, name: row.name, email: row.email, role: row.role },
    });
  } catch (err) {
    console.error("POST /api/admin/auth error:", err);
    return NextResponse.json({ error: "Login failed" }, { status: 500 });
  }
}

export async function DELETE() {
  const db = await ensureFreshDb(true);
  const token = await getSessionTokenFromCookies();
  if (token) {
    const user = getSessionUser(token);
    db.prepare("DELETE FROM sessions WHERE token = ?").run(token);
    if (user) {
      await logAudit(user, "staff_logout", "staff_user", String(user.id), `${user.name} signed out`);
    }
  }
  const store = await cookies();
  store.delete(SESSION_COOKIE);
  return NextResponse.json({ ok: true });
}
