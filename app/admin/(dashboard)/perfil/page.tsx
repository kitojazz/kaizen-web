import AdminNotice from "@/components/admin/AdminNotice";
import PageHeader from "@/components/admin/PageHeader";
import SubmitButton from "@/components/admin/SubmitButton";
import { updateProfileAction } from "@/app/admin/users-actions";
import { requireAdmin } from "@/lib/auth";
import { PERMISSION_MODULES } from "@/lib/permissions";

export const dynamic = "force-dynamic";

export default async function AdminProfilePage({
  searchParams,
}: {
  searchParams?: { notice?: string; message?: string; required?: string };
}) {
  const session = await requireAdmin({ allowPendingPassword: true });
  const mustChange = session.mustChangePassword;

  return (
    <div className="space-y-7">
      <PageHeader
        eyebrow="Mi cuenta"
        title="Mi perfil y contraseña"
        description="Actualizá tus datos personales y elegí una contraseña segura. Tu rol, estado y permisos son administrados exclusivamente por el Super Admin."
      />

      <AdminNotice notice={searchParams?.notice} message={searchParams?.message} />

      {mustChange ? (
        <div className="rounded-[22px] border border-[#f3d9a4] bg-[#fff9ed] p-5">
          <p className="text-[12px] font-extrabold text-[#92400e]">
            Necesitás establecer tu propia contraseña
          </p>
          <p className="mt-1 text-[11px] leading-5 text-[#92400e]">
            Por seguridad, completá el formulario de abajo con tu contraseña actual y elegí una nueva
            de al menos 10 caracteres para acceder al resto del panel.
          </p>
        </div>
      ) : null}

      <div className="grid gap-5 lg:grid-cols-[1.3fr_.7fr]">
        <form
          action={updateProfileAction}
          className="space-y-4 rounded-[24px] border border-line bg-white p-5 sm:p-6"
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="profile-firstName" className="field-label">
                Nombre
              </label>
              <input
                id="profile-firstName"
                name="firstName"
                required
                defaultValue={session.firstName}
                className="field-input"
              />
            </div>
            <div>
              <label htmlFor="profile-lastName" className="field-label">
                Apellido
              </label>
              <input
                id="profile-lastName"
                name="lastName"
                defaultValue={session.lastName}
                className="field-input"
              />
            </div>
            <div>
              <label htmlFor="profile-username" className="field-label">
                Nombre de usuario
              </label>
              <input
                id="profile-username"
                name="username"
                required
                defaultValue={session.username}
                className="field-input"
              />
            </div>
            <div>
              <label htmlFor="profile-email" className="field-label">
                Correo electrónico
              </label>
              <input
                id="profile-email"
                name="email"
                type="email"
                required
                defaultValue={session.email}
                className="field-input"
              />
            </div>
          </div>

          <div className="border-t border-line pt-4">
            <h2 className="font-display text-[15px] font-extrabold text-ink">
              Cambiar contraseña
            </h2>
            <p className="mt-0.5 text-[10.5px] text-muted">
              Dejá los campos nuevos vacíos si solo querés actualizar tus datos personales.
            </p>
            <div className="mt-3 space-y-4">
              <div>
                <label htmlFor="profile-current" className="field-label">
                  Contraseña actual {mustChange ? "(obligatoria)" : "(para guardar cambios)"}
                </label>
                <input
                  id="profile-current"
                  name="currentPassword"
                  type="password"
                  required={mustChange}
                  autoComplete="current-password"
                  className="field-input"
                />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="profile-new" className="field-label">
                    Nueva contraseña
                  </label>
                  <input
                    id="profile-new"
                    name="newPassword"
                    type="password"
                    minLength={mustChange ? 10 : undefined}
                    required={mustChange}
                    autoComplete="new-password"
                    className="field-input"
                  />
                </div>
                <div>
                  <label htmlFor="profile-confirm" className="field-label">
                    Confirmar nueva contraseña
                  </label>
                  <input
                    id="profile-confirm"
                    name="confirmPassword"
                    type="password"
                    minLength={mustChange ? 10 : undefined}
                    required={mustChange}
                    autoComplete="new-password"
                    className="field-input"
                  />
                </div>
              </div>
            </div>
          </div>

          <SubmitButton className="btn btn-primary" pendingText="Guardando...">
            Guardar cambios
          </SubmitButton>
        </form>

        <aside className="space-y-4 rounded-[24px] border border-line bg-white p-5 sm:p-6">
          <div>
            <p className="text-[9.5px] font-extrabold uppercase tracking-[0.12em] text-muted">
              Rol asignado
            </p>
            <p className="mt-1 font-display text-[18px] font-extrabold text-ink">
              {session.isSuperAdmin ? "Super Admin" : "Empleado"}
            </p>
          </div>
          <div className="border-t border-line pt-4">
            <p className="text-[9.5px] font-extrabold uppercase tracking-[0.12em] text-muted">
              {session.isSuperAdmin ? "Acceso" : "Permisos habilitados"}
            </p>
            {session.isSuperAdmin ? (
              <p className="mt-2 text-[11.5px] leading-5 text-body">
                Acceso completo a todas las secciones, usuarios, roles y seguridad.
              </p>
            ) : session.permissions.size === 0 ? (
              <p className="mt-2 text-[11.5px] leading-5 text-body">
                Todavía no tenés permisos asignados. Comunicáte con el administrador principal.
              </p>
            ) : (
              <ul className="mt-2 space-y-2">
                {PERMISSION_MODULES.map((module) => {
                  const granted = module.actions.filter((action) =>
                    session.permissions.has(`${module.key}.${action}`),
                  );
                  if (granted.length === 0) return null;
                  return (
                    <li key={module.key} className="text-[11px] text-body">
                      <span className="font-bold text-ink">{module.label}:</span>{" "}
                      {granted.join(", ")}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
