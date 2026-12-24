import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import AdminNotice from "@/components/admin/AdminNotice";
import SubmitButton from "@/components/admin/SubmitButton";
import { ArrowRight, ShieldCheck } from "@/components/icons";
import { completePasswordResetAction } from "@/app/admin/users-actions";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Establecer nueva contraseña | Kaizen",
  robots: { index: false, follow: false },
};

export default function CompleteResetPage({
  params,
  searchParams,
}: {
  params: { token: string };
  searchParams?: { notice?: string; message?: string };
}) {
  return (
    <main className="grid min-h-screen place-items-center bg-[linear-gradient(145deg,#eaf4ff_0%,#f8fbff_52%,#e5f0fc_100%)] px-5 py-10">
      <div className="w-full max-w-[430px]">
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
                Nueva contraseña
              </h1>
              <p className="mt-1 text-[12px] leading-5 text-body">
                Elegí una contraseña de al menos 10 caracteres. El enlace se inutiliza al usarla.
              </p>
            </div>
          </div>

          <div className="mt-5">
            <AdminNotice notice={searchParams?.notice} message={searchParams?.message} />
          </div>

          <form action={completePasswordResetAction} className="mt-5 space-y-4">
            <input type="hidden" name="token" value={params.token} />
            <div>
              <label htmlFor="reset-password" className="field-label">
                Nueva contraseña
              </label>
              <input
                id="reset-password"
                name="password"
                type="password"
                required
                minLength={10}
                autoComplete="new-password"
                className="field-input"
              />
            </div>
            <div>
              <label htmlFor="reset-confirm" className="field-label">
                Confirmar contraseña
              </label>
              <input
                id="reset-confirm"
                name="confirmPassword"
                type="password"
                required
                minLength={10}
                autoComplete="new-password"
                className="field-input"
              />
            </div>
            <SubmitButton className="btn btn-primary w-full" pendingText="Guardando...">
              Guardar contraseña
              <ArrowRight className="h-[18px] w-[18px]" />
            </SubmitButton>
          </form>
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
