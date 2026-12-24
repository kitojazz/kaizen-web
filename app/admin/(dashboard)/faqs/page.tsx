import { createFaq, deleteFaq, updateFaq } from "@/app/admin/actions";
import AdminNotice from "@/components/admin/AdminNotice";
import DeleteButton from "@/components/admin/DeleteButton";
import FaqCategoryInput from "@/components/admin/FaqCategoryInput";
import PageHeader from "@/components/admin/PageHeader";
import SubmitButton from "@/components/admin/SubmitButton";
import { Plus, Save } from "@/components/icons";
import { can, requirePermission } from "@/lib/auth";
import { getContent, groupFaqsByCategory, sortServices } from "@/lib/content";

export const dynamic = "force-dynamic";

export default async function AdminFaqsPage({
  searchParams,
}: {
  searchParams?: { notice?: string; message?: string };
}) {
  const session = await requirePermission("faqs.view", "/admin");
  const canCreate = can(session, "faqs.create");
  const canEdit = can(session, "faqs.edit");
  const canDelete = can(session, "faqs.delete");
  const content = await getContent();
  const groups = groupFaqsByCategory(content.faqs);
  const services = sortServices(content.services);
  const categories = Array.from(
    new Set(content.faqs.map((faq) => faq.category?.trim()).filter(Boolean)),
  );
  const categoryCounts = Object.fromEntries(
    groups.map(({ category, faqs }) => [category, faqs.length]),
  );

  return (
    <div className="space-y-7">
      <PageHeader
        eyebrow="Contenido"
        title="Preguntas frecuentes"
        description="Administrá las preguntas que se muestran en /preguntas-frecuentes. La categoría define el título de la sección."
      />

      <AdminNotice notice={searchParams?.notice} message={searchParams?.message} />

      {canCreate ? (
      <details
        id="nueva-pregunta"
        className="group rounded-[24px] border border-line bg-white"
      >
        <summary className="flex cursor-pointer list-none items-center justify-between gap-4 p-5 sm:p-6 [&::-webkit-details-marker]:hidden">
          <div>
            <h2 className="font-display text-[18px] font-extrabold tracking-[-0.03em] text-ink">
              Agregar pregunta
            </h2>
            <p className="mt-1 text-[11.5px] text-muted">
              Creá una pregunta y asignala a una categoría (sección).
            </p>
          </div>
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-mist text-blue transition group-open:rotate-45">
            <Plus className="h-5 w-5" />
          </span>
        </summary>

        <form action={createFaq} className="space-y-4 border-t border-line p-5 sm:p-6">
          <input type="hidden" name="redirectTo" value="/admin/faqs" />
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="field-label">
                Categoría / sección <span className="text-blue-text">*</span>
              </label>
              <FaqCategoryInput
                name="category"
                required
                list="faq-categories"
                placeholder="Ej. Consultas generales"
                defaultValue="Consultas generales"
                className="field-input"
                counts={categoryCounts}
                orderInputId="faq-order-new"
              />
              <p className="mt-1.5 text-[10.5px] leading-4 text-muted">
                Este texto se muestra como título de la sección en la página pública.
              </p>
            </div>
            <div>
              <label className="field-label">Servicio asociado (opcional)</label>
              <select name="serviceId" className="field-input">
                <option value="">Ninguno (pregunta general)</option>
                {services.map((service) => (
                  <option key={service.id} value={service.id}>
                    {service.title}
                  </option>
                ))}
              </select>
              <p className="mt-1.5 text-[10.5px] leading-4 text-muted">
                Si la asociás, también aparece en la ficha de ese servicio.
              </p>
            </div>
          </div>
          <div>
            <label className="field-label">
              Pregunta <span className="text-blue-text">*</span>
            </label>
            <input
              name="question"
              required
              maxLength={300}
              placeholder="¿Qué necesita para...?"
              className="field-input"
            />
          </div>
          <div>
            <label className="field-label">
              Respuesta <span className="text-blue-text">*</span>
            </label>
            <textarea
              name="answer"
              required
              rows={4}
              placeholder="Respuesta clara y concreta."
              className="field-input resize-y"
            />
          </div>
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <label className="field-label">Orden</label>
              <input
                id="faq-order-new"
                name="order"
                type="number"
                min={1}
                defaultValue={(categoryCounts["Consultas generales"] ?? 0) + 1}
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

      <datalist id="faq-categories">
        {categories.map((category) => (
          <option key={category} value={category} />
        ))}
      </datalist>

      <div className="space-y-6">
        {groups.map(({ category, faqs }) => (
          <section
            key={category}
            className="rounded-[24px] border border-line bg-white p-5 sm:p-6"
          >
            <div className="flex items-center justify-between gap-3 border-b border-line pb-4">
              <div>
                <p className="text-[10px] font-extrabold uppercase tracking-[0.12em] text-muted">
                  Categoría / sección
                </p>
                <h2 className="mt-1 font-display text-[20px] font-extrabold tracking-[-0.03em] text-ink">
                  {category}
                </h2>
              </div>
              <span className="rounded-full bg-mist px-3 py-1 text-[10.5px] font-bold text-blue-text">
                {faqs.length} {faqs.length === 1 ? "pregunta" : "preguntas"}
              </span>
            </div>

            <div className="mt-4 space-y-3">
              {faqs.map((faq) => {
                const service = services.find((item) => item.id === faq.serviceId);
                return canEdit || canDelete ? (
                  <details
                    key={faq.id}
                    className="rounded-2xl border border-line bg-[#f9fcff] p-4"
                  >
                    <summary className="cursor-pointer list-none [&::-webkit-details-marker]:hidden">
                      <p className="text-[12.5px] font-bold text-ink">{faq.question}</p>
                      <p className="mt-1 text-[10.5px] text-muted">
                        {service ? `Servicio: ${service.title}` : "Sin servicio asociado"}
                        {" · "}Orden {faq.order}
                      </p>
                    </summary>
                    {canEdit ? (
                    <form action={updateFaq} className="mt-4 space-y-3">
                      <input type="hidden" name="id" value={faq.id} />
                      <input type="hidden" name="redirectTo" value="/admin/faqs" />
                      <div className="grid gap-4 sm:grid-cols-2">
                        <div>
                          <label className="field-label">Categoría / sección</label>
                          <FaqCategoryInput
                            name="category"
                            required
                            list="faq-categories"
                            defaultValue={faq.category}
                            className="field-input"
                            counts={categoryCounts}
                            orderInputId={`faq-order-${faq.id}`}
                            currentCategory={faq.category}
                            currentOrder={faq.order}
                          />
                        </div>
                        <div>
                          <label className="field-label">Servicio asociado (opcional)</label>
                          <select
                            name="serviceId"
                            defaultValue={faq.serviceId ?? ""}
                            className="field-input"
                          >
                            <option value="">Ninguno (pregunta general)</option>
                            {services.map((s) => (
                              <option key={s.id} value={s.id}>
                                {s.title}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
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
                          rows={4}
                          defaultValue={faq.answer}
                          className="field-input resize-y"
                        />
                      </div>
                      <div className="flex flex-wrap items-end justify-between gap-3">
                        <div>
                          <label className="field-label">Orden</label>
                          <input
                            id={`faq-order-${faq.id}`}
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
                    {canDelete ? (
                    <form action={deleteFaq} className="mt-3 border-t border-line pt-3">
                      <input type="hidden" name="id" value={faq.id} />
                      <input type="hidden" name="redirectTo" value="/admin/faqs" />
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
                      <p className="mt-1 text-[10.5px] text-muted">
                        {service ? `Servicio: ${service.title}` : "Sin servicio asociado"}
                        {" · "}Orden {faq.order}
                      </p>
                    </div>
                  );
              })}
            </div>
          </section>
        ))}

        {groups.length === 0 && (
          <p className="rounded-2xl border border-dashed border-line bg-white p-6 text-[12px] text-body">
            No hay preguntas frecuentes cargadas todavía.
          </p>
        )}
      </div>
    </div>
  );
}
