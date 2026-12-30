"use server";

import { randomUUID } from "node:crypto";
import { redirect } from "next/navigation";
import {
  assertPermission,
  assertSuperAdmin,
  can,
  clientIp,
  endSession,
  getSession,
  requireAdmin,
  startSession,
  type AdminSession,
} from "@/lib/auth";
import { logActivity } from "@/lib/activity";
import { getPool } from "@/lib/db";
import { hashPassword, verifyPassword } from "@/lib/password";
import { moduleForServiceId, permissionKey, type Action } from "@/lib/permissions";
import {
  COMPANY_AUDIENCES,
  DEFAULT_SETTINGS,
  deleteBrand as removeBrand,
  deleteFaq as removeFaq,
  deleteLead as removeLead,
  deletePost as removePost,
  deleteService as removeService,
  deleteServiceCategory as removeServiceCategory,
  deleteTeamMember as removeTeamMember,
  deleteTeamGalleryImage as removeTeamGalleryImage,
  getContent,
  saveBrand,
  saveFaq,
  savePost,
  saveHero,
  saveService,
  saveServiceCategory,
  saveSettings,
  saveTeamGalleryImage,
  saveTeamMember,
  serviceSlugExists,
  slugExists,
  toggleLead,
} from "@/lib/content";
import { rateLimit, resetRateLimit } from "@/lib/rate-limit";
import { saveImageFile } from "@/lib/uploads";
import { slugify } from "@/lib/utils";
import type {
  BlogPost,
  Brand,
  CompanyAudience,
  HeroSupportImage,
  Service,
  ServiceCategory,
  ServiceHighlight,
  TeamGalleryImage,
  TeamMember,
} from "@/lib/types";

type NoticeKind = "success" | "error";

function text(data: FormData, key: string) {
  return String(data.get(key) ?? "").trim();
}

function numberValue(data: FormData, key: string, fallback = 0) {
  const value = Number(text(data, key));
  return Number.isFinite(value) ? value : fallback;
}

function listValue(data: FormData, key: string) {
  return text(data, key)
    .split(/[,;\n]/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function requireValue(value: string, label: string) {
  if (!value) throw new Error(`Completá el campo ${label}.`);
  return value;
}

function parseDate(value: string, fallback = new Date().toISOString()) {
  if (!value) return fallback;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? fallback : date.toISOString();
}

function safeHref(value: string) {
  const href = value.trim();
  if (
    href.startsWith("#") ||
    href.startsWith("/") ||
    href.startsWith("https://") ||
    href.startsWith("http://") ||
    href.startsWith("mailto:") ||
    href.startsWith("tel:")
  ) {
    return href;
  }
  return "#contacto";
}

function parseAudiences(data: FormData): CompanyAudience[] {
  const valid = new Set(COMPANY_AUDIENCES.map((audience) => audience.id));
  return data
    .getAll("audiences")
    .map(String)
    .filter((audience): audience is CompanyAudience =>
      valid.has(audience as CompanyAudience),
    );
}

function setting(data: FormData, key: keyof typeof DEFAULT_SETTINGS) {
  return text(data, key) || DEFAULT_SETTINGS[key];
}

function parseHighlights(value: string): ServiceHighlight[] {
  return value
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const [title, ...rest] = line.split("|");
      return { title: title.trim(), description: rest.join("|").trim() };
    })
    .filter((item) => item.title || item.description);
}

function adminPath(value: string, fallback: string) {
  return value.startsWith("/admin") ? value : fallback;
}

function redirectWith(path: string, kind: NoticeKind, message: string): never {
  redirect(`${path}?notice=${kind}&message=${encodeURIComponent(message)}`);
}

function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Ocurrió un error inesperado.";
}

async function logContent(
  session: AdminSession,
  section: string,
  action: Action | string,
  target = "",
) {
  await logActivity({
    actorId: session.id,
    actorName: session.fullName,
    actorEmail: session.email,
    section,
    action,
    target,
  });
}

function servicePermission(serviceId: string, action: Action) {
  const special = moduleForServiceId(serviceId);
  return permissionKey(special?.key ?? "services", action);
}

export async function loginAction(data: FormData) {
  const identifier = text(data, "email");
  const password = String(data.get("password") ?? "");
  const ip = clientIp();
  const normalized = identifier.trim().toLowerCase();
  const ipLimit = rateLimit(`login:ip:${ip}`, 20, 10 * 60_000);
  const userLimit = rateLimit(`login:user:${ip}:${normalized}`, 6, 10 * 60_000);

  if (!ipLimit.allowed || !userLimit.allowed) {
    redirectWith(
      "/admin/login",
      "error",
      "Demasiados intentos. Esperá unos minutos antes de volver a probar.",
    );
  }

  if (!identifier || !password) {
    redirectWith("/admin/login", "error", "Ingresá tu correo o usuario y contraseña.");
  }

  const [rows] = await getPool().query(
    `SELECT id, first_name, last_name, username, email, password_hash,
            is_active, failed_login_attempts, locked_until, must_change_password
       FROM users
      WHERE LOWER(email) = ? OR LOWER(username) = ?
      LIMIT 1`,
    [normalized, normalized],
  );

  const user = (rows as {
    id: string;
    first_name: string;
    last_name: string;
    username: string;
    email: string;
    password_hash: string | null;
    is_active: number;
    failed_login_attempts: number;
    locked_until: string | Date | null;
    must_change_password: number;
  }[])[0];
  const lockedUntil = user?.locked_until
    ? new Date(`${String(user.locked_until).replace(" ", "T")}Z`).getTime()
    : 0;

  if (!user || !user.is_active) {
    redirectWith("/admin/login", "error", "Las credenciales no son correctas.");
  }

  if (lockedUntil && lockedUntil > Date.now()) {
    const minutes = Math.max(1, Math.ceil((lockedUntil - Date.now()) / 60_000));
    redirectWith(
      "/admin/login",
      "error",
      `Cuenta bloqueada temporalmente por intentos fallidos. Probá de nuevo en ${minutes} minuto${minutes === 1 ? "" : "s"}.`,
    );
  }

  const valid = await verifyPassword(password, user.password_hash);
  if (!valid) {
    const attempts = user.failed_login_attempts + 1;
    const lock = attempts >= 5 ? new Date(Date.now() + 10 * 60_000) : null;
    await getPool().query(
      "UPDATE users SET failed_login_attempts = ?, locked_until = ? WHERE id = ?",
      [lock ? attempts : attempts, lock, user.id],
    );
    await logActivity({
      actorId: user.id,
      actorName: `${user.first_name} ${user.last_name}`.trim() || user.username,
      actorEmail: user.email,
      section: "seguridad",
      action: "login_failed",
      target: "",
    });
    redirectWith("/admin/login", "error", "Las credenciales no son correctas.");
  }

  resetRateLimit(`login:user:${ip}:${normalized}`);
  await startSession(user.id);
  await logActivity({
    actorId: user.id,
    actorName: `${user.first_name} ${user.last_name}`.trim() || user.username,
    actorEmail: user.email,
    section: "seguridad",
    action: "login",
    target: "",
  });
  redirect(user.must_change_password ? "/admin/perfil?required=1" : "/admin");
}

export async function logoutAction() {
  const session = await getSession();
  if (session) await logContent(session, "seguridad", "logout");
  await endSession();
  redirect("/admin/login?notice=success&message=Sesi%C3%B3n%20cerrada");
}

export async function createTeamMember(data: FormData) {
  const session = await assertPermission("team.create", "/admin/equipo");
  await logContent(session, "team", "create");
  let error = "";

  try {
    const name = requireValue(text(data, "name"), "nombre");
    const role = requireValue(text(data, "role"), "cargo");
    const description = requireValue(text(data, "description"), "descripción");
    const linkedin = text(data, "linkedin");
    const photo = await saveImageFile(data.get("photo"), {
      folder: "team",
      width: 1400,
      quality: 84,
    });
    if (!photo) throw new Error("Seleccioná una fotografía para el integrante.");

    const member: TeamMember = {
      id: randomUUID(),
      name,
      role,
      photo,
      description,
      linkedin,
      order: numberValue(data, "order", 99),
      showInHero: data.get("showInHero") === "on",
    };

    await saveTeamMember(member);
  } catch (caught) {
    error = errorMessage(caught);
  }

  if (error) redirectWith("/admin/equipo", "error", error);
  redirectWith("/admin/equipo", "success", "Integrante agregado.");
}

export async function updateTeamMember(data: FormData) {
  const session = await assertPermission("team.edit", "/admin/equipo");
  await logContent(session, "team", "edit", text(data, "id"));
  let error = "";

  try {
    const id = requireValue(text(data, "id"), "integrante");
    const current = await getContent();
    if (!current.team.some((member) => member.id === id)) {
      throw new Error("El integrante ya no existe.");
    }

    const name = requireValue(text(data, "name"), "nombre");
    const role = requireValue(text(data, "role"), "cargo");
    const description = requireValue(text(data, "description"), "descripción");
    const linkedin = text(data, "linkedin");
    const uploaded = await saveImageFile(data.get("photo"), {
      folder: "team",
      width: 1400,
      quality: 84,
    });
    const photo = uploaded || text(data, "currentPhoto");
    if (!photo) throw new Error("El integrante necesita una fotografía.");

    const existing = current.team.find((member) => member.id === id)!;
    await saveTeamMember({
      ...existing,
      name,
      role,
      description,
      linkedin,
      photo,
      order: numberValue(data, "order", existing.order),
      showInHero: data.get("showInHero") === "on",
    });
  } catch (caught) {
    error = errorMessage(caught);
  }

  if (error) redirectWith("/admin/equipo", "error", error);
  redirectWith("/admin/equipo", "success", "Integrante actualizado.");
}

export async function deleteTeamMember(data: FormData) {
  const session = await assertPermission("team.delete", "/admin/equipo");
  await logContent(session, "team", "delete", text(data, "id"));
  const id = text(data, "id");
  await removeTeamMember(id);
  redirectWith("/admin/equipo", "success", "Integrante eliminado.");
}

export async function createBrand(data: FormData) {
  const session = await assertPermission("brands.create", "/admin/marcas");
  await logContent(session, "brands", "create");
  let error = "";

  try {
    const name = requireValue(text(data, "name"), "nombre");
    const logo = await saveImageFile(data.get("logo"), {
      folder: "brands",
      width: 600,
      quality: 88,
    });
    if (!logo) throw new Error("Seleccioná el logo de la marca.");

    const brand: Brand = {
      id: randomUUID(),
      name,
      logo,
      order: numberValue(data, "order", 99),
    };

    await saveBrand(brand);
  } catch (caught) {
    error = errorMessage(caught);
  }

  if (error) redirectWith("/admin/marcas", "error", error);
  redirectWith("/admin/marcas", "success", "Marca agregada.");
}

export async function updateBrand(data: FormData) {
  const session = await assertPermission("brands.edit", "/admin/marcas");
  await logContent(session, "brands", "edit", text(data, "id"));
  let error = "";

  try {
    const id = requireValue(text(data, "id"), "marca");
    const current = await getContent();
    const existing = current.brands.find((brand) => brand.id === id);
    if (!existing) throw new Error("La marca ya no existe.");

    const name = requireValue(text(data, "name"), "nombre");
    const uploaded = await saveImageFile(data.get("logo"), {
      folder: "brands",
      width: 600,
      quality: 88,
    });
    const logo = uploaded || text(data, "currentLogo");
    if (!logo) throw new Error("La marca necesita un logo.");

    await saveBrand({
      ...existing,
      name,
      logo,
      order: numberValue(data, "order", existing.order),
    });
  } catch (caught) {
    error = errorMessage(caught);
  }

  if (error) redirectWith("/admin/marcas", "error", error);
  redirectWith("/admin/marcas", "success", "Marca actualizada.");
}

export async function deleteBrand(data: FormData) {
  const session = await assertPermission("brands.delete", "/admin/marcas");
  await logContent(session, "brands", "delete", text(data, "id"));
  const id = text(data, "id");
  await removeBrand(id);
  redirectWith("/admin/marcas", "success", "Marca eliminada.");
}

export async function createGalleryImage(data: FormData) {
  const session = await assertPermission("gallery.create", "/admin/galeria");
  await logContent(session, "gallery", "create");
  let error = "";

  try {
    const image = await saveImageFile(data.get("image"), {
      folder: "team-gallery",
      width: 900,
      quality: 82,
    });
    if (!image) throw new Error("Seleccioná una fotografía para la galería.");

    const item: TeamGalleryImage = {
      id: randomUUID(),
      image,
      alt: text(data, "alt"),
      order: numberValue(data, "order", 99),
    };

    await saveTeamGalleryImage(item);
  } catch (caught) {
    error = errorMessage(caught);
  }

  if (error) redirectWith("/admin/galeria", "error", error);
  redirectWith("/admin/galeria", "success", "Fotografía agregada.");
}

export async function updateGalleryImage(data: FormData) {
  const session = await assertPermission("gallery.edit", "/admin/galeria");
  await logContent(session, "gallery", "edit", text(data, "id"));
  let error = "";

  try {
    const id = requireValue(text(data, "id"), "fotografía");
    const current = await getContent();
    const existing = current.teamGallery.find((item) => item.id === id);
    if (!existing) throw new Error("La fotografía ya no existe.");

    const uploaded = await saveImageFile(data.get("image"), {
      folder: "team-gallery",
      width: 900,
      quality: 82,
    });
    const image = uploaded || text(data, "currentImage");
    if (!image) throw new Error("La fotografía necesita una imagen.");

    await saveTeamGalleryImage({
      ...existing,
      image,
      alt: text(data, "alt"),
      order: numberValue(data, "order", existing.order),
    });
  } catch (caught) {
    error = errorMessage(caught);
  }

  if (error) redirectWith("/admin/galeria", "error", error);
  redirectWith("/admin/galeria", "success", "Fotografía actualizada.");
}

export async function deleteGalleryImage(data: FormData) {
  const session = await assertPermission("gallery.delete", "/admin/galeria");
  await logContent(session, "gallery", "delete", text(data, "id"));
  const id = text(data, "id");
  await removeTeamGalleryImage(id);
  redirectWith("/admin/galeria", "success", "Fotografía eliminada.");
}

export async function updateHero(data: FormData) {
  const session = await assertPermission("hero.edit", "/admin/hero");
  await logContent(session, "hero", "edit");
  const canEditTeam = can(session, "team.edit");
  let error = "";

  try {
    const current = await getContent();
    const uploadedBackground = await saveImageFile(data.get("backgroundImage"), {
      folder: "hero",
      width: 2200,
      quality: 84,
    });
    const backgroundImage =
      uploadedBackground || text(data, "currentBackgroundImage");
    if (!backgroundImage) throw new Error("Seleccioná la imagen de fondo del hero.");

    // Las "imágenes de apoyo" del hero son las fotos de integrantes del equipo.
    // El admin selecciona qué integrantes se muestran (showInHero).
    const memberIds = data.getAll("memberId").map((value) => String(value));
    if (canEditTeam && memberIds.length > 0) {
      for (const member of current.team) {
        const showInHero = data.get(`showInHero_${member.id}`) === "on";
        if (member.showInHero !== showInHero) {
          await saveTeamMember({ ...member, showInHero });
        }
      }
    }

    await saveHero({
      backgroundImage,
      backgroundAlt: text(data, "backgroundAlt") || "Imagen principal de Kaizen",
      supportImages: current.hero.supportImages,
    });
  } catch (caught) {
    error = errorMessage(caught);
  }

  if (error) redirectWith("/admin/hero", "error", error);
  redirectWith("/admin/hero", "success", "Hero actualizado.");
}

export async function createPost(data: FormData) {
  const session = await assertPermission("blog.create", "/admin/blog");
  const wantsPublished = data.get("published") === "on";
  if (wantsPublished) await assertPermission("blog.publish", "/admin/blog");
  await logContent(session, "blog", "create");
  let error = "";

  try {
    const title = requireValue(text(data, "title"), "título");
    const tag = requireValue(text(data, "tag"), "categoría");
    const excerpt = requireValue(text(data, "excerpt"), "bajada");
    const contentText = requireValue(text(data, "content"), "contenido");
    const coverImage = await saveImageFile(data.get("coverImage"), {
      folder: "blog",
      width: 1600,
      quality: 82,
    });
    if (!coverImage) throw new Error("Seleccioná una imagen de portada.");

    const requestedSlug = slugify(text(data, "slug") || title);
    let slug = requestedSlug || `nota-${Date.now()}`;
    let suffix = 2;
    while (await slugExists(slug)) {
      slug = `${requestedSlug}-${suffix}`;
      suffix += 1;
    }

    const now = new Date().toISOString();
    const post: BlogPost = {
      id: randomUUID(),
      slug,
      title,
      tag,
      excerpt,
      content: contentText,
      coverImage,
      coverAlt: text(data, "coverAlt") || title,
      published: wantsPublished,
      publishedAt: parseDate(text(data, "publishedAt"), now),
      createdAt: now,
      updatedAt: now,
    };

    await savePost(post);
  } catch (caught) {
    error = errorMessage(caught);
  }

  if (error) redirectWith("/admin/blog", "error", error);
  redirectWith("/admin/blog", "success", "Artículo creado.");
}

export async function updatePost(data: FormData) {
  const session = await assertPermission("blog.edit", "/admin/blog");
  const wantsPublished = data.get("published") === "on";
  if (wantsPublished) await assertPermission("blog.publish", "/admin/blog");
  await logContent(session, "blog", "edit", text(data, "id"));
  let error = "";

  try {
    const id = requireValue(text(data, "id"), "artículo");
    const current = await getContent();
    const existing = current.posts.find((post) => post.id === id);
    if (!existing) throw new Error("El artículo ya no existe.");

    const title = requireValue(text(data, "title"), "título");
    const tag = requireValue(text(data, "tag"), "categoría");
    const excerpt = requireValue(text(data, "excerpt"), "bajada");
    const contentText = requireValue(text(data, "content"), "contenido");
    const uploaded = await saveImageFile(data.get("coverImage"), {
      folder: "blog",
      width: 1600,
      quality: 82,
    });
    const coverImage = uploaded || text(data, "currentCoverImage");
    if (!coverImage) throw new Error("El artículo necesita una portada.");

    const requestedSlug = slugify(text(data, "slug") || title) || existing.slug;
    let slug = requestedSlug;
    let suffix = 2;
    while (await slugExists(slug, existing.id)) {
      slug = `${requestedSlug}-${suffix}`;
      suffix += 1;
    }

    await savePost({
      ...existing,
      slug,
      title,
      tag,
      excerpt,
      content: contentText,
      coverImage,
      coverAlt: text(data, "coverAlt") || title,
      published: wantsPublished,
      publishedAt: parseDate(text(data, "publishedAt"), existing.publishedAt),
      updatedAt: new Date().toISOString(),
    });
  } catch (caught) {
    error = errorMessage(caught);
  }

  if (error) redirectWith("/admin/blog", "error", error);
  redirectWith("/admin/blog", "success", "Artículo actualizado.");
}

export async function deletePost(data: FormData) {
  const session = await assertPermission("blog.delete", "/admin/blog");
  await logContent(session, "blog", "delete", text(data, "id"));
  const id = text(data, "id");
  await removePost(id);
  redirectWith("/admin/blog", "success", "Artículo eliminado.");
}

export async function createService(data: FormData) {
  const session = await assertPermission("services.create", "/admin/servicios");
  const canPublish = can(session, "services.publish");
  const visible = canPublish && data.get("visible") === "on";
  const featured = canPublish && data.get("featured") === "on";
  if (data.get("visible") === "on" && !canPublish) {
    await assertPermission("services.publish", "/admin/servicios");
  }
  await logContent(session, "services", "create");
  let error = "";

  try {
    const title = requireValue(text(data, "title"), "título");
    const shortDescription = requireValue(
      text(data, "shortDescription"),
      "descripción corta",
    );
    const description = requireValue(
      text(data, "description"),
      "descripción detallada",
    );
    const image = await saveImageFile(data.get("image"), {
      folder: "services",
      width: 1600,
      quality: 82,
    });
    if (!image) throw new Error("Seleccioná una imagen para el servicio.");

    const requestedSlug = slugify(text(data, "slug") || title) || `servicio-${Date.now()}`;
    let slug = requestedSlug;
    let suffix = 2;
    while (await serviceSlugExists(slug)) {
      slug = `${requestedSlug}-${suffix}`;
      suffix += 1;
    }

    const service: Service = {
      id: randomUUID(),
      slug,
      category: text(data, "category"),
      title,
      shortDescription,
      description,
      intro: text(data, "intro"),
      content: text(data, "content"),
      highlights: parseHighlights(text(data, "highlights")),
      relatedServiceId: text(data, "relatedServiceId") || undefined,
      image,
      imageAlt: text(data, "imageAlt") || title,
      icon: text(data, "icon") || "flask",
      labels: listValue(data, "labels"),
      keywords: text(data, "keywords"),
      ctaLabel: text(data, "ctaLabel") || "Consultar",
      ctaHref: safeHref(text(data, "ctaHref") || "#contacto"),
      featured,
      visible,
      audiences: parseAudiences(data),
      seoTitle: text(data, "seoTitle"),
      seoDescription: text(data, "seoDescription"),
      order: numberValue(data, "order", 99),
    };

    await saveService(service);
  } catch (caught) {
    error = errorMessage(caught);
  }

  if (error) redirectWith("/admin/servicios", "error", error);
  redirectWith("/admin/servicios", "success", "Servicio agregado.");
}

export async function updateService(data: FormData) {
  const requestedId = text(data, "id");
  const special = moduleForServiceId(requestedId);
  const session = special
    ? await assertPermission(permissionKey(special.key, "edit"), special.navHref)
    : await assertPermission("services.edit", "/admin/servicios");
  await logContent(session, special?.key ?? "services", "edit", requestedId);
  let error = "";
  const canPublish = can(session, special ? permissionKey(special.key, "publish") : "services.publish");

  try {
    const id = requireValue(text(data, "id"), "servicio");
    const current = await getContent();
    const existing = current.services.find((service) => service.id === id);
    if (!existing) throw new Error("El servicio ya no existe.");

    const title = requireValue(text(data, "title"), "título");
    const shortDescription = requireValue(
      text(data, "shortDescription"),
      "descripción corta",
    );
    const description = requireValue(
      text(data, "description"),
      "descripción detallada",
    );
    const uploaded = await saveImageFile(data.get("image"), {
      folder: "services",
      width: 1600,
      quality: 82,
    });
    const image = uploaded || text(data, "currentImage");
    if (!image) throw new Error("El servicio necesita una imagen.");

    const requestedSlug =
      slugify(text(data, "slug") || title) || existing.slug || `servicio-${Date.now()}`;
    let slug = requestedSlug;
    let suffix = 2;
    while (await serviceSlugExists(slug, existing.id)) {
      slug = `${requestedSlug}-${suffix}`;
      suffix += 1;
    }

    const wantsVisible = data.get("visible") === "on";
    if (wantsVisible && !can(session, "services.publish") && !special) {
      await assertPermission("services.publish", "/admin/servicios");
    }

    await saveService({
      ...existing,
      slug,
      category: special ? existing.category : text(data, "category"),
      title,
      shortDescription,
      description,
      intro: text(data, "intro"),
      content: text(data, "content"),
      highlights: parseHighlights(text(data, "highlights")),
      relatedServiceId: text(data, "relatedServiceId") || undefined,
      image,
      imageAlt: text(data, "imageAlt") || title,
      icon: text(data, "icon") || existing.icon,
      labels: listValue(data, "labels"),
      keywords: text(data, "keywords"),
      ctaLabel: text(data, "ctaLabel") || "Consultar",
      ctaHref: safeHref(text(data, "ctaHref") || "#contacto"),
      featured: special ? existing.featured : canPublish ? data.get("featured") === "on" : existing.featured,
      visible: special ? existing.visible : canPublish ? wantsVisible : existing.visible,
      audiences: special ? existing.audiences : parseAudiences(data),
      seoTitle: text(data, "seoTitle"),
      seoDescription: text(data, "seoDescription"),
      order: special ? existing.order : numberValue(data, "order", existing.order),
    });
  } catch (caught) {
    error = errorMessage(caught);
  }

  if (error) redirectWith("/admin/servicios", "error", error);
  redirectWith("/admin/servicios", "success", "Servicio actualizado.");
}

export async function deleteService(data: FormData) {
  const id = text(data, "id");
  if (moduleForServiceId(id)) {
    redirectWith(
      "/admin/servicios",
      "error",
      "Las páginas internas no se pueden eliminar desde el catálogo.",
    );
  }
  const session = await assertPermission("services.delete", "/admin/servicios");
  await logContent(session, "services", "delete", id);
  await removeService(id);
  redirectWith("/admin/servicios", "success", "Servicio eliminado.");
}

export async function createServiceCategory(data: FormData) {
  const session = await assertPermission("service_categories.create", "/admin/categorias");
  await logContent(session, "service_categories", "create");
  let error = "";

  try {
    const name = requireValue(text(data, "name"), "nombre");
    const category: ServiceCategory = {
      id: randomUUID(),
      name,
      order: numberValue(data, "order", 99),
    };
    await saveServiceCategory(category);
  } catch (caught) {
    error = errorMessage(caught);
  }

  if (error) redirectWith("/admin/categorias", "error", error);
  redirectWith("/admin/categorias", "success", "Categoría agregada.");
}

export async function updateServiceCategory(data: FormData) {
  const session = await assertPermission("service_categories.edit", "/admin/categorias");
  await logContent(session, "service_categories", "edit", text(data, "id"));
  let error = "";

  try {
    const id = requireValue(text(data, "id"), "categoría");
    const current = await getContent();
    const existing = current.serviceCategories.find((category) => category.id === id);
    if (!existing) throw new Error("La categoría ya no existe.");

    const name = requireValue(text(data, "name"), "nombre");
    await saveServiceCategory(
      {
        ...existing,
        name,
        order: numberValue(data, "order", existing.order),
      },
      existing.name,
    );
  } catch (caught) {
    error = errorMessage(caught);
  }

  if (error) redirectWith("/admin/categorias", "error", error);
  redirectWith("/admin/categorias", "success", "Categoría actualizada.");
}

export async function deleteServiceCategory(data: FormData) {
  const session = await assertPermission("service_categories.delete", "/admin/categorias");
  await logContent(session, "service_categories", "delete", text(data, "id"));
  let error = "";
  let affected = 0;

  try {
    const id = requireValue(text(data, "id"), "categoría");
    const current = await getContent();
    const existing = current.serviceCategories.find((category) => category.id === id);
    if (!existing) throw new Error("La categoría ya no existe.");
    affected = current.services.filter((service) => service.category === existing.name).length;
    await removeServiceCategory(id);
  } catch (caught) {
    error = errorMessage(caught);
  }

  if (error) redirectWith("/admin/categorias", "error", error);
  redirectWith(
    "/admin/categorias",
    "success",
    affected > 0
      ? `Categoría eliminada. ${affected} servicios quedaron sin categoría.`
      : "Categoría eliminada.",
  );
}

export async function createFaq(data: FormData) {
  const session = await assertPermission("faqs.create", adminPath(text(data, "redirectTo"), "/admin/faqs"));
  await logContent(session, "faqs", "create");
  let error = "";
  const serviceId = text(data, "serviceId");
  const back = adminPath(text(data, "redirectTo"), "/admin/faqs");

  try {
    const question = requireValue(text(data, "question"), "pregunta");
    const answer = requireValue(text(data, "answer"), "respuesta");
    const category = text(data, "category") || "Consultas generales";
    await saveFaq({
      id: randomUUID(),
      serviceId: serviceId || undefined,
      category,
      question,
      answer,
      order: numberValue(data, "order", 99),
    });
  } catch (caught) {
    error = errorMessage(caught);
  }

  if (error) redirectWith(back, "error", error);
  redirectWith(back, "success", "Pregunta agregada.");
}

export async function updateFaq(data: FormData) {
  const session = await assertPermission("faqs.edit", adminPath(text(data, "redirectTo"), "/admin/faqs"));
  await logContent(session, "faqs", "edit", text(data, "id"));
  let error = "";
  const back = adminPath(text(data, "redirectTo"), "/admin/faqs");

  try {
    const id = requireValue(text(data, "id"), "pregunta");
    const current = await getContent();
    const existing = current.faqs.find((faq) => faq.id === id);
    if (!existing) throw new Error("La pregunta ya no existe.");

    const serviceIdRaw = data.get("serviceId");
    const serviceId =
      serviceIdRaw === null ? existing.serviceId : text(data, "serviceId") || undefined;

    await saveFaq({
      ...existing,
      serviceId,
      category: text(data, "category") || existing.category || "Consultas generales",
      question: requireValue(text(data, "question"), "pregunta"),
      answer: requireValue(text(data, "answer"), "respuesta"),
      order: numberValue(data, "order", existing.order),
    });
  } catch (caught) {
    error = errorMessage(caught);
  }

  if (error) redirectWith(back, "error", error);
  redirectWith(back, "success", "Pregunta actualizada.");
}

export async function deleteFaq(data: FormData) {
  const session = await assertPermission("faqs.delete", adminPath(text(data, "redirectTo"), "/admin/faqs"));
  await logContent(session, "faqs", "delete", text(data, "id"));
  const id = text(data, "id");
  await removeFaq(id);
  redirectWith(
    adminPath(text(data, "redirectTo"), "/admin/faqs"),
    "success",
    "Pregunta eliminada.",
  );
}

export async function updateSettings(data: FormData) {
  const session = await assertPermission("settings.edit", "/admin/sitio");
  await logContent(session, "settings", "edit");
  let error = "";

  try {
    await saveSettings({
      contactEmail: requireValue(text(data, "contactEmail"), "correo"),
      whatsappNumber: requireValue(text(data, "whatsappNumber"), "número de WhatsApp"),
      whatsappDisplay: requireValue(text(data, "whatsappDisplay"), "número visible"),
      heroEyebrow: requireValue(text(data, "heroEyebrow"), "antetítulo del hero"),
      heroTitle: requireValue(text(data, "heroTitle"), "H1 principal"),
      heroTitleAccent: requireValue(text(data, "heroTitleAccent"), "H1 principal destacado"),
      heroSubheading: requireValue(text(data, "heroSubheading"), "H2 comercial"),
      heroParagraph: requireValue(text(data, "heroParagraph"), "párrafo del hero"),
      homeSeoTitle: requireValue(text(data, "homeSeoTitle"), "título SEO"),
      homeSeoDescription: requireValue(text(data, "homeSeoDescription"), "metadescripción"),
      trustTitle: requireValue(text(data, "trustTitle"), "título de la franja de marcas"),
      contactAddress:
        text(data, "contactAddress") || "Av. Gral. Paz 1481, Montevideo",
      contactAddressUrl: safeHref(
        text(data, "contactAddressUrl") ||
          "https://www.google.com/maps/search/?api=1&query=Av.%20Gral.%20Paz%201481%2C%20Montevideo%2C%20Uruguay",
      ),
      contactEmailProposed: text(data, "contactEmailProposed"),
      homePriorityTitle: setting(data, "homePriorityTitle"),
      homePriorityNote: setting(data, "homePriorityNote"),
      homeServicesTitle: setting(data, "homeServicesTitle"),
      homeServicesIntro: setting(data, "homeServicesIntro"),
      homeProcessTitle: setting(data, "homeProcessTitle"),
      homeProcessStep1Title: setting(data, "homeProcessStep1Title"),
      homeProcessStep1Text: setting(data, "homeProcessStep1Text"),
      homeProcessStep2Title: setting(data, "homeProcessStep2Title"),
      homeProcessStep2Text: setting(data, "homeProcessStep2Text"),
      homeProcessStep3Title: setting(data, "homeProcessStep3Title"),
      homeProcessStep3Text: setting(data, "homeProcessStep3Text"),
      homeAboutTitle: setting(data, "homeAboutTitle"),
      homeAboutParagraph: setting(data, "homeAboutParagraph"),
      homeTeamTitle: setting(data, "homeTeamTitle"),
      homeBlogTitle: setting(data, "homeBlogTitle"),
      homeBlogParagraph: setting(data, "homeBlogParagraph"),
      homeContactTitle: setting(data, "homeContactTitle"),
      homeContactParagraph: setting(data, "homeContactParagraph"),
      missionTitle: setting(data, "missionTitle"),
      missionText: text(data, "missionText"),
      visionTitle: setting(data, "visionTitle"),
      visionText: text(data, "visionText"),
      socialLinkedin: text(data, "socialLinkedin"),
      socialInstagram: text(data, "socialInstagram"),
      socialFacebook: text(data, "socialFacebook"),
      servicesPageTitle: setting(data, "servicesPageTitle"),
      servicesPageIntro: setting(data, "servicesPageIntro"),
      servicesSeoTitle: setting(data, "servicesSeoTitle"),
      servicesSeoDescription: setting(data, "servicesSeoDescription"),
      blogPageTitle: setting(data, "blogPageTitle"),
      blogPageIntro: setting(data, "blogPageIntro"),
      blogSeoTitle: setting(data, "blogSeoTitle"),
      blogSeoDescription: setting(data, "blogSeoDescription"),
      faqsTitle: setting(data, "faqsTitle"),
      faqsIntro: setting(data, "faqsIntro"),
      faqsSeoTitle: setting(data, "faqsSeoTitle"),
      faqsSeoDescription: setting(data, "faqsSeoDescription"),
    });
  } catch (caught) {
    error = errorMessage(caught);
  }

  if (error) redirectWith("/admin/sitio", "error", error);
  redirectWith("/admin/sitio", "success", "Textos del sitio actualizados.");
}

export async function toggleLeadStatus(data: FormData) {
  const session = await assertPermission("leads.edit", "/admin/mensajes");
  await logContent(session, "leads", "edit", text(data, "id"));
  const id = text(data, "id");
  await toggleLead(id);
  redirectWith("/admin/mensajes", "success", "Estado del mensaje actualizado.");
}

export async function deleteLead(data: FormData) {
  const session = await assertPermission("leads.delete", "/admin/mensajes");
  await logContent(session, "leads", "delete", text(data, "id"));
  const id = text(data, "id");
  await removeLead(id);
  redirectWith("/admin/mensajes", "success", "Mensaje eliminado.");
}
