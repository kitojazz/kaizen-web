import type { Metadata } from "next";
import Link from "next/link";
import Footer from "@/components/Footer";
import Header from "@/components/Header";
import { ArrowRight, Sparkle } from "@/components/icons";
import { getContent, groupFaqsByCategory, sortServices } from "@/lib/content";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const { settings } = await getContent();
  return {
    title: settings.faqsSeoTitle,
    description: settings.faqsSeoDescription,
  };
}

export default async function FaqsPage() {
  const content = await getContent();
  const { settings } = content;
  const visibleServices = sortServices(content.services).filter(
    (service) => service.visible,
  );
  const visibleServiceIds = new Set(visibleServices.map((service) => service.id));
  const serviceByTitle = new Map(
    visibleServices.map((service) => [service.title.trim(), service]),
  );
  const visibleFaqs = content.faqs.filter(
    (faq) => !faq.serviceId || visibleServiceIds.has(faq.serviceId),
  );
  const groups = groupFaqsByCategory(visibleFaqs);

  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: visibleFaqs.map((faq) => ({
      "@type": "Question",
      name: faq.question,
      acceptedAnswer: { "@type": "Answer", text: faq.answer },
    })),
  };

  return (
    <>
      <a href="#contenido" className="skip-link">
        Saltar al contenido
      </a>
      <Header />
      <main id="contenido" tabIndex={-1} className="outline-none">
        <section className="border-b border-line bg-[linear-gradient(180deg,#f4f8fd,#eaf3fc)] pb-12 pt-10 sm:pb-16 sm:pt-14">
          <div className="shell">
            <nav aria-label="Migas de pan" className="mb-5">
              <Link
                href="/"
                className="inline-flex items-center gap-1.5 text-[10.5px] font-extrabold uppercase tracking-[0.1em] text-muted transition hover:text-blue-text"
              >
                Inicio
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </nav>
            <div className="eyebrow">Preguntas frecuentes</div>
            <h1 className="mt-4 max-w-[760px] font-display text-[clamp(42px,6vw,70px)] font-extrabold leading-[0.98] tracking-[-0.05em] text-ink">
              {settings.faqsTitle}
            </h1>
            <p className="mt-5 max-w-[640px] text-[15.5px] leading-7 text-body">
              {settings.faqsIntro}
            </p>
          </div>
        </section>

        <section className="py-14 sm:py-16 lg:py-20">
          <div className="shell max-w-[980px]">
            {(() => {
              const general = groups.find((g) => g.category === "Consultas generales");
              const rest = groups.filter((g) => g.category !== "Consultas generales");
              return (
                <>
                  {general && (
                    <div>
                      <div className="eyebrow">Consultas generales</div>
                      <div className="navy-surface mt-5 divide-y divide-white/10">
                        {general.faqs.map((faq) => (
                          <details key={faq.id} className="group px-5 py-4 sm:px-6">
                            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[14.5px] font-bold leading-6 text-white [&::-webkit-details-marker]:hidden">
                              {faq.question}
                              <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full border border-white/15 text-celeste transition group-open:rotate-45">
                                <span className="text-[16px] leading-none">+</span>
                              </span>
                            </summary>
                            <p className="mt-3 max-w-[760px] text-[13.5px] leading-6 text-navy-soft">
                              {faq.answer}
                            </p>
                          </details>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className={general ? "mt-12 space-y-10" : "space-y-10"}>
                    {rest.map(({ category, faqs }, index) => {
                      const linkedService = serviceByTitle.get(category);
                      return (
                        <section key={`${category}-${index}`} aria-labelledby={`faq-cat-${index}`}>
                          <div className="flex flex-wrap items-end justify-between gap-2 border-b border-line pb-3">
                            <h2
                              id={`faq-cat-${index}`}
                              className="font-display text-[24px] font-extrabold tracking-[-0.035em] text-ink"
                            >
                              {category}
                            </h2>
                            {linkedService && (
                              <Link
                                href={`/servicios/${linkedService.slug}`}
                                className="inline-flex items-center gap-1.5 text-[11px] font-bold text-blue-text transition hover:gap-2.5"
                              >
                                Ver servicio
                                <ArrowRight className="h-3.5 w-3.5" />
                              </Link>
                            )}
                          </div>
                          <div className="mt-4 divide-y divide-line rounded-2xl border border-line bg-white px-5">
                            {faqs.map((faq) => (
                              <details key={faq.id} className="group py-4">
                                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[14px] font-bold leading-6 text-ink [&::-webkit-details-marker]:hidden">
                                  {faq.question}
                                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full border border-line text-blue-text transition group-open:rotate-45">
                                    <span className="text-[16px] leading-none">+</span>
                                  </span>
                                </summary>
                                <p className="mt-3 max-w-[760px] text-[13px] leading-6 text-body">
                                  {faq.answer}
                                </p>
                              </details>
                            ))}
                          </div>
                        </section>
                      );
                    })}
                  </div>
                </>
              );
            })()}

            <div className="navy-surface mt-12 flex flex-col items-start justify-between gap-4 p-6 sm:flex-row sm:items-center">
              <div className="flex items-start gap-3">
                <Sparkle className="mt-0.5 h-5 w-5 shrink-0 text-celeste" />
                <p className="text-[13px] leading-6 text-navy-soft">
                  ¿No encuentra su consulta? Escríbanos y la revisamos con
                  criterio técnico.
                </p>
              </div>
              <Link href="/#contacto" className="btn btn-primary btn-sm">
                Hablar con Kaizen
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </section>
      </main>
      <Footer />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(faqSchema).replace(/</g, "\\u003c"),
        }}
      />
    </>
  );
}
