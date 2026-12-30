import { randomUUID } from "node:crypto";
import { cache } from "react";
import type { RowDataPacket } from "mysql2/promise";
import { getPool, toIso } from "@/lib/db";
import type {
  BlogPost,
  Brand,
  CompanyAudience,
  Content,
  Faq,
  Hero,
  Lead,
  Service,
  ServiceCategory,
  ServiceHighlight,
  SiteSettings,
  TeamGalleryImage,
  TeamMember,
} from "@/lib/types";

type Row = RowDataPacket;

export const COMPANY_AUDIENCES: { id: CompanyAudience; label: string }[] = [
  { id: "elaboradores", label: "Elaboradores" },
  { id: "importadores", label: "Importadores" },
];

export const DEFAULT_SETTINGS: SiteSettings = {
  contactEmail: "rodrigo@kaizen.com.uy",
  whatsappNumber: "59899082776",
  whatsappDisplay: "+598 99 082 776",
  heroEyebrow: "Kaizen",
  heroTitle: "Ingeniería y consultoría",
  heroTitleAccent: "alimentaria en Uruguay",
  heroSubheading: "Que su producto llegue a góndola, sin sorpresas.",
  heroParagraph:
    "Brindamos soluciones integrales para la industria alimentaria, acompañando a su empresa en dirección técnica, habilitaciones bromatológicas, registro de productos, calidad e inocuidad alimentaria",
  homeSeoTitle: "Ingeniería y Consultoría Alimentaria en Uruguay | Kaizen",
  homeSeoDescription:
    "Consultoría alimentaria en Uruguay. Especialistas en habilitaciones bromatológicas, registro de productos, dirección técnica, calidad e inocuidad.",
  trustTitle: "Empresas que han confiado en Kaizen",
  contactAddress: "Av. Gral. Paz 1481, Montevideo",
  contactAddressUrl:
    "https://www.google.com/maps/search/?api=1&query=Av.%20Gral.%20Paz%201481%2C%20Montevideo%2C%20Uruguay",
  contactEmailProposed: "info@kaizen.com.uy",
  homePriorityTitle: "Habilitaciones, registros y dirección técnica.",
  homePriorityNote:
    "Los tres servicios que más nos piden, con ficha propia y acompañamiento de principio a fin.",
  homeServicesTitle: "Respaldo técnico para cada etapa.",
  homeServicesIntro:
    "Soluciones para el producto, la operación y el cumplimiento de su empresa. Busque por trámite, producto o necesidad.",
  homeProcessTitle: "Tres pasos, sin vueltas.",
  homeProcessStep1Title: "Diagnóstico",
  homeProcessStep1Text:
    "Relevamos su situación y definimos los requisitos, prioridades y alcance del trabajo.",
  homeProcessStep2Title: "Implementación",
  homeProcessStep2Text:
    "Desarrollamos las soluciones técnicas, la documentación y las gestiones acordadas.",
  homeProcessStep3Title: "Seguimiento",
  homeProcessStep3Text:
    "Acompañamos la operación, las observaciones y la actualización de sus obligaciones.",
  homeAboutTitle: "El equipo detrás de Kaizen.",
  homeAboutParagraph:
    "Trabajamos con industrias, elaboradores, importadores y distribuidores de alimentos. Integramos el conocimiento del producto con la gestión técnica, documental y regulatoria.",
  homeTeamTitle: "Quién está detrás de cada proyecto.",
  homeBlogTitle: "Notas para empezar por lo importante.",
  homeBlogParagraph:
    "Información útil para resolver dudas reales sobre habilitaciones, rotulado, importaciones y controles.",
  homeContactTitle: "¿Hablamos de su producto?",
  homeContactParagraph:
    "Cuéntenos en qué etapa está y le respondemos con los próximos pasos.",
  missionTitle: "Nuestra misión",
  missionText: "",
  visionTitle: "Nuestra visión",
  visionText: "",
  socialLinkedin: "",
  socialInstagram: "",
  socialFacebook: "",
  servicesPageTitle: "Respaldo técnico para cada etapa.",
  servicesPageIntro:
    "Soluciones para el producto, la operación y el cumplimiento de su empresa. Cada servicio tiene su ficha con alcance, entregables y preguntas frecuentes.",
  servicesSeoTitle: "Servicios de consultoría alimentaria | Kaizen",
  servicesSeoDescription:
    "Servicios de ingeniería, calidad, inocuidad, dirección técnica, registros, habilitaciones, rotulado y ambiente para la industria alimentaria.",
  blogPageTitle: "Notas para empezar por lo importante.",
  blogPageIntro:
    "Información útil para resolver dudas reales sobre habilitaciones, rotulado, importaciones y controles.",
  blogSeoTitle: "Blog | Kaizen",
  blogSeoDescription:
    "Notas sobre habilitaciones, rotulado, importaciones, calidad e inocuidad para la industria alimentaria.",
  faqsTitle: "Preguntas frecuentes",
  faqsIntro:
    "Reunimos las dudas que aparecen con más frecuencia. Si su consulta no está aquí, escríbanos y la revisamos con criterio técnico.",
  faqsSeoTitle: "Preguntas frecuentes | Kaizen",
  faqsSeoDescription:
    "Respuestas sobre servicios, habilitaciones, registros, rotulado, calidad e inocuidad para la industria alimentaria.",
};

export const DEFAULT_SERVICE_CATEGORIES = [
  "Habilitaciones",
  "Registro de Productos",
  "Dirección Técnica",
  "Producto y procesos",
  "Regulatorios",
];

function parseLabels(value: unknown): string[] {
  if (Array.isArray(value)) return value.map(String);
  if (typeof value === "string") {
    try {
      const parsed = JSON.parse(value);
      return Array.isArray(parsed) ? parsed.map(String) : [];
    } catch {
      return [];
    }
  }
  return [];
}

function parseHighlights(value: unknown): ServiceHighlight[] {
  const raw = Array.isArray(value)
    ? value
    : typeof value === "string"
      ? (() => {
          try {
            return JSON.parse(value);
          } catch {
            return [];
          }
        })()
      : [];
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((item) => item && typeof item === "object")
    .map((item) => ({
      title: String((item as Record<string, unknown>).title ?? "").trim(),
      description: String((item as Record<string, unknown>).description ?? "").trim(),
    }))
    .filter((item) => item.title || item.description);
}

function toTeam(row: Row): TeamMember {
  return {
    id: row.id,
    name: row.name,
    role: row.role,
    photo: row.photo,
    description: row.description,
    linkedin: row.linkedin || undefined,
    order: row.sort_order,
    showInHero: Boolean(row.show_in_hero),
  };
}

function toBrand(row: Row): Brand {
  return {
    id: row.id,
    name: row.name,
    logo: row.logo,
    order: row.sort_order,
  };
}

function toTeamGalleryImage(row: Row): TeamGalleryImage {
  return {
    id: row.id,
    image: row.image,
    alt: row.alt ?? "",
    order: row.sort_order,
  };
}

function parseAudiences(value: unknown): CompanyAudience[] {
  if (!Array.isArray(value)) return [];
  return value
    .map(String)
    .filter(
      (audience): audience is CompanyAudience =>
        audience === "elaboradores" || audience === "importadores",
    );
}

function toService(row: Row): Service {
  return {
    id: row.id,
    slug: row.slug ?? "",
    category: row.category ?? "",
    title: row.title,
    shortDescription: row.short_description,
    description: row.description,
    intro: row.intro ?? "",
    content: row.content ?? "",
    highlights: parseHighlights(row.highlights),
    relatedServiceId: row.related_service_id || undefined,
    image: row.image,
    imageAlt: row.image_alt,
    icon: row.icon,
    labels: parseLabels(row.labels),
    keywords: row.keywords,
    ctaLabel: row.cta_label,
    ctaHref: row.cta_href,
    featured: Boolean(row.featured),
    visible: row.visible === undefined ? true : Boolean(row.visible),
    audiences: parseAudiences(row.audiences),
    seoTitle: row.seo_title ?? "",
    seoDescription: row.seo_description ?? "",
    order: row.sort_order,
  };
}

function toServiceCategory(row: Row): ServiceCategory {
  return {
    id: row.id,
    name: row.name,
    order: row.sort_order,
  };
}

function toFaq(row: Row): Faq {
  return {
    id: row.id,
    serviceId: row.service_id || undefined,
    category: row.category ?? "",
    question: row.question,
    answer: row.answer,
    order: row.sort_order,
  };
}

function toSettings(rows: Row[]): SiteSettings {
  const values = new Map(rows.map((row) => [row.setting_key as string, row.setting_value as string]));
  const read = (key: string, fallback: string) => values.get(key) ?? fallback;
  return {
    contactEmail: read("contact_email", DEFAULT_SETTINGS.contactEmail),
    whatsappNumber: read("whatsapp_number", DEFAULT_SETTINGS.whatsappNumber),
    whatsappDisplay: read("whatsapp_display", DEFAULT_SETTINGS.whatsappDisplay),
    heroEyebrow: read("hero_eyebrow", DEFAULT_SETTINGS.heroEyebrow),
    heroTitle: read("hero_title", DEFAULT_SETTINGS.heroTitle),
    heroTitleAccent: read("hero_title_accent", DEFAULT_SETTINGS.heroTitleAccent),
    heroSubheading: read("hero_subheading", DEFAULT_SETTINGS.heroSubheading),
    heroParagraph: read("hero_paragraph", DEFAULT_SETTINGS.heroParagraph),
    homeSeoTitle: read("home_seo_title", DEFAULT_SETTINGS.homeSeoTitle),
    homeSeoDescription: read("home_seo_description", DEFAULT_SETTINGS.homeSeoDescription),
    trustTitle: read("trust_title", DEFAULT_SETTINGS.trustTitle),
    contactAddress: read("contact_address", DEFAULT_SETTINGS.contactAddress),
    contactAddressUrl: read("contact_address_url", DEFAULT_SETTINGS.contactAddressUrl),
    contactEmailProposed: read(
      "contact_email_proposed",
      DEFAULT_SETTINGS.contactEmailProposed,
    ),
    homePriorityTitle: read("home_priority_title", DEFAULT_SETTINGS.homePriorityTitle),
    homePriorityNote: read("home_priority_note", DEFAULT_SETTINGS.homePriorityNote),
    homeServicesTitle: read("home_services_title", DEFAULT_SETTINGS.homeServicesTitle),
    homeServicesIntro: read("home_services_intro", DEFAULT_SETTINGS.homeServicesIntro),
    homeProcessTitle: read("home_process_title", DEFAULT_SETTINGS.homeProcessTitle),
    homeProcessStep1Title: read(
      "home_process_step1_title",
      DEFAULT_SETTINGS.homeProcessStep1Title,
    ),
    homeProcessStep1Text: read(
      "home_process_step1_text",
      DEFAULT_SETTINGS.homeProcessStep1Text,
    ),
    homeProcessStep2Title: read(
      "home_process_step2_title",
      DEFAULT_SETTINGS.homeProcessStep2Title,
    ),
    homeProcessStep2Text: read(
      "home_process_step2_text",
      DEFAULT_SETTINGS.homeProcessStep2Text,
    ),
    homeProcessStep3Title: read(
      "home_process_step3_title",
      DEFAULT_SETTINGS.homeProcessStep3Title,
    ),
    homeProcessStep3Text: read(
      "home_process_step3_text",
      DEFAULT_SETTINGS.homeProcessStep3Text,
    ),
    homeAboutTitle: read("home_about_title", DEFAULT_SETTINGS.homeAboutTitle),
    homeAboutParagraph: read(
      "home_about_paragraph",
      DEFAULT_SETTINGS.homeAboutParagraph,
    ),
    homeTeamTitle: read("home_team_title", DEFAULT_SETTINGS.homeTeamTitle),
    homeBlogTitle: read("home_blog_title", DEFAULT_SETTINGS.homeBlogTitle),
    homeBlogParagraph: read(
      "home_blog_paragraph",
      DEFAULT_SETTINGS.homeBlogParagraph,
    ),
    homeContactTitle: read("home_contact_title", DEFAULT_SETTINGS.homeContactTitle),
    homeContactParagraph: read(
      "home_contact_paragraph",
      DEFAULT_SETTINGS.homeContactParagraph,
    ),
    missionTitle: read("mission_title", DEFAULT_SETTINGS.missionTitle),
    missionText: read("mission_text", DEFAULT_SETTINGS.missionText),
    visionTitle: read("vision_title", DEFAULT_SETTINGS.visionTitle),
    visionText: read("vision_text", DEFAULT_SETTINGS.visionText),
    socialLinkedin: read("social_linkedin", DEFAULT_SETTINGS.socialLinkedin),
    socialInstagram: read("social_instagram", DEFAULT_SETTINGS.socialInstagram),
    socialFacebook: read("social_facebook", DEFAULT_SETTINGS.socialFacebook),
    servicesPageTitle: read("services_page_title", DEFAULT_SETTINGS.servicesPageTitle),
    servicesPageIntro: read("services_page_intro", DEFAULT_SETTINGS.servicesPageIntro),
    servicesSeoTitle: read("services_seo_title", DEFAULT_SETTINGS.servicesSeoTitle),
    servicesSeoDescription: read(
      "services_seo_description",
      DEFAULT_SETTINGS.servicesSeoDescription,
    ),
    blogPageTitle: read("blog_page_title", DEFAULT_SETTINGS.blogPageTitle),
    blogPageIntro: read("blog_page_intro", DEFAULT_SETTINGS.blogPageIntro),
    blogSeoTitle: read("blog_seo_title", DEFAULT_SETTINGS.blogSeoTitle),
    blogSeoDescription: read("blog_seo_description", DEFAULT_SETTINGS.blogSeoDescription),
    faqsTitle: read("faqs_title", DEFAULT_SETTINGS.faqsTitle),
    faqsIntro: read("faqs_intro", DEFAULT_SETTINGS.faqsIntro),
    faqsSeoTitle: read("faqs_seo_title", DEFAULT_SETTINGS.faqsSeoTitle),
    faqsSeoDescription: read("faqs_seo_description", DEFAULT_SETTINGS.faqsSeoDescription),
  };
}

function toPost(row: Row): BlogPost {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    tag: row.tag,
    excerpt: row.excerpt,
    content: row.content,
    coverImage: row.cover_image,
    coverAlt: row.cover_alt,
    published: Boolean(row.published),
    publishedAt: toIso(row.published_at),
    createdAt: toIso(row.created_at),
    updatedAt: toIso(row.updated_at),
  };
}

function toLead(row: Row): Lead {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    phone: row.phone,
    company: row.company,
    service: row.service,
    message: row.message,
    createdAt: toIso(row.created_at),
    status: row.status === "read" ? "read" : "new",
  };
}

export async function getContent(): Promise<Content> {
  const pool = getPool();
  const [
    [heroRows],
    [supportRows],
    [teamRows],
    [brandRows],
    [galleryRows],
    [postRows],
    [serviceRows],
    [audienceRows],
    [categoryRows],
    [faqRows],
    [settingRows],
    [leadRows],
  ] = await Promise.all([
    pool.query<Row[]>("SELECT * FROM hero WHERE id = 1"),
    pool.query<Row[]>("SELECT * FROM hero_support_images ORDER BY sort_order, id"),
    pool.query<Row[]>("SELECT * FROM team_members ORDER BY sort_order, name"),
    pool.query<Row[]>("SELECT * FROM brands ORDER BY sort_order, name"),
    pool.query<Row[]>("SELECT * FROM team_gallery ORDER BY sort_order, id"),
    pool.query<Row[]>("SELECT * FROM posts ORDER BY published_at DESC, title"),
    pool.query<Row[]>("SELECT * FROM services ORDER BY sort_order, title"),
    pool.query<Row[]>("SELECT service_id, audience FROM service_audiences"),
    pool.query<Row[]>("SELECT * FROM service_categories ORDER BY sort_order, name"),
    pool.query<Row[]>("SELECT * FROM faqs ORDER BY sort_order, question"),
    pool.query<Row[]>("SELECT * FROM site_settings"),
    pool.query<Row[]>("SELECT * FROM leads ORDER BY created_at DESC"),
  ]);

  const audiencesByService = new Map<string, CompanyAudience[]>();
  for (const row of audienceRows) {
    const serviceId = String(row.service_id);
    const audience = row.audience as CompanyAudience;
    if (audience !== "elaboradores" && audience !== "importadores") continue;
    const current = audiencesByService.get(serviceId) ?? [];
    current.push(audience);
    audiencesByService.set(serviceId, current);
  }

  const heroRow = heroRows[0];
  const hero: Hero = {
    backgroundImage: heroRow?.background_image ?? "",
    backgroundAlt: heroRow?.background_alt ?? "",
    supportImages: supportRows.map((row) => ({
      id: row.id,
      image: row.image,
      alt: row.alt,
    })),
  };

  return {
    hero,
    team: teamRows.map(toTeam),
    brands: brandRows.map(toBrand),
    teamGallery: galleryRows.map(toTeamGalleryImage),
    posts: postRows.map(toPost),
    services: serviceRows.map((row) =>
      toService({ ...row, audiences: audiencesByService.get(row.id) ?? [] }),
    ),
    serviceCategories: categoryRows.map(toServiceCategory),
    faqs: faqRows.map(toFaq),
    settings: toSettings(settingRows),
    leads: leadRows.map(toLead),
  };
}

// ── Lecturas acotadas para el panel ────────────────────────────────────────
// Cada pantalla consulta solo las tablas que necesita. `cache()` deduplica
// dentro de un mismo request (layout + página) sin retener datos entre
// requests: el panel sigue mostrando siempre información fresca.

async function loadAdminServices(): Promise<Service[]> {
  const pool = getPool();
  const [serviceResult, audienceResult] = await Promise.all([
    pool.query<Row[]>("SELECT * FROM services ORDER BY sort_order, title"),
    pool.query<Row[]>("SELECT service_id, audience FROM service_audiences"),
  ]);
  const audiencesByService = new Map<string, CompanyAudience[]>();
  for (const row of audienceResult[0]) {
    const audience = row.audience as CompanyAudience;
    if (audience !== "elaboradores" && audience !== "importadores") continue;
    const key = String(row.service_id);
    const current = audiencesByService.get(key) ?? [];
    current.push(audience);
    audiencesByService.set(key, current);
  }
  return serviceResult[0].map((row) =>
    toService({ ...row, audiences: audiencesByService.get(row.id) ?? [] }),
  );
}

export const getAdminUnreadLeadsCount = cache(async (): Promise<number> => {
  const [result] = await getPool().query<Row[]>(
    "SELECT COUNT(*) AS total FROM leads WHERE status = 'new'",
  );
  return Number(result[0]?.total ?? 0);
});

export const getAdminDashboardData = cache(async () => {
  const pool = getPool();
  const [countResult, leadResult] = await Promise.all([
    pool.query<Row[]>(`SELECT
        (SELECT COUNT(*) FROM team_members) AS team,
        (SELECT COUNT(*) FROM brands) AS brands,
        (SELECT COUNT(*) FROM team_gallery) AS gallery,
        (SELECT COUNT(*) FROM posts) AS posts,
        (SELECT COUNT(*) FROM posts WHERE published = 1) AS publishedPosts,
        (SELECT COUNT(*) FROM services) AS services,
        (SELECT COUNT(*) FROM service_categories) AS categories,
        (SELECT COUNT(*) FROM leads) AS leads,
        (SELECT COUNT(*) FROM leads WHERE status = 'new') AS unreadLeads`),
    pool.query<Row[]>("SELECT * FROM leads ORDER BY created_at DESC LIMIT 4"),
  ]);
  const counts = countResult[0][0];
  return {
    counts: {
      team: Number(counts?.team ?? 0),
      brands: Number(counts?.brands ?? 0),
      gallery: Number(counts?.gallery ?? 0),
      posts: Number(counts?.posts ?? 0),
      publishedPosts: Number(counts?.publishedPosts ?? 0),
      services: Number(counts?.services ?? 0),
      categories: Number(counts?.categories ?? 0),
      leads: Number(counts?.leads ?? 0),
      unreadLeads: Number(counts?.unreadLeads ?? 0),
    },
    recentLeads: leadResult[0].map(toLead),
  };
});

export const getAdminPosts = cache(async (): Promise<BlogPost[]> => {
  const [result] = await getPool().query<Row[]>(
    "SELECT * FROM posts ORDER BY published_at DESC, title",
  );
  return result[0].map(toPost);
});

export const getAdminCategoriesData = cache(async () => {
  const pool = getPool();
  const [categoryResult, serviceResult] = await Promise.all([
    pool.query<Row[]>("SELECT * FROM service_categories ORDER BY sort_order, name"),
    pool.query<Row[]>(
      "SELECT category, COUNT(*) AS total FROM services GROUP BY category",
    ),
  ]);
  const serviceCounts: Record<string, number> = {};
  for (const row of serviceResult[0]) {
    serviceCounts[String(row.category ?? "")] = Number(row.total ?? 0);
  }
  return {
    categories: categoryResult[0].map(toServiceCategory),
    serviceCounts,
  };
});

export const getAdminTeam = cache(async (): Promise<TeamMember[]> => {
  const [result] = await getPool().query<Row[]>(
    "SELECT * FROM team_members ORDER BY sort_order, name",
  );
  return result[0].map(toTeam);
});

export const getAdminFaqsData = cache(async () => {
  const pool = getPool();
  const [faqResult, serviceResult] = await Promise.all([
    pool.query<Row[]>("SELECT * FROM faqs ORDER BY sort_order, question"),
    pool.query<Row[]>("SELECT id, title FROM services ORDER BY sort_order, title"),
  ]);
  return {
    faqs: faqResult[0].map(toFaq),
    services: serviceResult[0].map((row) => ({
      id: String(row.id),
      title: String(row.title ?? ""),
    })),
  };
});

export const getAdminGallery = cache(async (): Promise<TeamGalleryImage[]> => {
  const [result] = await getPool().query<Row[]>(
    "SELECT * FROM team_gallery ORDER BY sort_order, id",
  );
  return result[0].map(toTeamGalleryImage);
});

export const getAdminHeroData = cache(async () => {
  const pool = getPool();
  const [heroResult, teamResult] = await Promise.all([
    pool.query<Row[]>("SELECT id, background_image, background_alt FROM hero WHERE id = 1"),
    pool.query<Row[]>("SELECT * FROM team_members ORDER BY sort_order, name"),
  ]);
  const row = heroResult[0][0];
  return {
    hero: {
      backgroundImage: row?.background_image ?? "",
      backgroundAlt: row?.background_alt ?? "",
    },
    team: teamResult[0].map(toTeam),
  };
});

export const getAdminBrands = cache(async (): Promise<Brand[]> => {
  const [result] = await getPool().query<Row[]>(
    "SELECT * FROM brands ORDER BY sort_order, name",
  );
  return result[0].map(toBrand);
});

export const getAdminLeads = cache(async (): Promise<Lead[]> => {
  const [result] = await getPool().query<Row[]>(
    "SELECT * FROM leads ORDER BY created_at DESC",
  );
  return result[0].map(toLead);
});

export const getAdminServicesData = cache(async () => {
  const pool = getPool();
  const [categoryResult, faqResult, services] = await Promise.all([
    pool.query<Row[]>("SELECT * FROM service_categories ORDER BY sort_order, name"),
    pool.query<Row[]>(
      "SELECT service_id, COUNT(*) AS total FROM faqs WHERE service_id IS NOT NULL AND service_id <> '' GROUP BY service_id",
    ),
    loadAdminServices(),
  ]);
  const faqCounts: Record<string, number> = {};
  for (const row of faqResult[0]) {
    faqCounts[String(row.service_id)] = Number(row.total ?? 0);
  }
  return {
    services,
    categories: categoryResult[0].map(toServiceCategory),
    faqCounts,
  };
});

export const getAdminServiceDetailData = cache(async () => {
  const pool = getPool();
  const [faqResult, categoryResult, services] = await Promise.all([
    pool.query<Row[]>("SELECT * FROM faqs ORDER BY sort_order, question"),
    pool.query<Row[]>("SELECT * FROM service_categories ORDER BY sort_order, name"),
    loadAdminServices(),
  ]);
  return {
    services,
    faqs: faqResult[0].map(toFaq),
    categories: categoryResult[0].map(toServiceCategory),
  };
});

export const getAdminSiteData = cache(async () => {
  const pool = getPool();
  const [settingResult, faqResult] = await Promise.all([
    pool.query<Row[]>("SELECT * FROM site_settings"),
    pool.query<Row[]>(
      "SELECT * FROM faqs WHERE service_id IS NULL OR service_id = '' ORDER BY sort_order, question",
    ),
  ]);
  return {
    settings: toSettings(settingResult[0]),
    faqs: faqResult[0].map(toFaq),
  };
});

export async function saveHero(hero: Hero) {
  const connection = await getPool().getConnection();
  try {
    await connection.beginTransaction();
    await connection.query(
      `INSERT INTO hero (id, background_image, background_alt) VALUES (1, ?, ?)
       ON DUPLICATE KEY UPDATE background_image = VALUES(background_image),
         background_alt = VALUES(background_alt)`,
      [hero.backgroundImage, hero.backgroundAlt],
    );
    await connection.query("DELETE FROM hero_support_images");
    for (let index = 0; index < hero.supportImages.length; index += 1) {
      const item = hero.supportImages[index];
      await connection.query(
        "INSERT INTO hero_support_images (id, image, alt, sort_order) VALUES (?, ?, ?, ?)",
        [item.id, item.image, item.alt, index],
      );
    }
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

export async function saveTeamMember(member: TeamMember) {
  await getPool().query(
    `INSERT INTO team_members (id, name, role, photo, description, linkedin, sort_order, show_in_hero)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE name = VALUES(name), role = VALUES(role), photo = VALUES(photo),
       description = VALUES(description), linkedin = VALUES(linkedin),
       sort_order = VALUES(sort_order), show_in_hero = VALUES(show_in_hero)`,
    [
      member.id,
      member.name,
      member.role,
      member.photo,
      member.description,
      member.linkedin ?? "",
      member.order,
      member.showInHero ? 1 : 0,
    ],
  );
}

export async function deleteTeamMember(id: string) {
  await getPool().query("DELETE FROM team_members WHERE id = ?", [id]);
}

export async function saveBrand(brand: Brand) {
  await getPool().query(
    `INSERT INTO brands (id, name, logo, sort_order)
     VALUES (?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE name = VALUES(name), logo = VALUES(logo),
       sort_order = VALUES(sort_order)`,
    [brand.id, brand.name, brand.logo, brand.order],
  );
}

export async function deleteBrand(id: string) {
  await getPool().query("DELETE FROM brands WHERE id = ?", [id]);
}

export async function saveTeamGalleryImage(image: TeamGalleryImage) {
  await getPool().query(
    `INSERT INTO team_gallery (id, image, alt, sort_order)
     VALUES (?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE image = VALUES(image), alt = VALUES(alt),
       sort_order = VALUES(sort_order)`,
    [image.id, image.image, image.alt, image.order],
  );
}

export async function deleteTeamGalleryImage(id: string) {
  await getPool().query("DELETE FROM team_gallery WHERE id = ?", [id]);
}

export async function saveService(service: Service) {
  const connection = await getPool().getConnection();
  try {
    await connection.beginTransaction();
    await connection.query(
      `INSERT INTO services (id, slug, category, title, short_description, description, intro, content,
         highlights, related_service_id, image, image_alt, icon, labels, keywords, cta_label,
         cta_href, featured, visible, seo_title, seo_description, sort_order)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE slug = VALUES(slug), category = VALUES(category), title = VALUES(title),
         short_description = VALUES(short_description), description = VALUES(description),
         intro = VALUES(intro), content = VALUES(content), highlights = VALUES(highlights),
         related_service_id = VALUES(related_service_id), image = VALUES(image),
         image_alt = VALUES(image_alt), icon = VALUES(icon), labels = VALUES(labels),
         keywords = VALUES(keywords), cta_label = VALUES(cta_label),
         cta_href = VALUES(cta_href), featured = VALUES(featured), visible = VALUES(visible),
         seo_title = VALUES(seo_title), seo_description = VALUES(seo_description),
         sort_order = VALUES(sort_order)`,
      [
        service.id,
        service.slug,
        service.category,
        service.title,
        service.shortDescription,
        service.description,
        service.intro,
        service.content,
        JSON.stringify(service.highlights),
        service.relatedServiceId ?? null,
        service.image,
        service.imageAlt,
        service.icon,
        JSON.stringify(service.labels),
        service.keywords,
        service.ctaLabel,
        service.ctaHref,
        service.featured ? 1 : 0,
        service.visible ? 1 : 0,
        service.seoTitle,
        service.seoDescription,
        service.order,
      ],
    );

    await connection.query("DELETE FROM service_audiences WHERE service_id = ?", [
      service.id,
    ]);
    for (const audience of service.audiences) {
      await connection.query(
        "INSERT INTO service_audiences (service_id, audience) VALUES (?, ?)",
        [service.id, audience],
      );
    }

    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

export async function deleteService(id: string) {
  await getPool().query("DELETE FROM services WHERE id = ?", [id]);
}

export async function saveServiceCategory(
  category: ServiceCategory,
  previousName?: string,
) {
  const connection = await getPool().getConnection();
  try {
    await connection.beginTransaction();
    await connection.query(
      `INSERT INTO service_categories (id, name, sort_order) VALUES (?, ?, ?)
       ON DUPLICATE KEY UPDATE name = VALUES(name), sort_order = VALUES(sort_order)`,
      [category.id, category.name, category.order],
    );
    if (previousName && previousName !== category.name) {
      await connection.query(
        "UPDATE services SET category = ? WHERE category = ?",
        [category.name, previousName],
      );
    }
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

export async function deleteServiceCategory(id: string) {
  const connection = await getPool().getConnection();
  try {
    await connection.beginTransaction();
    const [rows] = await connection.query<Row[]>(
      "SELECT name FROM service_categories WHERE id = ?",
      [id],
    );
    const name = rows[0]?.name;
    if (name) {
      await connection.query("UPDATE services SET category = '' WHERE category = ?", [name]);
    }
    await connection.query("DELETE FROM service_categories WHERE id = ?", [id]);
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

export async function saveFaq(faq: Faq) {
  await getPool().query(
    `INSERT INTO faqs (id, service_id, category, question, answer, sort_order)
     VALUES (?, ?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE service_id = VALUES(service_id),
       category = VALUES(category),
       question = VALUES(question), answer = VALUES(answer),
       sort_order = VALUES(sort_order)`,
    [
      faq.id,
      faq.serviceId ?? null,
      faq.category ?? "",
      faq.question,
      faq.answer,
      faq.order,
    ],
  );
}

export async function deleteFaq(id: string) {
  await getPool().query("DELETE FROM faqs WHERE id = ?", [id]);
}

export async function saveSettings(settings: SiteSettings) {
  const entries: [string, string][] = [
    ["contact_email", settings.contactEmail],
    ["whatsapp_number", settings.whatsappNumber],
    ["whatsapp_display", settings.whatsappDisplay],
    ["hero_eyebrow", settings.heroEyebrow],
    ["hero_title", settings.heroTitle],
    ["hero_title_accent", settings.heroTitleAccent],
    ["hero_subheading", settings.heroSubheading],
    ["hero_paragraph", settings.heroParagraph],
    ["home_seo_title", settings.homeSeoTitle],
    ["home_seo_description", settings.homeSeoDescription],
    ["trust_title", settings.trustTitle],
    ["contact_address", settings.contactAddress],
    ["contact_address_url", settings.contactAddressUrl],
    ["contact_email_proposed", settings.contactEmailProposed],
    ["home_priority_title", settings.homePriorityTitle],
    ["home_priority_note", settings.homePriorityNote],
    ["home_services_title", settings.homeServicesTitle],
    ["home_services_intro", settings.homeServicesIntro],
    ["home_process_title", settings.homeProcessTitle],
    ["home_process_step1_title", settings.homeProcessStep1Title],
    ["home_process_step1_text", settings.homeProcessStep1Text],
    ["home_process_step2_title", settings.homeProcessStep2Title],
    ["home_process_step2_text", settings.homeProcessStep2Text],
    ["home_process_step3_title", settings.homeProcessStep3Title],
    ["home_process_step3_text", settings.homeProcessStep3Text],
    ["home_about_title", settings.homeAboutTitle],
    ["home_about_paragraph", settings.homeAboutParagraph],
    ["home_team_title", settings.homeTeamTitle],
    ["home_blog_title", settings.homeBlogTitle],
    ["home_blog_paragraph", settings.homeBlogParagraph],
    ["home_contact_title", settings.homeContactTitle],
    ["home_contact_paragraph", settings.homeContactParagraph],
    ["mission_title", settings.missionTitle],
    ["mission_text", settings.missionText],
    ["vision_title", settings.visionTitle],
    ["vision_text", settings.visionText],
    ["social_linkedin", settings.socialLinkedin],
    ["social_instagram", settings.socialInstagram],
    ["social_facebook", settings.socialFacebook],
    ["services_page_title", settings.servicesPageTitle],
    ["services_page_intro", settings.servicesPageIntro],
    ["services_seo_title", settings.servicesSeoTitle],
    ["services_seo_description", settings.servicesSeoDescription],
    ["blog_page_title", settings.blogPageTitle],
    ["blog_page_intro", settings.blogPageIntro],
    ["blog_seo_title", settings.blogSeoTitle],
    ["blog_seo_description", settings.blogSeoDescription],
    ["faqs_title", settings.faqsTitle],
    ["faqs_intro", settings.faqsIntro],
    ["faqs_seo_title", settings.faqsSeoTitle],
    ["faqs_seo_description", settings.faqsSeoDescription],
  ];

  const connection = await getPool().getConnection();
  try {
    await connection.beginTransaction();
    for (const [key, value] of entries) {
      await connection.query(
        `INSERT INTO site_settings (setting_key, setting_value) VALUES (?, ?)
         ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)`,
        [key, value],
      );
    }
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

export async function savePost(post: BlogPost) {
  await getPool().query(
    `INSERT INTO posts (id, slug, title, tag, excerpt, content, cover_image, cover_alt,
       published, published_at, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE slug = VALUES(slug), title = VALUES(title), tag = VALUES(tag),
       excerpt = VALUES(excerpt), content = VALUES(content),
       cover_image = VALUES(cover_image), cover_alt = VALUES(cover_alt),
       published = VALUES(published), published_at = VALUES(published_at),
       updated_at = VALUES(updated_at)`,
    [
      post.id,
      post.slug,
      post.title,
      post.tag,
      post.excerpt,
      post.content,
      post.coverImage,
      post.coverAlt,
      post.published ? 1 : 0,
      new Date(post.publishedAt),
      new Date(post.createdAt),
      new Date(post.updatedAt),
    ],
  );
}

export async function deletePost(id: string) {
  await getPool().query("DELETE FROM posts WHERE id = ?", [id]);
}

export async function createLead(
  data: Omit<Lead, "id" | "createdAt" | "status">,
): Promise<Lead> {
  const lead: Lead = {
    ...data,
    id: randomUUID(),
    createdAt: new Date().toISOString(),
    status: "new",
  };
  await getPool().query(
    `INSERT INTO leads (id, name, email, phone, company, service, message, status, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, 'new', ?)`,
    [
      lead.id,
      lead.name,
      lead.email,
      lead.phone,
      lead.company,
      lead.service,
      lead.message,
      new Date(lead.createdAt),
    ],
  );
  return lead;
}

export async function toggleLead(id: string) {
  await getPool().query(
    "UPDATE leads SET status = IF(status = 'new', 'read', 'new') WHERE id = ?",
    [id],
  );
}

export async function deleteLead(id: string) {
  await getPool().query("DELETE FROM leads WHERE id = ?", [id]);
}

export async function slugExists(slug: string, exceptId?: string) {
  const [rows] = await getPool().query<RowDataPacket[]>(
    "SELECT 1 FROM posts WHERE slug = ? AND id <> ? LIMIT 1",
    [slug, exceptId ?? ""],
  );
  return rows.length > 0;
}

export async function serviceSlugExists(slug: string, exceptId?: string) {
  const [rows] = await getPool().query<RowDataPacket[]>(
    "SELECT 1 FROM services WHERE slug = ? AND id <> ? LIMIT 1",
    [slug, exceptId ?? ""],
  );
  return rows.length > 0;
}

export function sortTeam(team: TeamMember[]) {
  return [...team].sort((a, b) => a.order - b.order || a.name.localeCompare(b.name));
}

export function sortBrands(brands: Brand[]) {
  return [...brands].sort((a, b) => a.order - b.order || a.name.localeCompare(b.name));
}

export function sortTeamGallery(images: TeamGalleryImage[]) {
  return [...images].sort((a, b) => a.order - b.order || a.id.localeCompare(b.id));
}

export function sortServices(services: Service[]) {
  return [...services].sort(
    (a, b) => a.order - b.order || a.title.localeCompare(b.title),
  );
}

export function sortPosts(posts: BlogPost[]) {
  return [...posts].sort((a, b) => {
    const left = new Date(a.publishedAt).getTime();
    const right = new Date(b.publishedAt).getTime();
    return right - left || a.title.localeCompare(b.title);
  });
}

export function getPublishedPosts(posts: BlogPost[]) {
  return sortPosts(posts.filter((post) => post.published));
}

export function sortFaqs(faqs: Faq[]) {
  return [...faqs].sort((a, b) => a.order - b.order || a.question.localeCompare(b.question));
}

export function faqsForService(faqs: Faq[], serviceId: string) {
  return sortFaqs(faqs.filter((faq) => faq.serviceId === serviceId));
}

export function groupFaqsByCategory(faqs: Faq[]) {
  const groups = new Map<string, Faq[]>();
  for (const faq of sortFaqs(faqs)) {
    const key = faq.category?.trim() || "Consultas generales";
    const current = groups.get(key) ?? [];
    current.push(faq);
    groups.set(key, current);
  }
  return Array.from(groups.entries()).map(([category, items]) => ({
    category,
    faqs: items,
  }));
}

export function getFeaturedServices(services: Service[]) {
  const featured = sortServices(services.filter((service) => service.featured));
  return featured.length > 0 ? featured.slice(0, 3) : sortServices(services).slice(0, 3);
}

export function groupServicesByCategory(
  services: Service[],
  categories: ServiceCategory[] = DEFAULT_SERVICE_CATEGORIES.map((name, index) => ({
    id: `category-default-${index + 1}`,
    name,
    order: index + 1,
  })),
) {
  const ordered = sortServices(services);
  const names = categories.map((category) => category.name);
  const groups = [
    ...categories.map((category) => ({
      category: category.name,
      services: ordered.filter((service) => service.category === category.name),
    })),
    ...Array.from(new Set(ordered.map((service) => service.category)))
      .filter((category) => category && !names.includes(category))
      .sort((a, b) => a.localeCompare(b))
      .map((category) => ({
        category,
        services: ordered.filter((service) => service.category === category),
      })),
  ].filter((group) => group.services.length > 0);

  const uncategorized = ordered.filter((service) => !service.category);
  if (uncategorized.length > 0) groups.push({ category: "", services: uncategorized });
  return groups;
}
