import {
  createFaq,
  deleteFaq,
  updateFaq,
  updateSettings,
} from "@/app/admin/actions";
import AdminNotice from "@/components/admin/AdminNotice";
import DeleteButton from "@/components/admin/DeleteButton";
import PageHeader from "@/components/admin/PageHeader";
import SubmitButton from "@/components/admin/SubmitButton";
import { Plus, Save } from "@/components/icons";
import { can, requirePermission } from "@/lib/auth";
import { getContent, sortFaqs } from "@/lib/content";

export const dynamic = "force-dynamic";

export default async function AdminSitePage({
  searchParams,
}: {
  searchParams?: { notice?: string; message?: string };
}) {
  const session = await requirePermission("settings.view", "/admin");
  const canEditSettings = can(session, "settings.edit");
  const canFaqCreate = can(session, "faqs.create");
  const canFaqEdit = can(session, "faqs.edit");
  const canFaqDelete = can(session, "faqs.delete");
  const content = await getContent();
  const { settings } = content;
  const faqs = sortFaqs(content.faqs.filter((faq) => !faq.serviceId));

  return (
    <div className="space-y-7">
      <PageHeader
        eyebrow="Contenido"
        title="Textos del sitio"
        description="Correo de contacto, WhatsApp, textos principales y SEO de la portada. También podés administrar las preguntas frecuentes generales."
      />

      <AdminNotice notice={searchParams?.notice} message={searchParams?.message} />

      {canEditSettings ? (
      <form
        action={updateSettings}
        className="rounded-[24px] border border-line bg-white p-5 sm:p-6"
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="contactEmail" className="field-label">
              Correo de contacto
            </label>
            <input
              id="contactEmail"
              name="contactEmail"
              type="email"
              required
              defaultValue={settings.contactEmail}
              className="field-input"
            />
          </div>
          <div>
            <label htmlFor="whatsappNumber" className="field-label">
              WhatsApp (solo números, con código de país)
            </label>
            <input
              id="whatsappNumber"
              name="whatsappNumber"
              required
              defaultValue={settings.whatsappNumber}
              placeholder="59899082776"
              className="field-input"
            />
          </div>
          <div>
            <label htmlFor="whatsappDisplay" className="field-label">
              WhatsApp visible
            </label>
            <input
              id="whatsappDisplay"
              name="whatsappDisplay"
              required
              defaultValue={settings.whatsappDisplay}
              placeholder="+598 99 082 776"
              className="field-input"
            />
          </div>
          <div>
            <label htmlFor="trustTitle" className="field-label">
              Título de la franja de marcas
            </label>
            <input
              id="trustTitle"
              name="trustTitle"
              required
              defaultValue={settings.trustTitle}
              className="field-input"
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="contactAddress" className="field-label">
              Dirección visible en contacto y footer
            </label>
            <input
              id="contactAddress"
              name="contactAddress"
              required
              defaultValue={settings.contactAddress}
              className="field-input"
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="contactAddressUrl" className="field-label">
              Enlace del mapa
            </label>
            <input
              id="contactAddressUrl"
              name="contactAddressUrl"
              defaultValue={settings.contactAddressUrl}
              className="field-input"
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="contactEmailProposed" className="field-label">
              Correo propuesto (pendiente de validación, no se usa en la web)
            </label>
            <input
              id="contactEmailProposed"
              name="contactEmailProposed"
              type="email"
              defaultValue={settings.contactEmailProposed}
              className="field-input"
            />
            <p className="mt-1 text-[11px] leading-4 text-muted">
              Se guarda para revisión. El correo vigente sigue siendo el campo
              “Correo de contacto”.
            </p>
          </div>
          <div className="sm:col-span-2 border-t border-line pt-4">
            <label htmlFor="heroEyebrow" className="field-label">
              Hero: antetítulo
            </label>
            <input
              id="heroEyebrow"
              name="heroEyebrow"
              required
              defaultValue={settings.heroEyebrow}
              className="field-input"
            />
          </div>
          <div>
            <label htmlFor="heroTitle" className="field-label">
              H1 principal: línea blanca
            </label>
            <input
              id="heroTitle"
              name="heroTitle"
              required
              defaultValue={settings.heroTitle}
              className="field-input"
            />
          </div>
          <div>
            <label htmlFor="heroTitleAccent" className="field-label">
              H1 principal: línea celeste
            </label>
            <input
              id="heroTitleAccent"
              name="heroTitleAccent"
              required
              defaultValue={settings.heroTitleAccent}
              className="field-input"
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="heroSubheading" className="field-label">
              H2 comercial
            </label>
            <input
              id="heroSubheading"
              name="heroSubheading"
              required
              defaultValue={settings.heroSubheading}
              className="field-input"
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="heroParagraph" className="field-label">
              Hero: párrafo descriptivo
            </label>
            <textarea
              id="heroParagraph"
              name="heroParagraph"
              required
              rows={3}
              defaultValue={settings.heroParagraph}
              className="field-input resize-y"
            />
          </div>
          <div className="sm:col-span-2 border-t border-line pt-4">
            <label htmlFor="homeSeoTitle" className="field-label">
              Título SEO (portada)
            </label>
            <input
              id="homeSeoTitle"
              name="homeSeoTitle"
              required
              defaultValue={settings.homeSeoTitle}
              className="field-input"
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="homeSeoDescription" className="field-label">
              Metadescripción (portada)
            </label>
            <textarea
              id="homeSeoDescription"
              name="homeSeoDescription"
              required
              rows={2}
              defaultValue={settings.homeSeoDescription}
              className="field-input resize-y"
            />
          </div>

          <div className="sm:col-span-2 border-t border-line pt-4">
            <h2 className="font-display text-[17px] font-extrabold tracking-[-0.03em] text-ink">
              Portada
            </h2>
            <p className="mt-1 text-[11px] text-muted">
              Textos de las secciones de inicio. Si un campo se deja vacío, se usa el texto por defecto.
            </p>
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="homePriorityTitle" className="field-label">
              Tarjeta del hero: título
            </label>
            <input
              id="homePriorityTitle"
              name="homePriorityTitle"
              defaultValue={settings.homePriorityTitle}
              className="field-input"
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="homePriorityNote" className="field-label">
              Tarjeta del hero: texto de apoyo
            </label>
            <textarea
              id="homePriorityNote"
              name="homePriorityNote"
              rows={2}
              defaultValue={settings.homePriorityNote}
              className="field-input resize-y"
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="homeServicesTitle" className="field-label">
              Sección servicios: título
            </label>
            <input
              id="homeServicesTitle"
              name="homeServicesTitle"
              defaultValue={settings.homeServicesTitle}
              className="field-input"
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="homeServicesIntro" className="field-label">
              Sección servicios: introducción
            </label>
            <textarea
              id="homeServicesIntro"
              name="homeServicesIntro"
              rows={2}
              defaultValue={settings.homeServicesIntro}
              className="field-input resize-y"
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="homeProcessTitle" className="field-label">
              Sección proceso: título
            </label>
            <input
              id="homeProcessTitle"
              name="homeProcessTitle"
              defaultValue={settings.homeProcessTitle}
              className="field-input"
            />
          </div>
          {[1, 2, 3].map((step) => (
            <div key={step} className="sm:col-span-2 grid gap-3 rounded-2xl border border-line p-4 sm:grid-cols-2">
              <div>
                <label htmlFor={`homeProcessStep${step}Title`} className="field-label">
                  Paso {step}: título
                </label>
                <input
                  id={`homeProcessStep${step}Title`}
                  name={`homeProcessStep${step}Title`}
                  defaultValue={
                    settings[
                      `homeProcessStep${step}Title` as keyof typeof settings
                    ]
                  }
                  className="field-input"
                />
              </div>
              <div>
                <label htmlFor={`homeProcessStep${step}Text`} className="field-label">
                  Paso {step}: texto
                </label>
                <textarea
                  id={`homeProcessStep${step}Text`}
                  name={`homeProcessStep${step}Text`}
                  rows={2}
                  defaultValue={
                    settings[
                      `homeProcessStep${step}Text` as keyof typeof settings
                    ]
                  }
                  className="field-input resize-y"
                />
              </div>
            </div>
          ))}
          <div className="sm:col-span-2">
            <label htmlFor="homeAboutTitle" className="field-label">
              Sección nosotros: título
            </label>
            <input
              id="homeAboutTitle"
              name="homeAboutTitle"
              defaultValue={settings.homeAboutTitle}
              className="field-input"
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="homeAboutParagraph" className="field-label">
              Sección nosotros: párrafo
            </label>
            <textarea
              id="homeAboutParagraph"
              name="homeAboutParagraph"
              rows={3}
              defaultValue={settings.homeAboutParagraph}
              className="field-input resize-y"
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="homeTeamTitle" className="field-label">
              Sección equipo: título
            </label>
            <input
              id="homeTeamTitle"
              name="homeTeamTitle"
              defaultValue={settings.homeTeamTitle}
              className="field-input"
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="homeBlogTitle" className="field-label">
              Sección blog: título
            </label>
            <input
              id="homeBlogTitle"
              name="homeBlogTitle"
              defaultValue={settings.homeBlogTitle}
              className="field-input"
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="homeBlogParagraph" className="field-label">
              Sección blog: introducción
            </label>
            <textarea
              id="homeBlogParagraph"
              name="homeBlogParagraph"
              rows={2}
              defaultValue={settings.homeBlogParagraph}
              className="field-input resize-y"
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="homeContactTitle" className="field-label">
              Sección contacto: título
            </label>
            <input
              id="homeContactTitle"
              name="homeContactTitle"
              defaultValue={settings.homeContactTitle}
              className="field-input"
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="homeContactParagraph" className="field-label">
              Sección contacto: párrafo
            </label>
            <textarea
              id="homeContactParagraph"
              name="homeContactParagraph"
              rows={2}
              defaultValue={settings.homeContactParagraph}
              className="field-input resize-y"
            />
          </div>

          <div className="sm:col-span-2 border-t border-line pt-4">
            <h2 className="font-display text-[17px] font-extrabold tracking-[-0.03em] text-ink">
              Misión, visión y redes
            </h2>
          </div>
          <div>
            <label htmlFor="missionTitle" className="field-label">
              Título de misión
            </label>
            <input
              id="missionTitle"
              name="missionTitle"
              defaultValue={settings.missionTitle}
              className="field-input"
            />
          </div>
          <div>
            <label htmlFor="visionTitle" className="field-label">
              Título de visión
            </label>
            <input
              id="visionTitle"
              name="visionTitle"
              defaultValue={settings.visionTitle}
              className="field-input"
            />
          </div>
          <div>
            <label htmlFor="missionText" className="field-label">
              Texto de misión
            </label>
            <textarea
              id="missionText"
              name="missionText"
              rows={3}
              defaultValue={settings.missionText}
              className="field-input resize-y"
            />
          </div>
          <div>
            <label htmlFor="visionText" className="field-label">
              Texto de visión
            </label>
            <textarea
              id="visionText"
              name="visionText"
              rows={3}
              defaultValue={settings.visionText}
              className="field-input resize-y"
            />
          </div>
          <div>
            <label htmlFor="socialLinkedin" className="field-label">
              LinkedIn
            </label>
            <input
              id="socialLinkedin"
              name="socialLinkedin"
              type="url"
              defaultValue={settings.socialLinkedin}
              placeholder="https://..."
              className="field-input"
            />
          </div>
          <div>
            <label htmlFor="socialInstagram" className="field-label">
              Instagram
            </label>
            <input
              id="socialInstagram"
              name="socialInstagram"
              type="url"
              defaultValue={settings.socialInstagram}
              placeholder="https://..."
              className="field-input"
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="socialFacebook" className="field-label">
              Facebook
            </label>
            <input
              id="socialFacebook"
              name="socialFacebook"
              type="url"
              defaultValue={settings.socialFacebook}
              placeholder="https://..."
              className="field-input"
            />
          </div>

          <div className="sm:col-span-2 border-t border-line pt-4">
            <h2 className="font-display text-[17px] font-extrabold tracking-[-0.03em] text-ink">
              Páginas y SEO
            </h2>
          </div>
          <div>
            <label htmlFor="servicesPageTitle" className="field-label">
              Servicios: título
            </label>
            <input
              id="servicesPageTitle"
              name="servicesPageTitle"
              defaultValue={settings.servicesPageTitle}
              className="field-input"
            />
          </div>
          <div>
            <label htmlFor="servicesSeoTitle" className="field-label">
              Servicios: título SEO
            </label>
            <input
              id="servicesSeoTitle"
              name="servicesSeoTitle"
              defaultValue={settings.servicesSeoTitle}
              className="field-input"
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="servicesPageIntro" className="field-label">
              Servicios: introducción
            </label>
            <textarea
              id="servicesPageIntro"
              name="servicesPageIntro"
              rows={2}
              defaultValue={settings.servicesPageIntro}
              className="field-input resize-y"
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="servicesSeoDescription" className="field-label">
              Servicios: metadescripción
            </label>
            <textarea
              id="servicesSeoDescription"
              name="servicesSeoDescription"
              rows={2}
              defaultValue={settings.servicesSeoDescription}
              className="field-input resize-y"
            />
          </div>
          <div>
            <label htmlFor="blogPageTitle" className="field-label">
              Blog: título
            </label>
            <input
              id="blogPageTitle"
              name="blogPageTitle"
              defaultValue={settings.blogPageTitle}
              className="field-input"
            />
          </div>
          <div>
            <label htmlFor="blogSeoTitle" className="field-label">
              Blog: título SEO
            </label>
            <input
              id="blogSeoTitle"
              name="blogSeoTitle"
              defaultValue={settings.blogSeoTitle}
              className="field-input"
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="blogPageIntro" className="field-label">
              Blog: introducción
            </label>
            <textarea
              id="blogPageIntro"
              name="blogPageIntro"
              rows={2}
              defaultValue={settings.blogPageIntro}
              className="field-input resize-y"
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="blogSeoDescription" className="field-label">
              Blog: metadescripción
            </label>
            <textarea
              id="blogSeoDescription"
              name="blogSeoDescription"
              rows={2}
              defaultValue={settings.blogSeoDescription}
              className="field-input resize-y"
            />
          </div>
          <div>
            <label htmlFor="faqsTitle" className="field-label">
              Preguntas frecuentes: título
            </label>
            <input
              id="faqsTitle"
              name="faqsTitle"
              defaultValue={settings.faqsTitle}
              className="field-input"
            />
          </div>
          <div>
            <label htmlFor="faqsSeoTitle" className="field-label">
              Preguntas frecuentes: título SEO
            </label>
            <input
              id="faqsSeoTitle"
              name="faqsSeoTitle"
              defaultValue={settings.faqsSeoTitle}
              className="field-input"
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="faqsIntro" className="field-label">
              Preguntas frecuentes: introducción
            </label>
            <textarea
              id="faqsIntro"
              name="faqsIntro"
              rows={2}
              defaultValue={settings.faqsIntro}
              className="field-input resize-y"
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="faqsSeoDescription" className="field-label">
              Preguntas frecuentes: metadescripción
            </label>
            <textarea
              id="faqsSeoDescription"
              name="faqsSeoDescription"
              rows={2}
              defaultValue={settings.faqsSeoDescription}
              className="field-input resize-y"
            />
          </div>
        </div>
        <div className="mt-5 flex justify-end">
          <SubmitButton>
            <Save className="h-4 w-4" />
            Guardar textos
          </SubmitButton>
        </div>
      </form>
      ) : (
        <div className="rounded-[24px] border border-line bg-white p-6 text-[12px] text-body">
          Tenés permiso para ver los textos del sitio pero no para editarlos.
        </div>
      )}

      <section className="rounded-[24px] border border-line bg-white p-5 sm:p-6">
        <div>
          <h2 className="font-display text-[19px] font-extrabold tracking-[-0.03em] text-ink">
            Preguntas frecuentes generales
          </h2>
          <p className="mt-1 text-[11.5px] leading-5 text-muted">
            Se muestran en la página de servicios y en el buscador. Las preguntas de cada
            ficha se editan dentro de cada servicio.
          </p>
        </div>

        <div className="mt-5 space-y-3">
          {faqs.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-line bg-[#f9fcff] p-5 text-[12px] text-body">
              Todavía no hay preguntas generales.
            </p>
          ) : (
            faqs.map((faq) => (
              canFaqEdit || canFaqDelete ? (
              <details
                key={faq.id}
                className="rounded-2xl border border-line bg-[#f9fcff] p-4"
              >
                <summary className="cursor-pointer list-none text-[12.5px] font-bold text-ink [&::-webkit-details-marker]:hidden">
                  {faq.question}
                </summary>
                {canFaqEdit ? (
                <form action={updateFaq} className="mt-3 space-y-3">
                  <input type="hidden" name="id" value={faq.id} />
                  <input type="hidden" name="redirectTo" value="/admin/sitio" />
                  <div>
                    <label className="field-label">Pregunta</label>
                    <input
                      name="question"
                      required
                      maxLength={300}
                      defaultValue={faq.question}
                      className="field-input"
                    />
                  </div>
                  <div>
                    <label className="field-label">Respuesta</label>
                    <textarea
                      name="answer"
                      required
                      rows={3}
                      defaultValue={faq.answer}
                      className="field-input resize-y"
                    />
                  </div>
                  <div className="flex flex-wrap items-end justify-between gap-3">
                    <div>
                      <label className="field-label">Orden</label>
                      <input
                        name="order"
                        type="number"
                        min={1}
                        defaultValue={faq.order}
                        className="field-input w-28"
                      />
                    </div>
                    <SubmitButton>
                      <Save className="h-4 w-4" />
                      Guardar pregunta
                    </SubmitButton>
                  </div>
                </form>
                ) : null}
                {canFaqDelete ? (
                <form action={deleteFaq} className="mt-3 border-t border-line pt-3">
                  <input type="hidden" name="id" value={faq.id} />
                  <input type="hidden" name="redirectTo" value="/admin/sitio" />
                  <DeleteButton
                    label="Eliminar pregunta"
                    message={`¿Eliminar la pregunta “${faq.question}”?`}
                  />
                </form>
                ) : null}
              </details>
              ) : (
                <div key={faq.id} className="rounded-2xl border border-line bg-[#f9fcff] p-4">
                  <p className="text-[12.5px] font-bold text-ink">{faq.question}</p>
                </div>
              )
            ))
          )}
        </div>

        {canFaqCreate ? (
        <details className="group mt-5 rounded-2xl border border-dashed border-line bg-white p-4">
          <summary className="flex cursor-pointer list-none items-center gap-2 text-[12px] font-bold text-blue-text [&::-webkit-details-marker]:hidden">
            <Plus className="h-4 w-4" />
            Agregar pregunta general
          </summary>
          <form action={createFaq} className="mt-4 space-y-3">
            <input type="hidden" name="redirectTo" value="/admin/sitio" />
            <div>
              <label className="field-label">Pregunta</label>
              <input
                name="question"
                required
                maxLength={300}
                placeholder="¿Trabajan en todo el país?"
                className="field-input"
              />
            </div>
            <div>
              <label className="field-label">Respuesta</label>
              <textarea
                name="answer"
                required
                rows={3}
                placeholder="Respuesta breve y concreta."
                className="field-input resize-y"
              />
            </div>
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <label className="field-label">Orden</label>
                <input
                  name="order"
                  type="number"
                  min={1}
                  defaultValue={faqs.length + 1}
                  className="field-input w-28"
                />
              </div>
              <SubmitButton pendingText="Agregando...">
                <Plus className="h-4 w-4" />
                Agregar pregunta
              </SubmitButton>
            </div>
          </form>
        </details>
        ) : null}
      </section>
    </div>
  );
}
