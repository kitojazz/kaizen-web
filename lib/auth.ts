import { createHash, randomBytes, randomUUID } from "node:crypto";
import { cache } from "react";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { getPool, toIso } from "@/lib/db";
import { ALL_PERMISSIONS, type PermissionKey } from "@/lib/permissions";

const COOKIE_NAME = "kaizen_admin";
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 8;

export type AdminSession = {
  id: string;
  sessionId: string;
  firstName: string;
  lastName: string;
  username: string;
  email: string;
  roleKey: "super_admin" | "employee";
  isSuperAdmin: boolean;
  isActive: boolean;
  mustChangePassword: boolean;
  lastLoginAt: string | null;
  permissions: Set<string>;
  fullName: string;
};

function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export function clientIp() {
  const forwarded = headers().get("x-forwarded-for");
  return forwarded?.split(",")[0]?.trim()?.slice(0, 64) || "local";
}

export function clientUserAgent() {
  return (headers().get("user-agent") ?? "").slice(0, 255);
}

export async function startSession(userId: string) {
  const token = randomBytes(32).toString("base64url");
  const now = new Date();
  const expiresAt = new Date(now.getTime() + SESSION_MAX_AGE_SECONDS * 1000);

  await getPool().query(
    `INSERT INTO user_sessions
      (id, user_id, token_hash, ip, user_agent, created_at, last_seen_at, expires_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      randomUUID(),
      userId,
      hashToken(token),
      clientIp(),
      clientUserAgent(),
      now,
      now,
      expiresAt,
    ],
  );

  await getPool().query(
    "UPDATE users SET last_login_at = ?, failed_login_attempts = 0, locked_until = NULL WHERE id = ?",
    [now, userId],
  );

  cookies().set({
    name: COOKIE_NAME,
    value: token,
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
    secure: process.env.NODE_ENV === "production",
  });
}

export async function endSession() {
  const token = cookies().get(COOKIE_NAME)?.value;
  if (token) {
    await getPool().query("DELETE FROM user_sessions WHERE token_hash = ?", [
      hashToken(token),
    ]);
  }
  cookies().set({
    name: COOKIE_NAME,
    value: "",
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
    secure: process.env.NODE_ENV === "production",
  });
}

export async function revokeUserSessions(userId: string) {
  await getPool().query(
    "UPDATE user_sessions SET revoked_at = UTC_TIMESTAMP(3) WHERE user_id = ? AND revoked_at IS NULL",
    [userId],
  );
}

export async function revokeSessionById(sessionId: string, userId?: string) {
  if (userId) {
    await getPool().query(
      "UPDATE user_sessions SET revoked_at = UTC_TIMESTAMP(3) WHERE id = ? AND user_id = ? AND revoked_at IS NULL",
      [sessionId, userId],
    );
  } else {
    await getPool().query(
      "UPDATE user_sessions SET revoked_at = UTC_TIMESTAMP(3) WHERE id = ? AND revoked_at IS NULL",
      [sessionId],
    );
  }
}

type UserRow = {
  id: string;
  first_name: string;
  last_name: string;
  username: string;
  email: string;
  role_key: "super_admin" | "employee";
  is_active: number;
  must_change_password: number;
  last_login_at: string | Date | null;
  session_id: string;
  last_seen_at: string | Date;
};

export const getSession = cache(async (): Promise<AdminSession | null> => {
  const token = cookies().get(COOKIE_NAME)?.value;
  if (!token || token.length < 32) return null;

  const [rows] = await getPool().query(
    `SELECT s.id AS session_id, s.last_seen_at,
            u.id, u.first_name, u.last_name, u.username, u.email,
            u.role_key, u.is_active, u.must_change_password, u.last_login_at
       FROM user_sessions s
       JOIN users u ON u.id = s.user_id
      WHERE s.token_hash = ?
        AND s.revoked_at IS NULL
        AND s.expires_at > UTC_TIMESTAMP(3)
        AND u.is_active = 1
      LIMIT 1`,
    [hashToken(token)],
  );

  const row = (rows as UserRow[])[0];
  if (!row) return null;

  const isSuperAdmin = row.role_key === "super_admin";
  let permissionKeys: string[];
  if (isSuperAdmin) {
    permissionKeys = ALL_PERMISSIONS;
  } else {
    const [grants] = await getPool().query(
      "SELECT permission_key FROM user_permissions WHERE user_id = ?",
      [row.id],
    );
    permissionKeys = (grants as { permission_key: string }[]).map(
      (grant) => grant.permission_key,
    );
  }

  const lastSeen = new Date(`${String(row.last_seen_at).replace(" ", "T")}Z`).getTime();
  if (Number.isFinite(lastSeen) && Date.now() - lastSeen > 10 * 60_000) {
    await getPool().query(
      "UPDATE user_sessions SET last_seen_at = UTC_TIMESTAMP(3) WHERE id = ?",
      [row.session_id],
    );
  }

  return {
    id: row.id,
    sessionId: row.session_id,
    firstName: row.first_name,
    lastName: row.last_name,
    username: row.username,
    email: row.email,
    roleKey: row.role_key,
    isSuperAdmin,
    isActive: Boolean(row.is_active),
    mustChangePassword: Boolean(row.must_change_password),
    lastLoginAt: row.last_login_at ? toIso(row.last_login_at) : null,
    permissions: new Set(permissionKeys),
    fullName: `${row.first_name} ${row.last_name}`.trim() || row.username,
  };
});

export function can(session: AdminSession, key: PermissionKey) {
  return session.isSuperAdmin || session.permissions.has(key);
}

export async function isAdmin() {
  return (await getSession()) !== null;
}

export async function requireAdmin(options?: {
  allowPendingPassword?: boolean;
}): Promise<AdminSession> {
  const session = await getSession();
  if (!session) redirect("/admin/login");
  if (session.mustChangePassword && !options?.allowPendingPassword) {
    redirect("/admin/perfil?required=1");
  }
  return session;
}

export async function assertAdmin(): Promise<AdminSession> {
  return requireAdmin();
}

export async function requireSuperAdmin(): Promise<AdminSession> {
  const session = await requireAdmin();
  if (!session.isSuperAdmin) {
    redirect(
      "/admin?notice=error&message=Esta%20secci%C3%B3n%20est%C3%A1%20reservada%20al%20Super%20Admin.",
    );
  }
  return session;
}

export async function assertSuperAdmin(): Promise<AdminSession> {
  return requireSuperAdmin();
}

export async function requirePermission(
  key: PermissionKey,
  fallbackPath = "/admin",
): Promise<AdminSession> {
  const session = await requireAdmin();
  if (!can(session, key)) {
    redirect(
      `${fallbackPath}?notice=error&message=No%20ten%C3%A9s%20permiso%20para%20realizar%20esta%20acci%C3%B3n.`,
    );
  }
  return session;
}

export async function assertPermission(
  key: PermissionKey,
  fallbackPath?: string,
): Promise<AdminSession> {
  return requirePermission(key, fallbackPath);
}
