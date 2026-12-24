import type { BlogPost, Content, Faq, Service } from "@/lib/types";
import { normalizeText } from "@/lib/utils";

const STOPWORDS = new Set([
  "de",
  "del",
  "la",
  "el",
  "los",
  "las",
  "un",
  "una",
  "unos",
  "unas",
  "y",
  "o",
  "u",
  "en",
  "para",
  "por",
  "con",
  "sin",
  "al",
  "a",
  "que",
  "mi",
  "su",
]);

const SYNONYMS: Record<string, string[]> = {
  organico: ["organico", "organica", "organicos", "organicas", "ecologico"],
  organica: ["organico", "organica", "organicos", "organicas", "ecologico"],
  organicos: ["organico", "organica", "organicos", "organicas", "ecologico"],
  organicas: ["organico", "organica", "organicos", "organicas", "ecologico"],
  gluten: ["gluten", "alergeno", "alergenos", "celiaco", "celiacos", "celiaquia"],
  alergeno: ["alergeno", "alergenos", "gluten"],
  alergenos: ["alergeno", "alergenos", "gluten"],
  vehiculo: ["vehiculo", "vehiculos", "transporte", "camion", "camiones", "sigla"],
  vehiculos: ["vehiculo", "vehiculos", "transporte", "camion", "camiones", "sigla"],
  transporte: ["transporte", "vehiculo", "vehiculos", "sigla"],
  latu: ["latu", "sigla", "vehiculo", "vehiculos"],
  sigla: ["sigla", "latu", "vehiculo", "vehiculos"],
  mgap: ["mgap", "habilitacion", "registro"],
  runaev: ["runaev", "registro", "empresa", "habilitacion"],
  msp: ["msp", "ministerio", "salud"],
  rotulo: ["rotulo", "rotulado", "etiqueta", "etiquetas", "etiquetado"],
  rotulado: ["rotulo", "rotulado", "etiqueta", "etiquetas", "etiquetado"],
  etiqueta: ["etiqueta", "etiquetas", "rotulo", "rotulado", "etiquetado"],
  etiquetado: ["etiqueta", "etiquetas", "rotulo", "rotulado", "etiquetado"],
  habilitacion: ["habilitacion", "habilitaciones", "local", "locales", "runaev"],
  habilitaciones: ["habilitacion", "habilitaciones", "local", "locales", "runaev"],
  registro: ["registro", "registros", "registrar", "runaev", "producto", "productos"],
  producto: ["producto", "productos", "registro", "registros"],
  productos: ["producto", "productos", "registro", "registros"],
  residuo: ["residuo", "residuos", "ambiente", "ambiental"],
  residuos: ["residuo", "residuos", "ambiente", "ambiental"],
  ambiente: ["ambiente", "ambiental", "residuo", "residuos"],
  inocuidad: ["inocuidad", "haccp", "bpm", "poes", "peligro", "peligros"],
  haccp: ["haccp", "inocuidad", "bpm", "poes"],
  bpm: ["bpm", "poes", "haccp", "inocuidad"],
  poes: ["poes", "bpm", "haccp", "inocuidad"],
  direccion: ["direccion", "director", "tecnica", "tecnico"],
  tecnica: ["tecnica", "tecnico", "direccion"],
  tecnico: ["tecnica", "tecnico", "direccion", "asesoramiento", "consultoria"],
  analisis: ["analisis", "laboratorio", "ensayo", "ensayos", "plan", "planes"],
  laboratorio: ["laboratorio", "analisis", "ensayo", "ensayos"],
  ensayo: ["ensayo", "ensayos", "analisis", "laboratorio"],
  ensayos: ["ensayo", "ensayos", "analisis", "laboratorio"],
  capacitacion: ["capacitacion", "capacitaciones", "curso", "cursos", "formacion", "entrenamiento"],
  capacitaciones: ["capacitacion", "capacitaciones", "curso", "cursos", "formacion", "entrenamiento"],
  curso: ["curso", "cursos", "capacitacion", "capacitaciones", "formacion"],
  cursos: ["curso", "cursos", "capacitacion", "capacitaciones", "formacion"],
  formacion: ["formacion", "capacitacion", "capacitaciones", "curso", "cursos"],
  asesoramiento: ["asesoramiento", "asesoria", "consultoria", "tecnico"],
  asesoria: ["asesoria", "asesoramiento", "consultoria"],
  consultoria: ["consultoria", "asesoramiento", "asesoria", "tecnico"],
  importar: ["importar", "importacion", "importaciones", "importador", "importadores"],
  importacion: ["importar", "importacion", "importaciones", "importador", "importadores"],
  importador: ["importador", "importadores", "importar", "importacion"],
  importadores: ["importador", "importadores", "importar", "importacion"],
  exportar: ["exportar", "exportacion", "exportaciones"],
  exportacion: ["exportar", "exportacion", "exportaciones"],
};

export const searchChips = [
  "RUNAEV",
  "Rotulado",
  "Habilitación",
  "Orgánico",
  "Vehículos",
  "LATU",
  "Residuos",
  "HACCP",
];

const SEARCHABLE_HIDDEN_SLUGS = new Set([
  "planes-de-analisis",
  "capacitaciones",
  "asesoramiento-tecnico",
]);

export function isSearchableService(service: Pick<Service, "slug" | "visible">) {
  return service.visible || SEARCHABLE_HIDDEN_SLUGS.has(service.slug);
}

export type SearchResults = {
  services: Service[];
  faqs: Faq[];
  posts: BlogPost[];
  total: number;
  query: string;
};

function tokens(value: string) {
  return normalizeText(value)
    .split(" ")
    .filter((token) => token.length > 1 && !STOPWORDS.has(token));
}

function expand(token: string) {
  return SYNONYMS[token] ?? [token];
}

function scoreText(text: string, queryTokens: string[]) {
  const words = tokens(text);
  const wordSet = new Set(words);
  let matched = 0;
  for (const token of queryTokens) {
    const terms = expand(token);
    const hit = terms.some((term) => {
      if (wordSet.has(term)) return true;
      if (term.length < 3) return false;
      return words.some((word) => word.startsWith(term) || term.startsWith(word));
    });
    if (hit) matched += 1;
  }
  return matched;
}

function serviceText(service: Service) {
  return [
    service.title,
    service.category,
    service.shortDescription,
    service.description,
    service.intro,
    service.content,
    service.labels.join(" "),
    service.keywords,
    service.highlights.map((item) => `${item.title} ${item.description}`).join(" "),
  ].join(" ");
}

function faqText(faq: Faq) {
  return `${faq.question} ${faq.answer}`;
}

function postText(post: BlogPost) {
  return `${post.title} ${post.tag} ${post.excerpt} ${post.content}`;
}

export function matchesServiceQuery(service: Service, rawQuery: string) {
  const queryTokens = tokens(rawQuery);
  if (queryTokens.length === 0) return true;
  return scoreText(serviceText(service), queryTokens) > 0;
}

export function searchAll(content: Content, rawQuery: string): SearchResults {
  const query = rawQuery.trim();
  const queryTokens = tokens(query);
  if (queryTokens.length === 0) {
    return { services: [], faqs: [], posts: [], total: 0, query };
  }

  const searchableServices = content.services.filter((service) => isSearchableService(service));
  const visibleServiceIds = new Set(searchableServices.map((service) => service.id));
  const services = searchableServices
    .map((service) => ({ item: service, score: scoreText(serviceText(service), queryTokens) }))
    .filter((entry) => entry.score > 0);
  const faqs = content.faqs
    .filter((faq) => !faq.serviceId || visibleServiceIds.has(faq.serviceId))
    .map((faq) => ({ item: faq, score: scoreText(faqText(faq), queryTokens) }))
    .filter((entry) => entry.score > 0);
  const posts = content.posts
    .filter((post) => post.published)
    .map((post) => ({ item: post, score: scoreText(postText(post), queryTokens) }))
    .filter((entry) => entry.score > 0);

  const all = [...services, ...faqs, ...posts];
  const requiresAll = queryTokens.length > 1;
  const exact = requiresAll && all.some((entry) => entry.score === queryTokens.length);

  const keep = (entry: { score: number }) =>
    exact ? entry.score === queryTokens.length : entry.score > 0;

  return {
    services: services
      .filter(keep)
      .sort((a, b) => b.score - a.score || a.item.order - b.item.order)
      .map((entry) => entry.item),
    faqs: faqs
      .filter(keep)
      .sort((a, b) => b.score - a.score || a.item.order - b.item.order)
      .map((entry) => entry.item),
    posts: posts
      .filter(keep)
      .sort((a, b) => b.score - a.score)
      .map((entry) => entry.item),
    total: all.filter(keep).length,
    query,
  };
}
