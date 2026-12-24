import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import AdminNotice from "@/components/admin/AdminNotice";
import SubmitButton from "@/components/admin/SubmitButton";
import { ArrowRight, ShieldCheck } from "@/components/icons";
import { acceptInvitationAction } from "@/app/admin/users-actions";
import { getPool, toIso } from "@/lib/db";
import { hashToken } from "@/lib/tokens";
import { formatDateTime } from "@/lib/utils";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Completar invitación | Kaizen",
  robots: { index: false, follow: false },
};

export default async function AcceptInvitationPage({
  params,
  searchParams,
}: {
  params: { token: string };
  searchParams?: { notice?: string; message?: string };
}) {
  const [rows] = await getPool().query(
    `SELECT email, first_name, last_name, expires_at
       FROM invitations
      WHERE token_hash = ? AND used_at IS NULL AND revoked_at IS NULL
        AND expires_at > UTC_TIMESTAMP(3)
      LIMIT 1`,
    [hashToken(params.token)],
  );
  const invitation = (rows as {
    email: string;
    first_name: string;
    last_name: string;
    expires_at: string;
  }[])[0];

  return (
    <main className="grid min-h-screen place-items-center bg-[linear-gradient(145deg,#eaf4ff_0%,#f8fbff_52%,#e5f0fc_100%)] px-5 py-10">
      <div className="w-full max-w-[460px]">
        <div className="mb-6 flex flex-col items-center text-center">
          <span className="grid h-16 w-16 place-items-center rounded-[22px] border border-white bg-white shadow-[0_20px_45px_-30px_rgba(12,20,34,.55)]">
            <Image src="/images/kaizen-symbol.png" alt="Kaizen" width={44} height={44} className="h-11 w-11 object-contain" />
          </span>
          <p className="mt-4 font-display text-[24px] font-extrabold tracking-[-0.045em] text-ink">
            Kaizen
          </p>
        </div>

        <div className="rounded-[28px] border border-line bg-white p-6 shadow-[0_34px_80px_-56px_rgba(12,20,34,.55)] sm:p-8">
          <div className="flex items-start gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-mist text-blue">
              <ShieldCheck className="h-5 w-5" />
            </span>
            <div>
              <h1 className="font-display text-[23px] font-extrabold leading-tight tracking-[-0.035em] text-ink">
                {invitation ? "Completá tu registro" : "Enlace no disponible"}
              </h1>
              <p className="mt-1 text-[12px] leading-5 text-body">
                {invitation
                  ? `Hola ${invitation.first_name}, elegí tu nombre de usuario y contraseña para acceder al panel.`
                  : "Este enlace de invitación no es válido, ya fue utilizado o venció. Solicitá uno nuevo al administrador principal."}
              </p>
            </div>
          </div>

          <div className="mt-5">
            <AdminNotice notice={searchParams?.notice} message={searchParams?.message} />
          </div>

          {invitation ? (
            <form action={acceptInvitationAction} className="mt-5 space-y-4">
              <input type="hidden" name="token" value={params.token} />
              <div className="rounded-2xl border border-line bg-[#f9fcff] p-3 text-[11px] text-body">
                <p>
                  <span className="font-bold text-ink">Correo invitado:</span> {invitation.email}
                </p>
                <p className="mt-0.5 text-muted">
                  Vence el {formatDateTime(toIso(invitation.expires_at))} · un solo uso
                </p>
              </div>
              <div>
                <label htmlFor="invite-username" className="field-label">
                  Elegí tu nombre de usuario
                </label>
                <input
                  id="invite-username"
                  name="username"
                  required
                  minLength={3}
                  maxLength={40}
                  pattern="[a-zA-Z0-9._-]+"
                  placeholder="nombre.apellido"
                  className="field-input"
                />
              </div>
              <div>
                <label htmlFor="invite-password" className="field-label">
                  Contraseña
                </label>
                <input
                  id="invite-password"
                  name="password"
                  type="password"
                  required
                  minLength={10}
                  autoComplete="new-password"
                  className="field-input"
                />
              </div>
              <div>
                <label htmlFor="invite-confirm" className="field-label">
                  Confirmar contraseña
                </label>
                <input
                  id="invite-confirm"
                  name="confirmPassword"
                  type="password"
                  required
                  minLength={10}
                  autoComplete="new-password"
                  className="field-input"
                />
              </div>
              <SubmitButton className="btn btn-primary w-full" pendingText="Creando cuenta...">
                Crear mi acceso
                <ArrowRight className="h-[18px] w-[18px]" />
              </SubmitButton>
            </form>
          ) : null}
        </div>

        <div className="mt-5 text-center">
          <Link href="/admin/login" className="text-[11px] font-semibold text-body hover:text-blue-text">
            Volver al ingreso
          </Link>
        </div>
      </div>
    </main>
  );
}
