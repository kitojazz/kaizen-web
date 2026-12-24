import { getPool, toIso } from "@/lib/db";
import { isValidPermission, type PermissionKey } from "@/lib/permissions";

export type UserRecord = {
  id: string;
  firstName: string;
  lastName: string;
  username: string;
  email: string;
  roleKey: "super_admin" | "employee";
  isSuperAdmin: boolean;
  isActive: boolean;
  mustChangePassword: boolean;
  lastLoginAt: string | null;
  createdAt: string;
  permissions: string[];
  activeSessions: number;
};

export type InvitationRecord = {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  expiresAt: string;
  createdAt: string;
  usedAt: string | null;
  revokedAt: string | null;
  permissions: string[];
};

export type SessionRecord = {
  id: string;
  ip: string;
  userAgent: string;
  createdAt: string;
  lastSeenAt: string;
  expiresAt: string;
};

export type ActivityRecord = {
  id: number;
  actorName: string;
  actorEmail: string;
  section: string;
  action: string;
  target: string;
  createdAt: string;
};

export function normalizeEmail(value: string) {
  return value.trim().toLowerCase();
}

export function normalizeUsername(value: string) {
  return value.trim().toLowerCase();
}

export function isValidEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) && value.length <= 180;
}

export function isValidUsername(value: string) {
  return /^[a-z0-9._-]{3,40}$/.test(value);
}

export function parsePermissionKeys(values: string[]): PermissionKey[] {
  const unique = new Set<string>();
  for (const value of values) {
    if (isValidPermission(value)) unique.add(value);
  }
  return Array.from(unique) as PermissionKey[];
}

export async function listUsers(): Promise<UserRecord[]> {
  const [rows] = await getPool().query(
    `SELECT u.id, u.first_name, u.last_name, u.username, u.email,
            u.role_key, u.is_active, u.must_change_password,
            u.last_login_at, u.created_at,
            (SELECT COUNT(*) FROM user_sessions s
              WHERE s.user_id = u.id AND s.revoked_at IS NULL AND s.expires_at > UTC_TIMESTAMP(3)
            ) AS active_sessions
       FROM users u
      ORDER BY u.role_key = 'super_admin' DESC, u.created_at ASC`,
  );

  const [grants] = await getPool().query(
    "SELECT user_id, permission_key FROM user_permissions ORDER BY permission_key",
  );
  const byUser = new Map<string, string[]>();
  for (const grant of grants as { user_id: string; permission_key: string }[]) {
    const list = byUser.get(grant.user_id) ?? [];
    list.push(grant.permission_key);
    byUser.set(grant.user_id, list);
  }

  return (rows as {
    id: string;
    first_name: string;
    last_name: string;
    username: string;
    email: string;
    role_key: "super_admin" | "employee";
    is_active: number;
    must_change_password: number;
    last_login_at: string | null;
    created_at: string;
    active_sessions: number;
  }[]).map((row) => ({
    id: row.id,
    firstName: row.first_name,
    lastName: row.last_name,
    username: row.username,
    email: row.email,
    roleKey: row.role_key,
    isSuperAdmin: row.role_key === "super_admin",
    isActive: Boolean(row.is_active),
    mustChangePassword: Boolean(row.must_change_password),
    lastLoginAt: row.last_login_at ? toIso(row.last_login_at) : null,
    createdAt: toIso(row.created_at),
    permissions: byUser.get(row.id) ?? [],
    activeSessions: Number(row.active_sessions),
  }));
}

export async function getUserById(id: string): Promise<UserRecord | null> {
  const users = await listUsers();
  return users.find((user) => user.id === id) ?? null;
}

export async function listUserSessions(userId: string): Promise<SessionRecord[]> {
  const [rows] = await getPool().query(
    `SELECT id, ip, user_agent, created_at, last_seen_at, expires_at
       FROM user_sessions
      WHERE user_id = ? AND revoked_at IS NULL AND expires_at > UTC_TIMESTAMP(3)
      ORDER BY last_seen_at DESC`,
    [userId],
  );
  return (rows as {
    id: string;
    ip: string;
    user_agent: string;
    created_at: string;
    last_seen_at: string;
    expires_at: string;
  }[]).map((row) => ({
    id: row.id,
    ip: row.ip,
    userAgent: row.user_agent,
    createdAt: toIso(row.created_at),
    lastSeenAt: toIso(row.last_seen_at),
    expiresAt: toIso(row.expires_at),
  }));
}

export async function listInvitations(): Promise<InvitationRecord[]> {
  const [rows] = await getPool().query(
    `SELECT id, email, first_name, last_name, expires_at, created_at, used_at, revoked_at
       FROM invitations
      WHERE used_at IS NULL AND revoked_at IS NULL
      ORDER BY created_at DESC`,
  );
  const [grants] = await getPool().query(
    "SELECT invitation_id, permission_key FROM invitation_permissions",
  );
  const byInvitation = new Map<string, string[]>();
  for (const grant of grants as { invitation_id: string; permission_key: string }[]) {
    const list = byInvitation.get(grant.invitation_id) ?? [];
    list.push(grant.permission_key);
    byInvitation.set(grant.invitation_id, list);
  }
  return (rows as {
    id: string;
    email: string;
    first_name: string;
    last_name: string;
    expires_at: string;
    created_at: string;
    used_at: string | null;
    revoked_at: string | null;
  }[]).map((row) => ({
    id: row.id,
    email: row.email,
    firstName: row.first_name,
    lastName: row.last_name,
    expiresAt: toIso(row.expires_at),
    createdAt: toIso(row.created_at),
    usedAt: row.used_at ? toIso(row.used_at) : null,
    revokedAt: row.revoked_at ? toIso(row.revoked_at) : null,
    permissions: byInvitation.get(row.id) ?? [],
  }));
}

export async function listActivityLogs(limit = 100): Promise<ActivityRecord[]> {
  const safeLimit = Math.min(Math.max(limit, 1), 300);
  const [rows] = await getPool().query(
    `SELECT id, actor_name, actor_email, section, action, target, created_at
       FROM activity_logs
      ORDER BY created_at DESC, id DESC
      LIMIT ?`,
    [safeLimit],
  );
  return (rows as {
    id: number;
    actor_name: string;
    actor_email: string;
    section: string;
    action: string;
    target: string;
    created_at: string;
  }[]).map((row) => ({
    id: Number(row.id),
    actorName: row.actor_name,
    actorEmail: row.actor_email,
    section: row.section,
    action: row.action,
    target: row.target,
    createdAt: toIso(row.created_at),
  }));
}
