import AdminNotice from "@/components/admin/AdminNotice";
import PageHeader from "@/components/admin/PageHeader";
import { requireSuperAdmin } from "@/lib/auth";
import { PERMISSION_MODULES } from "@/lib/permissions";
import { formatDateTime } from "@/lib/utils";
import { listActivityLogs } from "@/lib/users";

export const dynamic = "force-dynamic";

const SECTION_LABELS: Record<string, string> = {
  usuarios: "Usuarios y permisos",
  seguridad: "Seguridad y acceso",
  ...Object.fromEntries(PERMISSION_MODULES.map((module) => [module.key, module.label])),
};

const ACTION_LABELS: Record<string, string> = {
  create: "Crear",
  edit: "Editar",
  delete: "Eliminar",
  publish: "Publicar",
  view: "Ver",
  login: "Iniciar sesión",
  logout: "Cerrar sesión",
  login_failed: "Intento fallido de ingreso",
  user_created: "Usuario creado",
  invitation_created: "Invitación creada",
  invitation_regenerated: "Invitación regenerada",
  invitation_revoked: "Invitación revocada",
  invitation_accepted: "Invitación aceptada",
  permissions_updated: "Permisos actualizados",
  activate: "Cuenta activada",
  deactivate: "Cuenta desactivada",
  password_reset_link: "Enlace de restablecimiento generado",
  password_reset_requested: "Recuperación solicitada",
  password_reset_completed: "Contraseña restablecida",
  password_changed: "Contraseña cambiada",
  profile_updated: "Perfil actualizado",
  sessions_revoked: "Sesiones revocadas",
};

export default async function AdminActivityPage({
  searchParams,
}: {
  searchParams?: { notice?: string; message?: string };
}) {
  await requireSuperAdmin();
  const logs = await listActivityLogs(150);

  return (
    <div className="space-y-7">
      <PageHeader
        eyebrow="Seguridad y acceso"
        title="Registro de actividad"
        description="Consulta qué usuario realizó cada acción, en qué sección y cuándo. No se registran contraseñas ni tokens."
      />
      <AdminNotice notice={searchParams?.notice} message={searchParams?.message} />

      <div className="overflow-x-auto rounded-[24px] border border-line bg-white">
        <table className="w-full min-w-[700px] border-collapse text-left">
          <thead>
            <tr className="border-b border-line bg-[#f9fcff] text-[9.5px] font-extrabold uppercase tracking-[0.08em] text-muted">
              <th className="px-4 py-3">Usuario</th>
              <th className="px-4 py-3">Sección</th>
              <th className="px-4 py-3">Acción</th>
              <th className="px-4 py-3">Referencia</th>
              <th className="px-4 py-3">Fecha y hora</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line text-[11.5px]">
            {logs.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-body">
                  Todavía no hay actividad registrada.
                </td>
              </tr>
            ) : (
              logs.map((log) => (
                <tr key={log.id}>
                  <td className="px-4 py-3">
                    <p className="font-bold text-ink">{log.actorName || "Sistema"}</p>
                    <p className="text-[10px] text-muted">{log.actorEmail}</p>
                  </td>
                  <td className="px-4 py-3 font-semibold text-body">
                    {SECTION_LABELS[log.section] ?? log.section}
                  </td>
                  <td className="px-4 py-3 text-body">
                    {ACTION_LABELS[log.action] ?? log.action}
                  </td>
                  <td className="px-4 py-3 text-muted">{log.target || "—"}</td>
                  <td className="px-4 py-3 text-muted">{formatDateTime(log.createdAt)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
