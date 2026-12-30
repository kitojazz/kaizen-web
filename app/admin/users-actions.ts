"use server";

import { randomUUID } from "node:crypto";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import {
  assertSuperAdmin,
  clientIp,
  endSession,
  getSession,
  requireAdmin,
  startSession,
} from "@/lib/auth";
import { logActivity } from "@/lib/activity";
import { getPool } from "@/lib/db";
import { sendAuthEmail } from "@/lib/mailer";
import {
  hashPassword,
  verifyPassword,
  validatePasswordStrength,
} from "@/lib/password";
import {
  isValidPermission,
  type PermissionKey,
} from "@/lib/permissions";
import { generateToken, hashToken } from "@/lib/tokens";
import {
  isValidEmail,
  isValidUsername,
  normalizeEmail,
  normalizeUsername,
  parsePermissionKeys,
} from "@/lib/users";
import { rateLimit, resetRateLimit } from "@/lib/rate-limit";

type NoticeKind = "success" | "error";

export type ActionFormState = { message: string } | null;
export type CreateUserFormState = ActionFormState;
export type UpdateUserFormState = ActionFormState;

function text(data: FormData, key: string) {
  return String(data.get(key) ?? "").trim();
}

function redirectWith(
  path: string,
  kind: NoticeKind,
  message: string,
  extra = "",
): never {
  redirect(`${path}?notice=${kind}&message=${encodeURIComponent(message)}${extra}`);
}

function rethrowRedirect(error: unknown) {
  if (
    error &&
    typeof error === "object" &&
    "digest" in error &&
    String((error as { digest?: unknown }).digest ?? "").startsWith("NEXT_REDIRECT")
  ) {
    throw error;
  }
}

function baseUrl() {
  const requestHeaders = headers();
  const proto = requestHeaders.get("x-forwarded-proto") || "http";
  const host = requestHeaders.get("host") || "localhost:3200";
  return `${proto}://${host}`;
}

function permissionsFromForm(data: FormData): PermissionKey[] {
  return parsePermissionKeys(
    data.getAll("permissions").map((value) => String(value)),
  );
}

function validatePersonalData(input: {
  firstName: string;
  lastName: string;
  email: string;
  username?: string;
}) {
  if (!input.firstName || input.firstName.length > 120) {
    throw new Error("Completá un nombre válido.");
  }
  if (input.lastName.length > 120) {
    throw new Error("El apellido es demasiado largo.");
  }
  if (!isValidEmail(input.email)) {
    throw new Error("Ingresá un correo electrónico válido.");
  }
  if (input.username !== undefined && !isValidUsername(input.username)) {
    throw new Error(
      "El nombre de usuario debe tener entre 3 y 40 caracteres: letras, números, punto, guion o guion bajo.",
    );
  }
}

async function assertUniqueUserFields(
  email: string,
  username?: string,
  exceptId?: string,
) {
  const [rows] = await getPool().query(
    "SELECT id, email, username FROM users WHERE LOWER(email) = ? OR LOWER(username) = ? LIMIT 5",
    [email, username ?? ""],
  );
  for (const row of rows as { id: string; email: string; username: string }[]) {
    if (exceptId && row.id === exceptId) continue;
    if (normalizeEmail(row.email) === email) {
      throw new Error("Ya existe una cuenta con ese correo electrónico.");
    }
    if (username && normalizeUsername(row.username) === username) {
      throw new Error("Ese nombre de usuario ya está en uso.");
    }
  }
}

export async function createUserAction(
  _prevState: CreateUserFormState,
  data: FormData,
): Promise<CreateUserFormState> {
  const session = await assertSuperAdmin();
  const mode = text(data, "mode") === "invite" ? "invite" : "direct";
  const firstName = text(data, "firstName");
  const lastName = text(data, "lastName");
  const email = normalizeEmail(text(data, "email"));
  const username = normalizeUsername(text(data, "username"));
  const password = String(data.get("password") ?? "");
  const confirmPassword = String(data.get("confirmPassword") ?? "");
  const isActive = data.get("isActive") !== "off";
  const permissions = permissionsFromForm(data);

  try {
    validatePersonalData({ firstName, lastName, email, username: mode === "direct" ? username : undefined });
    await assertUniqueUserFields(email, mode === "direct" ? username : undefined);
    if (mode === "invite") {
      const [pending] = await getPool().query(
        `SELECT id FROM invitations
          WHERE LOWER(email) = ? AND used_at IS NULL AND revoked_at IS NULL
            AND expires_at > UTC_TIMESTAMP(3)
          LIMIT 1`,
        [email],
      );
      if ((pending as { id: string }[]).length > 0) {
        throw new Error("Ya existe una invitación vigente para ese correo.");
      }
    }

    let passwordHash: string | null = null;
    if (mode === "direct") {
      if (password !== confirmPassword) {
        throw new Error("Las contraseñas no coinciden.");
      }
      const strengthError = validatePasswordStrength(password);
      if (strengthError) throw new Error(strengthError);
      passwordHash = await hashPassword(password);
    }

    const connection = await getPool().getConnection();
    let inviteToken = "";
    try {
      await connection.beginTransaction();
      if (mode === "direct") {
        const userId = randomUUID();
        await connection.query(
          `INSERT INTO users
            (id, first_name, last_name, username, email, password_hash, role_key,
             is_active, must_change_password, created_by, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, 'employee', ?, ?, ?, UTC_TIMESTAMP(3), UTC_TIMESTAMP(3))`,
          [
            userId,
            firstName,
            lastName || "",
            username,
            email,
            passwordHash,
            isActive ? 1 : 0,
            1,
            session.id,
          ],
        );

        for (const permission of permissions) {
          await connection.query(
            "INSERT INTO user_permissions (user_id, permission_key) VALUES (?, ?)",
            [userId, permission],
          );
        }
      } else {
        inviteToken = generateToken();
        const invitationId = randomUUID();
        const expiresAt = new Date(Date.now() + 72 * 60 * 60 * 1000);
        await connection.query(
          `INSERT INTO invitations
            (id, token_hash, email, first_name, last_name, created_by, expires_at, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, UTC_TIMESTAMP(3))`,
          [
            invitationId,
            hashToken(inviteToken),
            email,
            firstName,
            lastName || "",
            session.id,
            expiresAt,
          ],
        );

        for (const permission of permissions) {
          await connection.query(
            "INSERT INTO invitation_permissions (invitation_id, permission_key) VALUES (?, ?)",
            [invitationId, permission],
          );
        }
      }

      await connection.commit();
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }

    await logActivity({
      actorId: session.id,
      actorName: session.fullName,
      actorEmail: session.email,
      section: "usuarios",
      action: mode === "invite" ? "invitation_created" : "user_created",
      target: email,
    });

    if (mode === "invite") {
      const link = `${baseUrl()}/admin/invitacion/${inviteToken}`;
      const mail = await sendAuthEmail({
        to: email,
        subject: "Invitación al panel de administración | Kaizen",
        text: `Hola ${firstName},\n\nEl administrador de Kaizen te invitó a crear tu acceso al panel.\n\nCompletá tu registro en este enlace (válido por 72 horas, de un solo uso):\n${link}\n\nSi no esperabas esta invitación, ignorá este mensaje.`,
      });
      redirectWith(
        "/admin/usuarios",
        "success",
        mail.sent
          ? "Invitación creada y enviada por correo."
          : "Invitación creada. Copiá el enlace privado para enviárselo al empleado.",
        `&inviteLink=${encodeURIComponent(link)}`,
      );
    }

    redirectWith(
      "/admin/usuarios",
      "success",
      "Usuario creado. Deberá establecer su propia contraseña al ingresar por primera vez.",
    );
  } catch (caught) {
    rethrowRedirect(caught);
    return {
      message: caught instanceof Error ? caught.message : "No se pudo crear el usuario.",
    };
  }
}

export async function updateUserAction(
  _prevState: UpdateUserFormState,
  data: FormData,
): Promise<UpdateUserFormState> {
  const session = await assertSuperAdmin();
  const id = text(data, "id");
  const firstName = text(data, "firstName");
  const lastName = text(data, "lastName");
  const email = normalizeEmail(text(data, "email"));
  const username = normalizeUsername(text(data, "username"));
  const permissions = permissionsFromForm(data);

  try {
    const [rows] = await getPool().query(
      "SELECT id, role_key, email, username FROM users WHERE id = ? LIMIT 1",
      [id],
    );
    const target = (rows as { id: string; role_key: string; email: string; username: string }[])[0];
    if (!target) throw new Error("El usuario ya no existe.");
    if (target.role_key === "super_admin" && id !== session.id) {
      throw new Error("No se puede modificar la cuenta de otro Super Admin.");
    }
    validatePersonalData({ firstName, lastName, email, username });
    await assertUniqueUserFields(email, username, id);

    const connection = await getPool().getConnection();
    try {
      await connection.beginTransaction();
      await connection.query(
        `UPDATE users
            SET first_name = ?, last_name = ?, email = ?, username = ?, updated_at = UTC_TIMESTAMP(3)
          WHERE id = ?`,
        [firstName, lastName || "", email, username, id],
      );
      if (target.role_key !== "super_admin") {
        await connection.query("DELETE FROM user_permissions WHERE user_id = ?", [id]);
        for (const permission of permissions) {
          await connection.query(
            "INSERT INTO user_permissions (user_id, permission_key) VALUES (?, ?)",
            [id, permission],
          );
        }
      }
      await connection.commit();
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }

    await logActivity({
      actorId: session.id,
      actorName: session.fullName,
      actorEmail: session.email,
      section: "usuarios",
      action: "permissions_updated",
      target: email,
    });
    redirectWith(
      "/admin/usuarios",
      "success",
      target.role_key === "super_admin"
        ? "Datos del Super Admin actualizados."
        : "Usuario y permisos actualizados. Los cambios ya están activos.",
    );
  } catch (caught) {
    rethrowRedirect(caught);
    return {
      message: caught instanceof Error ? caught.message : "No se pudo actualizar el usuario.",
    };
  }
}

export async function toggleUserActiveAction(data: FormData) {
  const session = await assertSuperAdmin();
  const id = text(data, "id");
  const activate = text(data, "activate") === "1";

  try {
    const [rows] = await getPool().query(
      "SELECT id, role_key, email FROM users WHERE id = ? LIMIT 1",
      [id],
    );
    const target = (rows as { id: string; role_key: string; email: string }[])[0];
    if (!target) throw new Error("El usuario ya no existe.");
    if (target.role_key === "super_admin") {
      throw new Error("La cuenta Super Admin no se puede desactivar.");
    }

    const connection = await getPool().getConnection();
    try {
      await connection.beginTransaction();
      await connection.query(
        "UPDATE users SET is_active = ?, updated_at = UTC_TIMESTAMP(3) WHERE id = ?",
        [activate ? 1 : 0, id],
      );
      if (!activate) {
        await connection.query(
          "UPDATE user_sessions SET revoked_at = UTC_TIMESTAMP(3) WHERE user_id = ? AND revoked_at IS NULL",
          [id],
        );
      }
      await connection.commit();
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }

    await logActivity({
      actorId: session.id,
      actorName: session.fullName,
      actorEmail: session.email,
      section: "usuarios",
      action: activate ? "activate" : "deactivate",
      target: target.email,
    });
    redirectWith(
      "/admin/usuarios",
      "success",
      activate ? "Cuenta activada." : "Cuenta desactivada y sesiones revocadas.",
    );
  } catch (caught) {
    rethrowRedirect(caught);
    redirectWith(
      "/admin/usuarios",
      "error",
      caught instanceof Error ? caught.message : "No se pudo cambiar el estado.",
    );
  }
}

export async function resetUserPasswordAction(data: FormData) {
  const session = await assertSuperAdmin();
  const id = text(data, "id");

  try {
    const [rows] = await getPool().query(
      "SELECT id, email, first_name FROM users WHERE id = ? LIMIT 1",
      [id],
    );
    const target = (rows as { id: string; email: string; first_name: string }[])[0];
    if (!target) throw new Error("El usuario ya no existe.");

    const token = generateToken();
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000);
    await getPool().query(
      `INSERT INTO password_resets
        (id, user_id, token_hash, created_by, expires_at, created_at)
       VALUES (?, ?, ?, ?, ?, UTC_TIMESTAMP(3))`,
      [randomUUID(), target.id, hashToken(token), session.id, expiresAt],
    );

    const link = `${baseUrl()}/admin/recuperar/${token}`;
    const mail = await sendAuthEmail({
      to: target.email,
      subject: "Restablecé tu contraseña | Kaizen",
      text: `Hola ${target.first_name},\n\nEl administrador de Kaizen generó un enlace para restablecer tu contraseña (válido por 1 hora, de un solo uso):\n${link}\n\nSi no solicitaste este cambio, avisá al administrador.`,
    });

    await logActivity({
      actorId: session.id,
      actorName: session.fullName,
      actorEmail: session.email,
      section: "usuarios",
      action: "password_reset_link",
      target: target.email,
    });
    redirectWith(
      "/admin/usuarios",
      "success",
      mail.sent
        ? "Enlace de restablecimiento enviado por correo."
        : "Enlace de restablecimiento generado. Copialo y enviásolo de forma privada.",
      `&resetLink=${encodeURIComponent(link)}`,
    );
  } catch (caught) {
    rethrowRedirect(caught);
    redirectWith(
      "/admin/usuarios",
      "error",
      caught instanceof Error ? caught.message : "No se pudo generar el enlace.",
    );
  }
}

export async function revokeUserSessionsAction(data: FormData) {
  const session = await assertSuperAdmin();
  const id = text(data, "id");
  const sessionId = text(data, "sessionId");

  const [rows] = await getPool().query("SELECT email FROM users WHERE id = ? LIMIT 1", [id]);
  const target = (rows as { email: string }[])[0];
  if (!target) redirectWith("/admin/usuarios", "error", "El usuario ya no existe.");

  if (sessionId) {
    await getPool().query(
      "UPDATE user_sessions SET revoked_at = UTC_TIMESTAMP(3) WHERE id = ? AND user_id = ? AND revoked_at IS NULL",
      [sessionId, id],
    );
  } else {
    await getPool().query(
      "UPDATE user_sessions SET revoked_at = UTC_TIMESTAMP(3) WHERE user_id = ? AND revoked_at IS NULL",
      [id],
    );
  }

  await logActivity({
    actorId: session.id,
    actorName: session.fullName,
    actorEmail: session.email,
    section: "seguridad",
    action: "sessions_revoked",
    target: target.email,
  });
  redirectWith("/admin/usuarios", "success", "Sesión(es) revocada(s).");
}

export async function revokeInvitationAction(data: FormData) {
  const session = await assertSuperAdmin();
  const id = text(data, "id");
  const [rows] = await getPool().query("SELECT email FROM invitations WHERE id = ? LIMIT 1", [id]);
  const target = (rows as { email: string }[])[0];
  if (target) {
    await getPool().query(
      "UPDATE invitations SET revoked_at = UTC_TIMESTAMP(3) WHERE id = ? AND revoked_at IS NULL",
      [id],
    );
    await logActivity({
      actorId: session.id,
      actorName: session.fullName,
      actorEmail: session.email,
      section: "usuarios",
      action: "invitation_revoked",
      target: target.email,
    });
  }
  redirectWith("/admin/usuarios", "success", "Invitación revocada.");
}

export async function regenerateInvitationAction(data: FormData) {
  const session = await assertSuperAdmin();
  const id = text(data, "id");

  try {
    const [rows] = await getPool().query(
      `SELECT id, email, first_name, last_name, used_at, revoked_at, expires_at
         FROM invitations WHERE id = ? LIMIT 1`,
      [id],
    );
    const invitation = (rows as {
      id: string;
      email: string;
      first_name: string;
      last_name: string;
      used_at: string | null;
      revoked_at: string | null;
      expires_at: string;
    }[])[0];
    if (!invitation || invitation.used_at || invitation.revoked_at) {
      throw new Error("La invitación ya no está vigente.");
    }
    const [grants] = await getPool().query(
      "SELECT permission_key FROM invitation_permissions WHERE invitation_id = ?",
      [id],
    );
    const permissions = (grants as { permission_key: string }[]).map((g) => g.permission_key);
    const token = generateToken();
    const expiresAt = new Date(Date.now() + 72 * 60 * 60 * 1000);

    const connection = await getPool().getConnection();
    try {
      await connection.beginTransaction();
      await connection.query(
        "UPDATE invitations SET revoked_at = UTC_TIMESTAMP(3) WHERE id = ?",
        [id],
      );
      await connection.query(
        `INSERT INTO invitations
          (id, token_hash, email, first_name, last_name, created_by, expires_at, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, UTC_TIMESTAMP(3))`,
        [randomUUID(), hashToken(token), invitation.email, invitation.first_name, invitation.last_name, session.id, expiresAt],
      );
      const [createdRows] = await connection.query(
        "SELECT id FROM invitations WHERE token_hash = ? LIMIT 1",
        [hashToken(token)],
      );
      const created = (createdRows as { id: string }[])[0];
      for (const permission of permissions) {
        if (isValidPermission(permission)) {
          await connection.query(
            "INSERT INTO invitation_permissions (invitation_id, permission_key) VALUES (?, ?)",
            [created.id, permission],
          );
        }
      }
      await connection.commit();
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }

    const link = `${baseUrl()}/admin/invitacion/${token}`;
    const mail = await sendAuthEmail({
      to: invitation.email,
      subject: "Nuevo enlace de invitación | Kaizen",
      text: `Hola ${invitation.first_name},\n\nGeneramos un nuevo enlace de registro (válido por 72 horas, de un solo uso):\n${link}`,
    });
    await logActivity({
      actorId: session.id,
      actorName: session.fullName,
      actorEmail: session.email,
      section: "usuarios",
      action: "invitation_regenerated",
      target: invitation.email,
    });
    redirectWith(
      "/admin/usuarios",
      "success",
      mail.sent ? "Invitación regenerada y enviada." : "Invitación regenerada. Copiá el nuevo enlace.",
      `&inviteLink=${encodeURIComponent(link)}`,
    );
  } catch (caught) {
    rethrowRedirect(caught);
    redirectWith(
      "/admin/usuarios",
      "error",
      caught instanceof Error ? caught.message : "No se pudo regenerar la invitación.",
    );
  }
}

export async function acceptInvitationAction(data: FormData) {
  const token = text(data, "token");
  const username = normalizeUsername(text(data, "username"));
  const password = String(data.get("password") ?? "");
  const confirmPassword = String(data.get("confirmPassword") ?? "");
  const key = `invite:${clientIp()}`;
  if (!rateLimit(key, 10, 10 * 60_000).allowed) {
    redirectWith("/admin/login", "error", "Demasiados intentos. Esperá unos minutos.");
  }

  try {
    const [rows] = await getPool().query(
      `SELECT id, email, first_name, last_name
         FROM invitations
        WHERE token_hash = ? AND used_at IS NULL AND revoked_at IS NULL
          AND expires_at > UTC_TIMESTAMP(3)
        LIMIT 1`,
      [hashToken(token)],
    );
    const invitation = (rows as {
      id: string;
      email: string;
      first_name: string;
      last_name: string;
    }[])[0];
    if (!invitation) throw new Error("El enlace de invitación no es válido o venció.");

    if (!isValidUsername(username)) {
      throw new Error("Elegí un nombre de usuario de 3 a 40 caracteres (letras, números, punto, guion o guion bajo).");
    }
    if (password !== confirmPassword) throw new Error("Las contraseñas no coinciden.");
    const strengthError = validatePasswordStrength(password);
    if (strengthError) throw new Error(strengthError);

    await assertUniqueUserFields(invitation.email, username);
    const passwordHash = await hashPassword(password);

    const [grants] = await getPool().query(
      "SELECT permission_key FROM invitation_permissions WHERE invitation_id = ?",
      [invitation.id],
    );
    const permissions = (grants as { permission_key: string }[]).map((g) => g.permission_key);

    const connection = await getPool().getConnection();
    let userId = "";
    try {
      await connection.beginTransaction();
      await connection.query(
        "UPDATE invitations SET used_at = UTC_TIMESTAMP(3) WHERE id = ? AND used_at IS NULL AND revoked_at IS NULL",
        [invitation.id],
      );
      userId = randomUUID();
      await connection.query(
        `INSERT INTO users
          (id, first_name, last_name, username, email, password_hash, role_key,
           is_active, must_change_password, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, 'employee', 1, 0, UTC_TIMESTAMP(3), UTC_TIMESTAMP(3))`,
        [userId, invitation.first_name, invitation.last_name || "", username, invitation.email, passwordHash],
      );
      for (const permission of permissions) {
        if (isValidPermission(permission)) {
          await connection.query(
            "INSERT INTO user_permissions (user_id, permission_key) VALUES (?, ?)",
            [userId, permission],
          );
        }
      }
      await connection.commit();
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }

    resetRateLimit(key);
    await startSession(userId);
    await logActivity({
      actorId: userId,
      actorName: `${invitation.first_name} ${invitation.last_name}`.trim(),
      actorEmail: invitation.email,
      section: "seguridad",
      action: "invitation_accepted",
      target: "",
    });
    redirect("/admin");
  } catch (caught) {
    rethrowRedirect(caught);
    redirectWith(
      `/admin/invitacion/${encodeURIComponent(token)}`,
      "error",
      caught instanceof Error ? caught.message : "No se pudo completar el registro.",
    );
  }
}

export async function requestPasswordResetAction(data: FormData) {
  const identifier = normalizeEmail(text(data, "email"));
  const key = `reset:${clientIp()}`;
  if (!rateLimit(key, 5, 10 * 60_000).allowed) {
    redirectWith("/admin/recuperar", "error", "Demasiados intentos. Esperá unos minutos.");
  }

  if (identifier) {
    const [rows] = await getPool().query(
      "SELECT id, email, first_name, is_active FROM users WHERE LOWER(email) = ? OR LOWER(username) = ? LIMIT 1",
      [identifier, identifier],
    );
    const user = (rows as {
      id: string;
      email: string;
      first_name: string;
      is_active: number;
    }[])[0];

    if (user && user.is_active) {
      const token = generateToken();
      await getPool().query(
        `INSERT INTO password_resets
          (id, user_id, token_hash, expires_at, created_at)
         VALUES (?, ?, ?, ?, UTC_TIMESTAMP(3))`,
        [randomUUID(), user.id, hashToken(token), new Date(Date.now() + 60 * 60 * 1000)],
      );
      const link = `${baseUrl()}/admin/recuperar/${token}`;
      await sendAuthEmail({
        to: user.email,
        subject: "Restablecé tu contraseña | Kaizen",
        text: `Hola ${user.first_name},\n\nUsá este enlace para elegir una nueva contraseña (válido por 1 hora, de un solo uso):\n${link}`,
      });
      await logActivity({
        actorId: user.id,
        actorName: user.first_name,
        actorEmail: user.email,
        section: "seguridad",
        action: "password_reset_requested",
        target: "",
      });
    }
  }

  redirectWith(
    "/admin/recuperar",
    "success",
    "Si la cuenta existe y está activa, se generó un enlace de recuperación con instrucciones.",
  );
}

export async function completePasswordResetAction(data: FormData) {
  const token = text(data, "token");
  const password = String(data.get("password") ?? "");
  const confirmPassword = String(data.get("confirmPassword") ?? "");

  try {
    const [rows] = await getPool().query(
      `SELECT r.id AS reset_id, r.user_id, u.email, u.first_name
         FROM password_resets r
         JOIN users u ON u.id = r.user_id
        WHERE r.token_hash = ? AND r.used_at IS NULL AND r.revoked_at IS NULL
          AND r.expires_at > UTC_TIMESTAMP(3) AND u.is_active = 1
        LIMIT 1`,
      [hashToken(token)],
    );
    const reset = (rows as {
      reset_id: string;
      user_id: string;
      email: string;
      first_name: string;
    }[])[0];
    if (!reset) throw new Error("El enlace de recuperación no es válido o venció.");
    if (password !== confirmPassword) throw new Error("Las contraseñas no coinciden.");
    const strengthError = validatePasswordStrength(password);
    if (strengthError) throw new Error(strengthError);

    const passwordHash = await hashPassword(password);
    const connection = await getPool().getConnection();
    try {
      await connection.beginTransaction();
      await connection.query(
        "UPDATE password_resets SET used_at = UTC_TIMESTAMP(3) WHERE id = ? AND used_at IS NULL",
        [reset.reset_id],
      );
      await connection.query(
        `UPDATE users
            SET password_hash = ?, must_change_password = 0,
                failed_login_attempts = 0, locked_until = NULL, updated_at = UTC_TIMESTAMP(3)
          WHERE id = ?`,
        [passwordHash, reset.user_id],
      );
      await connection.query(
        "UPDATE user_sessions SET revoked_at = UTC_TIMESTAMP(3) WHERE user_id = ? AND revoked_at IS NULL",
        [reset.user_id],
      );
      await connection.commit();
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }

    await logActivity({
      actorId: reset.user_id,
      actorName: reset.first_name,
      actorEmail: reset.email,
      section: "seguridad",
      action: "password_reset_completed",
      target: "",
    });
    await startSession(reset.user_id);
    redirect("/admin");
  } catch (caught) {
    rethrowRedirect(caught);
    redirectWith(
      `/admin/recuperar/${encodeURIComponent(token)}`,
      "error",
      caught instanceof Error ? caught.message : "No se pudo actualizar la contraseña.",
    );
  }
}

export async function updateProfileAction(data: FormData) {
  const session = await requireAdmin({ allowPendingPassword: true });
  const firstName = text(data, "firstName");
  const lastName = text(data, "lastName");
  const email = normalizeEmail(text(data, "email"));
  const username = normalizeUsername(text(data, "username"));
  const currentPassword = String(data.get("currentPassword") ?? "");
  const newPassword = String(data.get("newPassword") ?? "");
  const confirmPassword = String(data.get("confirmPassword") ?? "");
  const wantsPasswordChange = newPassword.length > 0 || confirmPassword.length > 0;

  try {
    validatePersonalData({ firstName, lastName, email, username });
    await assertUniqueUserFields(email, username, session.id);

    const [rows] = await getPool().query(
      "SELECT password_hash, email, username FROM users WHERE id = ? LIMIT 1",
      [session.id],
    );
    const current = (rows as {
      password_hash: string | null;
      email: string;
      username: string;
    }[])[0];
    if (!current) throw new Error("Tu cuenta ya no existe.");

    const identityChanged =
      email !== normalizeEmail(current.email) || username !== normalizeUsername(current.username);

    if (wantsPasswordChange || identityChanged || session.mustChangePassword) {
      const ok = await verifyPassword(currentPassword, current.password_hash);
      if (!ok) throw new Error("Ingresá tu contraseña actual para confirmar los cambios.");
    }

    if (session.mustChangePassword && !wantsPasswordChange) {
      throw new Error("Debés elegir una nueva contraseña para acceder al panel.");
    }

    let newHash: string | null = null;
    if (wantsPasswordChange) {
      if (newPassword !== confirmPassword) throw new Error("Las nuevas contraseñas no coinciden.");
      const strengthError = validatePasswordStrength(newPassword);
      if (strengthError) throw new Error(strengthError);
      newHash = await hashPassword(newPassword);
    }

    await getPool().query(
      `UPDATE users
          SET first_name = ?, last_name = ?, email = ?, username = ?,
              password_hash = COALESCE(?, password_hash),
              must_change_password = ?, updated_at = UTC_TIMESTAMP(3)
        WHERE id = ?`,
      [
        firstName,
        lastName || "",
        email,
        username,
        newHash,
        wantsPasswordChange ? 0 : session.mustChangePassword ? 1 : 0,
        session.id,
      ],
    );

    await logActivity({
      actorId: session.id,
      actorName: `${firstName} ${lastName}`.trim(),
      actorEmail: email,
      section: "seguridad",
      action: wantsPasswordChange ? "password_changed" : "profile_updated",
      target: "",
    });
    redirectWith("/admin/perfil", "success", "Tus datos se actualizaron correctamente.");
  } catch (caught) {
    rethrowRedirect(caught);
    redirectWith(
      "/admin/perfil",
      "error",
      caught instanceof Error ? caught.message : "No se pudieron guardar los cambios.",
    );
  }
}
