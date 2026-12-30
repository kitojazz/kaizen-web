import Link from "next/link";
import { notFound } from "next/navigation";
import { revokeUserSessionsAction } from "@/app/admin/users-actions";
import AdminNotice from "@/components/admin/AdminNotice";
import ConfirmActionButton from "@/components/admin/ConfirmActionButton";
import EditUserForm from "@/components/admin/EditUserForm";
import PageHeader from "@/components/admin/PageHeader";
import { ArrowRight } from "@/components/icons";
import { requireSuperAdmin } from "@/lib/auth";
import { formatDateTime } from "@/lib/utils";
import { getUserById, listUsers, listUserSessions } from "@/lib/users";

export const dynamic = "force-dynamic";

export default async function AdminUserDetailPage({
  params,
  searchParams,
}: {
  params: { id: string };
  searchParams?: { notice?: string; message?: string };
}) {
  await requireSuperAdmin();
  const user = await getUserById(params.id);
  if (!user) notFound();
  const sessions = user.activeSessions > 0 ? await listUserSessions(user.id) : [];
  const isSuper = user.isSuperAdmin;
  const allUsers = await listUsers();
  const employees = allUsers
    .filter((item) => item.id !== user.id && !item.isSuperAdmin)
    .map((employee) => ({
      id: employee.id,
      label: `${employee.firstName} ${employee.lastName} (${employee.username})`,
      permissions: employee.permissions,
    }));

  return (
    <div className="space-y-7">
      <PageHeader
        eyebrow="Usuarios y permisos"
        title={`${user.firstName} ${user.lastName}`}
        description={
          isSuper
            ? "La cuenta Super Admin conserva siempre acceso completo a todas las secciones y no puede desactivarse."
            : "Editá los datos personales y la matriz individual de permisos. Los cambios tienen efecto inmediato."
        }
        action={
          <Link
            href="/admin/usuarios"
            className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-3.5 py-2 text-[10.5px] font-bold text-body transition hover:border-[#bdd4ea]"
          >
            Volver al listado
          </Link>
        }
      />

      <AdminNotice notice={searchParams?.notice} message={searchParams?.message} />

      <EditUserForm user={user} employees={employees} />

      {sessions.length > 0 ? (
        <section className="space-y-3 rounded-[24px] border border-line bg-white p-5 sm:p-6">
          <h2 className="font-display text-[16px] font-extrabold text-ink">
            Sesiones activas
          </h2>
          <div className="divide-y divide-line">
            {sessions.map((session) => (
              <div
                key={session.id}
                className="flex flex-wrap items-center justify-between gap-3 py-3"
              >
                <div className="text-[11px] text-body">
                  <p className="font-bold text-ink">
                    {session.ip} · {session.userAgent || "Navegador"}
                  </p>
                  <p className="mt-0.5 text-muted">
                    Ingreso: {formatDateTime(session.createdAt)} · Última actividad:{" "}
                    {formatDateTime(session.lastSeenAt)} · Vence:{" "}
                    {formatDateTime(session.expiresAt)}
                  </p>
                </div>
                <form action={revokeUserSessionsAction}>
                  <input type="hidden" name="id" value={user.id} />
                  <input type="hidden" name="sessionId" value={session.id} />
                  <ConfirmActionButton
                    message="¿Revocar esta sesión? El usuario deberá volver a iniciar sesión."
                    className="inline-flex items-center gap-1 rounded-full border border-[#f3c8c8] bg-[#fff5f5] px-3 py-1.5 text-[10px] font-bold text-[#b42318]"
                  >
                    Revocar
                    <ArrowRight className="h-3 w-3" />
                  </ConfirmActionButton>
                </form>
              </div>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
