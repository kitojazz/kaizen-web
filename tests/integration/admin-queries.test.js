const { before, after, describe, it } = require("node:test");
const assert = require("node:assert/strict");
const { setupTestApp } = require("../helpers/harness");

describe("lecturas acotadas del panel: valores y formas de datos (patrón A)", () => {
  let app;

  before(async () => {
    app = await setupTestApp();
  });

  after(async () => {
    if (app) await app.teardown();
  });

  it("dashboard muestra los conteos exactos de las fixtures y los leads recientes", async () => {
    const { body } = await app.request("/admin");
    const text = app.textOf(body);
    for (const expected of [
      "2 Integrantes",
      "2 Marcas",
      "1 Fotos de galería",
      "2 Artículos",
      "1 publicados",
      "2 Servicios",
      "2 Categorías",
      "2 Mensajes nuevos",
      "3 recibidos en total",
      "Nuevo Uno",
      "Nuevo Dos",
      "Leído Tres",
    ]) {
      assert.ok(text.includes(expected), `Falta "${expected}" en el dashboard`);
    }
  });

  it("marcas, equipo, galería y blog devuelven los datos ordenados esperados", async () => {
    const brands = app.textOf((await app.request("/admin/marcas")).body);
    assert.ok(brands.includes("Marca B"), "Falta Marca B");
    assert.ok(brands.includes("Marca A"), "Falta Marca A");
    assert.ok(brands.indexOf("Marca B") < brands.indexOf("Marca A"), "Marcas desordenadas");

    const team = app.textOf((await app.request("/admin/equipo")).body);
    assert.ok(team.includes("Ana Test") && team.includes("Beto Test"));

    const gallery = app.textOf((await app.request("/admin/galeria")).body);
    assert.ok(gallery.includes("Galería 1"));

    const posts = app.textOf((await app.request("/admin/blog")).body);
    assert.ok(posts.includes("Post Publicado") && posts.includes("Post Borrador"));
  });

  it("mensajes calcula no leídos y total a partir de leads", async () => {
    const text = app.textOf((await app.request("/admin/mensajes")).body);
    assert.ok(text.includes("2 sin leer · 3 en total"), "Contador de leads incorrecto");
    assert.ok(text.includes("uno@ejemplo.com") && text.includes("tres@ejemplo.com"));
  });

  it("faqs del sitio y del servicio no se mezclan", async () => {
    const site = app.textOf((await app.request("/admin/sitio")).body);
    assert.ok(site.includes("Pregunta global 1") && site.includes("Pregunta global 2"));
    assert.ok(!site.includes("Pregunta 1"), "El sitio no debe listar FAQs de servicios");
    assert.ok(site.includes("contacto@kaizen.com.uy"));

    const detail = app.textOf((await app.request("/admin/servicios/svc-1")).body);
    assert.ok(detail.includes("Pregunta 1") && detail.includes("Pregunta 2"));
    assert.ok(!detail.includes("Pregunta global 1"), "El detalle no debe listar FAQs globales");
  });

  it("listado de FAQs y categorías muestran sus relaciones correctas", async () => {
    const faqs = app.textOf((await app.request("/admin/faqs")).body);
    assert.ok(faqs.includes("Servicio: Servicio Uno"));
    assert.ok(faqs.includes("Pregunta global 2"));

    const categories = app.textOf((await app.request("/admin/categorias")).body);
    assert.ok(categories.includes("Habilitaciones") && categories.includes("Registros"));
  });

  it("servicios y hero reciben solo los datos de su pantalla", async () => {
    const services = app.textOf((await app.request("/admin/servicios")).body);
    assert.ok(services.includes("Servicio Uno") && services.includes("Servicio Dos"));

    const hero = app.textOf((await app.request("/admin/hero")).body);
    assert.ok(hero.includes("/images/test-hero.webp"));
    assert.ok(hero.includes("Ana Test") && hero.includes("Beto Test"));
  });

  it("las páginas públicas siguen funcionando sin regresiones", async () => {
    for (const urlPath of ["/", "/servicios", "/blog", "/preguntas-frecuentes"]) {
      const res = await app.request(urlPath);
      assert.equal(res.status, 200, `HTTP inesperado en ${urlPath}`);
      assert.doesNotMatch(res.body, /ER_[A-Z_]+|TypeError:|Application error/);
    }
    const home = app.textOf((await app.request("/")).body);
    assert.ok(home.includes("Servicio Uno"));
    assert.ok(home.includes("1 servicios principales"));
    assert.ok(!home.includes("Corto 2"), "El catálogo público no debe mostrar servicios invisibles");
  });
});
