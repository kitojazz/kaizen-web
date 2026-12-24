import Image from "next/image";
import { updateHero } from "@/app/admin/actions";
import AdminNotice from "@/components/admin/AdminNotice";
import ImageField from "@/components/admin/ImageField";
import PageHeader from "@/components/admin/PageHeader";
import SubmitButton from "@/components/admin/SubmitButton";
import { Save } from "@/components/icons";
import { can, requirePermission } from "@/lib/auth";
import { getContent, sortTeam } from "@/lib/content";

export const dynamic = "force-dynamic";

export default async function AdminHeroPage({
  searchParams,
}: {
  searchParams?: { notice?: string; message?: string };
}) {
  const session = await requirePermission("hero.view", "/admin");
  const canEdit = can(session, "hero.edit");
  const canTeamEdit = can(session, "team.edit");
  const content = await getContent();
  const { hero } = content;
  const team = sortTeam(content.team);

  return (
    <div className="space-y-7">
      <PageHeader
        eyebrow="Contenido"
        title="Hero principal"
        description="Cambiá la imagen de fondo de la primera sección y elegí qué integrantes del equipo aparecen como imágenes de apoyo."
      />

      <AdminNotice notice={searchParams?.notice} message={searchParams?.message} />

      {canEdit ? (
      <form
        action={updateHero}
        className="rounded-[24px] border border-line bg-white p-5 sm:p-6"
      >
        <div className="grid gap-6 lg:grid-cols-[1.15fr_.85fr]">
          <div>
            <ImageField
              name="backgroundImage"
              label="Imagen de fondo del hero"
              current={hero.backgroundImage}
              required
              aspect="aspect-[16/9]"
              help="Recomendado: 2200 × 1240 px o superior, horizontal. Se convierte a WebP automáticamente."
            />
            <div className="mt-4">
              <label htmlFor="backgroundAlt" className="field-label">
                Texto alternativo
              </label>
              <input
                id="backgroundAlt"
                name="backgroundAlt"
                maxLength={220}
                defaultValue={hero.backgroundAlt}
                placeholder="Descripción de la imagen para accesibilidad"
                className="field-input"
              />
              <p className="mt-1.5 text-[10.5px] leading-4 text-muted">
                Describí lo que se ve en la imagen, no el mensaje comercial.
              </p>
            </div>
          </div>

          <aside className="rounded-2xl border border-line bg-[#f8fbfe] p-4">
            <h2 className="text-[12px] font-extrabold uppercase tracking-[0.1em] text-ink">
              Cómo se ve
            </h2>
            <ul className="mt-3 space-y-2.5 text-[11px] leading-5 text-body">
              <li>La imagen ocupa todo el panel principal con un overlay oscuro.</li>
              <li>El texto y los botones se muestran sobre la zona izquierda.</li>
              <li>Evitá poner detalles importantes en el extremo izquierdo.</li>
              <li>Las imágenes de apoyo se muestran debajo del mensaje principal.</li>
            </ul>
          </aside>
        </div>

        <div className="mt-8 border-t border-line pt-6">
          <div>
            <h2 className="font-display text-[19px] font-extrabold tracking-[-0.03em] text-ink">
              Imágenes de apoyo (equipo)
            </h2>
            <p className="mt-1 text-[11.5px] leading-5 text-muted">
              Estas imágenes son las fotos de los integrantes del equipo. Elegí cuáles se
              muestran en el hero de la portada (se muestran hasta 4, en el orden del equipo).
              Para cambiar la foto o el nombre, editá el integrante en{" "}
              <a href="/admin/equipo" className="font-semibold text-blue-text underline underline-offset-2">
                Equipo
              </a>
              .
            </p>
          </div>

          <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {team.map((member) => (
              <label
                key={member.id}
                className={`relative flex cursor-pointer gap-3 rounded-2xl border p-3.5 transition ${
                  member.showInHero
                    ? "border-blue/30 bg-[#f4f9ff] ring-1 ring-blue/20"
                    : "border-line bg-[#f9fcff] opacity-80"
                }`}
              >
                <input type="hidden" name="memberId" value={member.id} />
                <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-mist">
                  {member.photo ? (
                    <Image
                      src={member.photo}
                      alt={member.name}
                      fill
                      sizes="64px"
                      className="object-cover object-[50%_25%]"
                    />
                  ) : null}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[12px] font-bold text-ink">{member.name}</p>
                  <p className="mt-0.5 line-clamp-2 text-[10.5px] leading-4 text-muted">
                    {member.role}
                  </p>
                  {canTeamEdit ? (
                    <div className="mt-2 flex items-center gap-2">
                      <input
                        type="checkbox"
                        name={`showInHero_${member.id}`}
                        defaultChecked={member.showInHero}
                        className="h-4 w-4"
                      />
                      <span className="text-[10.5px] font-semibold text-body">
                        Mostrar en hero
                      </span>
                    </div>
                  ) : null}
                </div>
              </label>
            ))}
            {team.length === 0 && (
              <p className="text-[12px] text-muted">
                No hay integrantes cargados. Agregalos en{" "}
                <a href="/admin/equipo" className="font-semibold text-blue-text underline underline-offset-2">
                  Equipo
                </a>
                .
              </p>
            )}
          </div>
        </div>

        <div className="mt-6 flex justify-end">
          <SubmitButton>
            <Save className="h-4 w-4" />
            Guardar hero
          </SubmitButton>
        </div>
      </form>
      ) : (
        <div className="rounded-[24px] border border-line bg-white p-6">
          <div className="relative aspect-[16/7] overflow-hidden rounded-2xl bg-[#e8f1fa]">
            <Image
              src={hero.backgroundImage}
              alt="Imagen de fondo del hero"
              fill
              sizes="(max-width: 1200px) 100vw, 1100px"
              className="object-cover"
            />
          </div>
          <p className="mt-4 text-[12px] text-body">
            Tenés permiso para ver el hero pero no para editarlo.
          </p>
        </div>
      )}
    </div>
  );
}
