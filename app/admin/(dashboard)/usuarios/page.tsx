import Link from "next/link";
import {
  revokeInvitationAction,
  regenerateInvitationAction,
  resetUserPasswordAction,
  revokeUserSessionsAction,
  toggleUserActiveAction,
} from "@/app/admin/users-actions";
import AdminNotice from "@/components/admin/AdminNotice";
import ConfirmActionButton from "@/components/admin/ConfirmActionButton";
import CopyLinkButton from "@/components/admin/CopyLinkButton";
import CreateUserForm from "@/components/admin/CreateUserForm";
import PageHeader from "@/components/admin/PageHeader";
import { Pencil, ShieldCheck } from "@/components/icons";
import { requireSuperAdmin } from "@/lib/auth";
import { formatDateTime } from "@/lib/utils";
import { listInvitations, listUsers } from "@/lib/users";

export const dynamic = "force-dynamic";

export default async function AdminUsersPage({
  searchParams,
}: {
  searchParams?: {
    notice?: string;
    message?: string;
    inviteLink?: string;
    resetLink?: string;
  };
}) {
  await requireSuperAdmin();
  const [users, invitations] = await Promise.all([listUsers(), listInvitations()]);

  return (
    <div className="space-y-7">
      <PageHeader
        eyebrow="Seguridad y acceso"
        title="Usuarios y permisos"
        description="Creá cuentas individuales para el equipo Kaizen y definí exactamente qué puede hacer cada persona dentro del panel."
        action={
          <span className="inline-flex items-center gap-2 rounded-full border border-line bg-white px-4 py-2.5 text-[10.5px] font-bold text-body">
            <ShieldCheck className="h-4 w-4 text-blue" />
            {users.length} cuentas · {users.filter((u) => u.isActive).length} activas
          </span>
        }
      />

      <AdminNotice notice={searchParams?.notice} message={searchParams?.message} />

      {searchParams?.inviteLink || searchParams?.resetLink ? (
        <div className="rounded-[22px] border border-[#b9d7f3] bg-[#f1f8ff] p-5">
          <p className="text-[12px] font-extrabold text-ink">
            Enlace privado generado
          </p>
          <p className="mt-1 text-[11px] leading-5 text-body">
            Copiá este enlace y enviásolo al empleado por un canal privado. Es de un solo uso y vence automáticamente.
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <code className="min-w-0 flex-1 truncate rounded-xl border border-line bg-white px-3 py-2 text-[11px] text-body">
              {searchParams.inviteLink || searchParams.resetLink}
            </code>
            <CopyLinkButton value={searchParams.inviteLink || searchParams.resetLink || ""} />
          </div>
        </div>
      ) : null}

      <CreateUserForm />

      <section className="space-y-3">
        <h2 className="font-display text-[18px] font-extrabold tracking-[-0.02em] text-ink">
          Cuentas del panel
        </h2>

        <div className="overflow-x-auto rounded-[24px] border border-line bg-white">
          <table className="w-full min-w-[920px] border-collapse text-left">
            <thead>
              <tr className="border-b border-line bg-[#f9fcff] text-[9.5px] font-extrabold uppercase tracking-[0.08em] text-muted">
                <th className="px-4 py-3">Nombre y apellido</th>
                <th className="px-4 py-3">Usuario</th>
                <th className="px-4 py-3">Correo</th>
                <th className="px-4 py-3">Rol</th>
                <th className="px-4 py-3">Estado</th>
                <th className="px-4 py-3">Creación</th>
                <th className="px-4 py-3">Último acceso</th>
                <th className="px-4 py-3 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line text-[11.5px]">
              {users.map((user) => (
                <tr key={user.id} className="align-top">
                  <td className="px-4 py-3.5">
                    <p className="font-bold text-ink">
                      {user.firstName} {user.lastName}
                    </p>
                    {user.mustChangePassword ? (
                      <p className="mt-0.5 text-[9.5px] font-semibold text-[#b45309]">
                        Debe cambiar su contraseña
                      </p>
                    ) : null}
                    {user.activeSessions > 0 ? (
                      <p className="mt-0.5 text-[9.5px] text-muted">
                        {user.activeSessions} sesión(es) activa(s)
                      </p>
                    ) : null}
                  </td>
                  <td className="px-4 py-3.5 font-semibold text-body">{user.username}</td>
                  <td className="px-4 py-3.5 text-body">{user.email}</td>
                  <td className="px-4 py-3.5">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-1 text-[9.5px] font-extrabold ${
                        user.isSuperAdmin
                          ? "bg-navy text-white"
                          : "bg-mist text-blue-text"
                      }`}
                    >
                      {user.isSuperAdmin ? "Super Admin" : "Empleado"}
                    </span>
                    <p className="mt-1 text-[9.5px] text-muted">
                      {user.isSuperAdmin ? "Acceso completo" : `${user.permissions.length} permisos`}
                    </p>
                  </td>
                  <td className="px-4 py-3.5">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[9.5px] font-extrabold ${
                        user.isActive
                          ? "bg-[#e7f7ee] text-[#167a43]"
                          : "bg-[#f1f3f6] text-[#64748b]"
                      }`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          user.isActive ? "bg-[#167a43]" : "bg-[#94a3b8]"
                        }`}
                      />
                      {user.isActive ? "Activo" : "Inactivo"}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 text-muted">{formatDateTime(user.createdAt)}</td>
                  <td className="px-4 py-3.5 text-muted">
                    {user.lastLoginAt ? formatDateTime(user.lastLoginAt) : "Nunca"}
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="flex flex-wrap justify-end gap-1.5">
                      <Link
                        href={`/admin/usuarios/${user.id}`}
                        className="inline-flex items-center gap-1 rounded-full border border-line bg-white px-2.5 py-1.5 text-[10px] font-bold text-ink transition hover:border-[#bdd4ea]"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        Editar
                      </Link>
                      <form action={resetUserPasswordAction}>
                        <input type="hidden" name="id" value={user.id} />
                        <ConfirmActionButton
                          message={`¿Generar un enlace de restablecimiento de contraseña para ${user.firstName} ${user.lastName}?`}
                          className="rounded-full border border-line bg-white px-2.5 py-1.5 text-[10px] font-bold text-body transition hover:border-[#bdd4ea]"
                        >
                          Restablecer contraseña
                        </ConfirmActionButton>
                      </form>
                      {user.activeSessions > 0 ? (
                        <form action={revokeUserSessionsAction}>
                          <input type="hidden" name="id" value={user.id} />
                          <ConfirmActionButton
                            message={`¿Revocar todas las sesiones activas de ${user.firstName} ${user.lastName}?`}
                            className="rounded-full border border-line bg-white px-2.5 py-1.5 text-[10px] font-bold text-body transition hover:border-[#bdd4ea]"
                          >
                            Revocar sesiones
                          </ConfirmActionButton>
                        </form>
                      ) : null}
                      {!user.isSuperAdmin ? (
                        <form action={toggleUserActiveAction}>
                          <input type="hidden" name="id" value={user.id} />
                          <input
                            type="hidden"
                            name="activate"
                            value={user.isActive ? "0" : "1"}
                          />
                          <ConfirmActionButton
                            message={
                              user.isActive
                                ? `¿Desactivar la cuenta de ${user.firstName} ${user.lastName}? Se cerrarán sus sesiones de inmediato.`
                                : `¿Activar la cuenta de ${user.firstName} ${user.lastName}?`
                            }
                            className={`rounded-full px-2.5 py-1.5 text-[10px] font-bold transition ${
                              user.isActive
                                ? "border border-[#f3c8c8] bg-[#fff5f5] text-[#b42318] hover:bg-[#ffeaea]"
                                : "border border-line bg-[#e7f7ee] text-[#167a43] hover:border-[#a7dec0]"
                            }`}
                          >
                            {user.isActive ? "Desactivar" : "Activar"}
                          </ConfirmActionButton>
                        </form>
                      ) : null}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {invitations.length > 0 ? (
        <section className="space-y-3">
          <h2 className="font-display text-[18px] font-extrabold tracking-[-0.02em] text-ink">
            Invitaciones pendientes
          </h2>
          <div className="divide-y divide-line rounded-[24px] border border-line bg-white">
            {invitations.map((invitation) => (
              <div
                key={invitation.id}
                className="flex flex-wrap items-center justify-between gap-3 px-5 py-4"
              >
                <div>
                  <p className="text-[12px] font-bold text-ink">
                    {invitation.firstName} {invitation.lastName} · {invitation.email}
                  </p>
                  <p className="mt-0.5 text-[10.5px] text-muted">
                    {invitation.permissions.length} permisos · vence el{" "}
                    {formatDateTime(invitation.expiresAt)}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <form action={regenerateInvitationAction}>
                    <input type="hidden" name="id" value={invitation.id} />
                    <ConfirmActionButton
                      message="¿Revocar el enlace anterior y generar uno nuevo?"
                      className="rounded-full border border-line bg-white px-3 py-1.5 text-[10px] font-bold text-blue-text transition hover:border-[#bdd4ea]"
                    >
                      Regenerar enlace
                    </ConfirmActionButton>
                  </form>
                  <form action={revokeInvitationAction}>
                    <input type="hidden" name="id" value={invitation.id} />
                    <ConfirmActionButton
                      message={`¿Revocar la invitación de ${invitation.email}?`}
                      className="rounded-full border border-[#f3c8c8] bg-[#fff5f5] px-3 py-1.5 text-[10px] font-bold text-[#b42318]"
                    >
                      Revocar
                    </ConfirmActionButton>
                  </form>
                </div>
              </div>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
