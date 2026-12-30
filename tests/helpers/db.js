// Base de datos MySQL efímera para tests: corre las migraciones reales del
// proyecto y siembra un conjunto determinístico de datos, sin tocar la BD local
// de desarrollo ni la de producción.
const fs = require("node:fs");
const path = require("node:path");
const mysql = require("mysql2/promise");

const ROOT = path.resolve(__dirname, "../..");
const TEST_DB = `kaizen_test_${process.pid}`;
const ADMIN_EMAIL = "test@kaizen.com.uy";
const ADMIN_PASSWORD = "TestPassword2026!";

function loadLocalEnv() {
  const file = path.join(ROOT, ".env.local");
  if (!fs.existsSync(file)) return;
  for (const line of fs.readFileSync(file, "utf8").split("\n")) {
    const i = line.indexOf("=");
    if (i > 0) {
      const key = line.slice(0, i).trim();
      if (!(key in process.env)) process.env[key] = line.slice(i + 1).trim();
    }
  }
}

function rawConfig(extra = {}) {
  return {
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD ?? "",
    charset: "utf8mb4",
    timezone: "Z",
    dateStrings: true,
    ...extra,
  };
}

async function createTestDatabase() {
  loadLocalEnv();
  const conn = await mysql.createConnection(rawConfig());
  try {
    await conn.query(`DROP DATABASE IF EXISTS \`${TEST_DB}\``);
    await conn.query(
      `CREATE DATABASE \`${TEST_DB}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`,
    );
  } finally {
    await conn.end();
  }

  process.env.DB_NAME = TEST_DB;
  process.env.ADMIN_EMAIL = ADMIN_EMAIL;
  process.env.ADMIN_PASSWORD = ADMIN_PASSWORD;

  const { migrate } = require(path.join(ROOT, "db/migrate"));
  await migrate({ log: () => {} });

  // El seed inicial marca al Super Admin con must_change_password = 1; en la
  // BD de test simulamos un admin que ya completó ese paso para poder abrir
  // todas las rutas del panel.
  const adminConn = await getConnection();
  try {
    await adminConn.query("UPDATE users SET must_change_password = 0");
  } finally {
    await adminConn.end();
  }

  await seedFixtures();
  return TEST_DB;
}

async function getConnection() {
  return mysql.createConnection(rawConfig({ database: TEST_DB, multipleStatements: true }));
}

async function dropTestDatabase() {
  const conn = await mysql.createConnection(rawConfig());
  try {
    await conn.query(`DROP DATABASE IF EXISTS \`${TEST_DB}\``);
  } finally {
    await conn.end();
  }
}

const TABLES = [
  "hero_support_images",
  "hero",
  "team_members",
  "brands",
  "team_gallery",
  "posts",
  "faqs",
  "service_audiences",
  "services",
  "service_categories",
  "site_settings",
  "leads",
];

async function seedFixtures() {
  const conn = await getConnection();
  try {
    await conn.query("SET FOREIGN_KEY_CHECKS = 0");
    for (const table of TABLES) await conn.query(`DELETE FROM \`${table}\``);
    await conn.query("SET FOREIGN_KEY_CHECKS = 1");

    await conn.query(
      "INSERT INTO hero (id, background_image, background_alt) VALUES (1, '/images/test-hero.webp', 'Hero de prueba')",
    );
    await conn.query(
      "INSERT INTO hero_support_images (id, image, alt, sort_order) VALUES ('support-1', '/images/support-1.webp', 'Apoyo 1', 1)",
    );
    await conn.query(
      `INSERT INTO team_members (id, name, role, photo, description, linkedin, sort_order, show_in_hero) VALUES
        ('team-1', 'Ana Test', 'Directora', '/images/ana.webp', 'Descripción Ana', '', 1, 1),
        ('team-2', 'Beto Test', 'Técnico', '/images/beto.webp', 'Descripción Beto', '', 2, 0)`,
    );
    await conn.query(
      `INSERT INTO brands (id, name, logo, sort_order) VALUES
        ('brand-a', 'Marca A', '/images/marca-a.webp', 2),
        ('brand-b', 'Marca B', '/images/marca-b.webp', 1)`,
    );
    await conn.query(
      "INSERT INTO team_gallery (id, image, alt, sort_order) VALUES ('gallery-1', '/images/gallery-1.webp', 'Galería 1', 1)",
    );
    await conn.query(
      `INSERT INTO posts (id, slug, title, tag, excerpt, content, cover_image, cover_alt, published, published_at, created_at, updated_at) VALUES
        ('post-1', 'post-publicado', 'Post Publicado', 'Calidad', 'Extracto 1', '<p>Contenido 1</p>', '/images/post-1.webp', 'Post 1', 1, '2026-01-02 00:00:00.000', '2026-01-02 00:00:00.000', '2026-01-02 00:00:00.000'),
        ('post-2', 'post-borrador', 'Post Borrador', 'Inocuidad', 'Extracto 2', '<p>Contenido 2</p>', '/images/post-2.webp', 'Post 2', 0, '2026-01-01 00:00:00.000', '2026-01-01 00:00:00.000', '2026-01-01 00:00:00.000')`,
    );
    await conn.query(
      `INSERT INTO service_categories (id, name, sort_order) VALUES
        ('cat-1', 'Habilitaciones', 1),
        ('cat-2', 'Registros', 2)`,
    );
    await conn.query(
      `INSERT INTO services
        (id, slug, category, title, short_description, description, intro, content, highlights,
         related_service_id, image, image_alt, icon, labels, keywords, cta_label, cta_href,
         featured, visible, seo_title, seo_description, sort_order)
       VALUES
        ('svc-1', 'servicio-uno', 'Habilitaciones', 'Servicio Uno', 'Corto 1', 'Descripción 1', '', '', '[]',
         NULL, '/images/svc-1.webp', 'Servicio Uno', 'flask', '[]', '', 'Consultar', '#contacto',
         1, 1, 'Servicio Uno | Kaizen', 'SEO uno', 1),
        ('svc-2', 'servicio-dos', 'Registros', 'Servicio Dos', 'Corto 2', 'Descripción 2', '', '', '[]',
         NULL, '/images/svc-2.webp', 'Servicio Dos', 'flask', '[]', '', 'Consultar', '#contacto',
         0, 0, 'Servicio Dos | Kaizen', 'SEO dos', 2)`,
    );
    await conn.query(
      `INSERT INTO service_audiences (service_id, audience) VALUES
        ('svc-1', 'elaboradores'),
        ('svc-2', 'elaboradores'),
        ('svc-2', 'importadores')`,
    );
    await conn.query(
      `INSERT INTO faqs (id, service_id, category, question, answer, sort_order) VALUES
        ('faq-1', 'svc-1', 'Trámites', 'Pregunta 1', 'Respuesta 1', 1),
        ('faq-2', 'svc-1', 'Trámites', 'Pregunta 2', 'Respuesta 2', 2),
        ('faq-3', NULL, 'Consultas generales', 'Pregunta global 1', 'Respuesta global 1', 1),
        ('faq-4', NULL, 'Otros', 'Pregunta global 2', 'Respuesta global 2', 2)`,
    );
    await conn.query(
      `INSERT INTO site_settings (setting_key, setting_value) VALUES
        ('contact_email', 'contacto@kaizen.com.uy'),
        ('whatsapp_number', '59899082776'),
        ('home_seo_title', 'Home de prueba | Kaizen')`,
    );
    await conn.query(
      `INSERT INTO leads (id, name, email, phone, company, service, message, status, created_at) VALUES
        ('lead-1', 'Nuevo Uno', 'uno@ejemplo.com', '', '', 'Servicio Uno', 'Mensaje 1', 'new', '2026-01-03 10:00:00.000'),
        ('lead-2', 'Nuevo Dos', 'dos@ejemplo.com', '', '', '', 'Mensaje 2', 'new', '2026-01-02 10:00:00.000'),
        ('lead-3', 'Leído Tres', 'tres@ejemplo.com', '', '', '', 'Mensaje 3', 'read', '2026-01-01 10:00:00.000')`,
    );
  } finally {
    await conn.end();
  }
}

module.exports = {
  TEST_DB,
  ADMIN_EMAIL,
  ADMIN_PASSWORD,
  loadLocalEnv,
  createTestDatabase,
  getConnection,
  dropTestDatabase,
};
