const { randomUUID } = require("node:crypto");
const bcrypt = require("bcryptjs");
const { permissions } = require("./permissions-catalog");

function usernameFromEmail(email) {
  const local = email.split("@")[0] || "admin";
  return local.toLowerCase().replace(/[^a-z0-9._-]/g, "").slice(0, 40) || "admin";
}

async function seedUsers(connection, { log = console.log } = {}) {
  await connection.query(
    `INSERT IGNORE INTO roles (role_key, name, description) VALUES
      ('super_admin', 'Super Admin', 'Acceso completo y gestión de usuarios, roles y seguridad.'),
      ('employee', 'Empleado', 'Acceso limitado a los permisos asignados individualmente.')`,
  );

  for (const permission of permissions) {
    await connection.query(
      `INSERT IGNORE INTO permissions (permission_key, module_key, action, label)
       VALUES (?, ?, ?, ?)`,
      [
        permission.key,
        permission.module,
        permission.action,
        `${permission.module}.${permission.action}`,
      ],
    );
  }

  const [[existingSuper]] = await connection.query(
    "SELECT id FROM users WHERE role_key = 'super_admin' LIMIT 1",
  );
  if (existingSuper) return;

  const email = (process.env.ADMIN_EMAIL ?? "").trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD ?? "";
  if (!email || !password) {
    throw new Error(
      "No existe un Super Admin y faltan ADMIN_EMAIL/ADMIN_PASSWORD para crearlo.",
    );
  }
  const hash = await bcrypt.hash(password, 12);
  const [[sameEmail]] = await connection.query(
    "SELECT id, password_hash FROM users WHERE email = ? OR username = ? LIMIT 1",
    [email, usernameFromEmail(email)],
  );

  if (sameEmail) {
    await connection.query(
      `UPDATE users
       SET role_key = 'super_admin',
           is_active = 1,
           password_hash = COALESCE(password_hash, ?)
       WHERE id = ?`,
      [hash, sameEmail.id],
    );
    log(`[db] administrador existente promovido a Super Admin (${email})`);
    return;
  }

  let username = usernameFromEmail(email);
  const [[taken]] = await connection.query(
    "SELECT id FROM users WHERE username = ? LIMIT 1",
    [username],
  );
  if (taken) username = `${username}-${randomUUID().slice(0, 6)}`;

  await connection.query(
    `INSERT INTO users
      (id, first_name, last_name, username, email, password_hash, role_key,
       is_active, must_change_password, created_at, updated_at)
     VALUES (?, 'Administrador', 'Kaizen', ?, ?, ?, 'super_admin', 1, 1, UTC_TIMESTAMP(3), UTC_TIMESTAMP(3))`,
    [randomUUID(), username, email, hash],
  );
  log(`[db] Super Admin inicial creado (${email})`);
}

module.exports = { seedUsers };
