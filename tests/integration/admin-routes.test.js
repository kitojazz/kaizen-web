const { before, after, describe, it } = require("node:test");
const assert = require("node:assert/strict");
const { setupTestApp } = require("../helpers/harness");
const { getConnection } = require("../helpers/db");

const CONTENT_TABLES = [
  "hero",
  "hero_support_images",
  "team_members",
  "brands",
  "team_gallery",
  "posts",
  "services",
  "service_audiences",
  "service_categories",
  "faqs",
  "site_settings",
  "leads",
];

// Presupuesto máximo de queries SQL por ruta (sesión + badge + lectura propia).
// Antes del patrón A cada ruta hacía ~26 queries (12 del layout + 12 de la página + 2 sesión).
const ROUTES = [
  { path: "/admin", max: 5, allow: ["leads", "team_members", "brands", "team_gallery", "posts", "services", "service_categories"] },
  { path: "/admin/blog", max: 4, allow: ["posts"] },
  { path: "/admin/categorias", max: 5, allow: ["service_categories", "services"] },
  { path: "/admin/equipo", max: 4, allow: ["team_members"] },
  { path: "/admin/faqs", max: 5, allow: ["faqs", "services"] },
  { path: "/admin/galeria", max: 4, allow: ["team_gallery"] },
  { path: "/admin/hero", max: 5, allow: ["hero", "team_members"] },
  { path: "/admin/marcas", max: 4, allow: ["brands"] },
  { path: "/admin/mensajes", max: 4, allow: ["leads"] },
  { path: "/admin/servicios", max: 7, allow: ["services", "service_audiences", "service_categories", "faqs"] },
  { path: "/admin/servicios/svc-1", max: 7, allow: ["services", "service_audiences", "service_categories", "faqs"] },
  { path: "/admin/sitio", max: 5, allow: ["site_settings", "faqs"] },
  { path: "/admin/perfil", max: 8, allow: [] },
  { path: "/admin/usuarios", max: 10, allow: [] },
  { path: "/admin/actividad", max: 10, allow: [] },
];

const ERROR_PATTERN = /ER_[A-Z_]+|TypeError:|Unhandled Runtime Error|Application error|__next_error__|E\{"digest":/;

describe("panel de administración: rutas y presupuesto de queries (patrón A)", () => {
  let app;

  before(async () => {
    app = await setupTestApp();
  });

  after(async () => {
    if (app) await app.teardown();
  });

  it("todas las rutas del panel responden 200 sin errores de runtime ni SQL", async () => {
    const conn = await getConnection();
    const [[user]] = await conn.query("SELECT id FROM users WHERE role_key = 'super_admin' LIMIT 1");
    await conn.end();
    const paths = [...ROUTES.map((r) => r.path), `/admin/usuarios/${user.id}`];
    for (const urlPath of paths) {
      const res = await app.request(urlPath);
      assert.equal(res.status, 200, `HTTP inesperado en ${urlPath}`);
      assert.doesNotMatch(res.body, ERROR_PATTERN, `Error renderizado en ${urlPath}`);
      assert.match(app.textOf(res.body), /Administración/, `Falta el layout del panel en ${urlPath}`);
    }
  });

  for (const { path: urlPath, max, allow } of ROUTES.filter((r) => r.max <= 7)) {
    it(`${urlPath}: ≤ ${max} queries y sin tablas de contenido ajenas`, async () => {
      const { sql } = await app.request(urlPath);
      assert.ok(sql.length <= max, `${urlPath} hizo ${sql.length} queries (máximo ${max}):\n${sql.join("\n")}`);

      // El badge del layout hace COUNT(*) sobre leads; el resto se limita a las tablas permitidas.
      const allowed = new Set([...allow, "leads"]);
      for (const query of sql) {
        for (const table of CONTENT_TABLES) {
          if (allowed.has(table)) continue;
          const touched = new RegExp("\\b(?:FROM|JOIN)\\s+`?" + table + "\\b", "i").test(query);
          assert.equal(touched, false, `${urlPath} consultó la tabla ajena "${table}": ${query}`);
        }
      }
    });
  }

  it("la sesión se consulta una sola vez por request (dedupe layout + página)", async () => {
    const { sql } = await app.request("/admin/marcas");
    const sessionQueries = sql.filter((q) => /FROM\s+user_sessions/i.test(q));
    assert.equal(sessionQueries.length, 1, `Se consultó la sesión ${sessionQueries.length} veces:\n${sql.join("\n")}`);
  });

  it("el badge de mensajes no lee todos los leads, solo cuenta los nuevos", async () => {
    const { sql } = await app.request("/admin/marcas");
    const leadQueries = sql.filter((q) => /\bleads\b/i.test(q));
    assert.equal(leadQueries.length, 1);
    assert.match(leadQueries[0], /COUNT\(\*\).*status = 'new'/i);
  });
});
