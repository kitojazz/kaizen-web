import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import AdminNav from "@/components/admin/AdminNav";
import { ExternalLink, LogOut, ShieldCheck } from "@/components/icons";
import { logoutAction } from "@/app/admin/actions";
import { requireAdmin } from "@/lib/auth";
import { getContent } from "@/lib/content";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Panel de administración | Kaizen",
  robots: { index: false, follow: false },
};

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const session = await requireAdmin({ allowPendingPassword: true });

  if (session.mustChangePassword) {
    return (
      <div className="min-h-screen bg-[#f3f7fc]">
        <header className="bg-navy px-4 py-3 text-white">
          <div className="mx-auto flex w-full max-w-[1180px] items-center justify-between gap-4">
            <Link href="/admin/perfil" className="flex items-center gap-2.5">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-white">
                <Image
                  src="/images/kaizen-symbol.png"
                  alt=""
                  width={26}
                  height={26}
                  className="h-6 w-6 object-contain"
                />
              </span>
              <span>
                <span className="block font-display text-[16px] font-extrabold tracking-[-0.04em]">
                  Kaizen
                </span>
                <span className="block text-[7px] font-extrabold uppercase tracking-[0.18em] text-[#7ccbff]">
                  Administración
                </span>
              </span>
            </Link>
            <div className="flex items-center gap-3">
              <span className="hidden text-[11px] font-semibold text-[#9fb1c8] sm:inline">
                {session.fullName}
              </span>
              <form action={logoutAction}>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/15 px-3 py-1.5 text-[10.5px] font-bold text-white/85 transition hover:bg-white/10"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Cerrar sesión
                </button>
              </form>
            </div>
          </div>
        </header>
        <main className="mx-auto w-full max-w-[940px] px-4 py-6 sm:px-6 lg:py-10">
          {children}
        </main>
      </div>
    );
  }

  const content = await getContent();
  const canViewLeads = session.isSuperAdmin || session.permissions.has("leads.view");
  const unread = canViewLeads
    ? content.leads.filter((lead) => lead.status === "new").length
    : 0;

  return (
    <div className="min-h-screen bg-[#f3f7fc] lg:flex">
      <aside className="sticky top-0 hidden h-screen w-[264px] shrink-0 flex-col bg-navy lg:flex">
        <div className="border-b border-white/10 px-6 py-6">
          <Link href="/admin" className="flex items-center gap-3">
            <span className="grid h-11 w-11 place-items-center rounded-2xl bg-white">
              <Image
                src="/images/kaizen-symbol.png"
                alt=""
                width={32}
                height={32}
                className="h-8 w-8 object-contain"
              />
            </span>
            <span>
              <span className="block font-display text-[19px] font-extrabold tracking-[-0.04em] text-white">
                Kaizen
              </span>
              <span className="mt-0.5 block text-[8px] font-extrabold uppercase tracking-[0.2em] text-[#7ccbff]">
                Administración
              </span>
            </span>
          </Link>
        </div>

        <div className="flex-1 overflow-y-auto py-5">
          <AdminNav
            unread={unread}
            permissions={Array.from(session.permissions)}
            isSuperAdmin={session.isSuperAdmin}
          />
        </div>

        <div className="border-t border-white/10 p-3">
          <Link
            href="/admin/perfil"
            className="flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-[11.5px] font-semibold text-[#9fb1c8] transition hover:bg-white/[0.06] hover:text-white"
          >
            <ShieldCheck className="h-4 w-4" />
            Mi perfil
          </Link>
          <Link
            href="/"
            target="_blank"
            className="flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-[11.5px] font-semibold text-[#9fb1c8] transition hover:bg-white/[0.06] hover:text-white"
          >
            <ExternalLink className="h-4 w-4" />
            Ver sitio público
          </Link>
          <div className="mt-2 rounded-2xl bg-white/[0.055] p-3">
            <p className="truncate px-1 text-[11px] font-bold text-white">
              {session.fullName}
            </p>
            <p className="truncate px-1 text-[10px] font-semibold text-[#9fb1c8]">
              {session.isSuperAdmin ? "Super Admin" : session.username} · {session.email}
            </p>
            <form action={logoutAction} className="mt-2">
              <button
                type="submit"
                className="flex w-full items-center gap-2 rounded-xl px-2 py-2 text-[11px] font-bold text-white/80 transition hover:bg-white/10 hover:text-white"
              >
                <LogOut className="h-4 w-4" />
                Cerrar sesión
              </button>
            </form>
          </div>
        </div>
      </aside>

      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-40 bg-navy px-4 py-3 lg:hidden">
          <div className="flex items-center justify-between">
            <Link href="/admin" className="flex items-center gap-2.5">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-white">
                <Image
                  src="/images/kaizen-symbol.png"
                  alt=""
                  width={26}
                  height={26}
                  className="h-6 w-6 object-contain"
                />
              </span>
              <span>
                <span className="block font-display text-[16px] font-extrabold text-white">
                  Kaizen
                </span>
                <span className="block text-[7px] font-extrabold uppercase tracking-[0.18em] text-[#7ccbff]">
                  Administración
                </span>
              </span>
            </Link>
            <div className="flex items-center gap-1">
              <Link
                href="/admin/perfil"
                aria-label="Mi perfil"
                className="grid h-9 w-9 place-items-center rounded-full text-white/75 transition hover:bg-white/10 hover:text-white"
              >
                <ShieldCheck className="h-[18px] w-[18px]" />
              </Link>
              <Link
                href="/"
                target="_blank"
                aria-label="Ver sitio público"
                className="grid h-9 w-9 place-items-center rounded-full text-white/75 transition hover:bg-white/10 hover:text-white"
              >
                <ExternalLink className="h-[18px] w-[18px]" />
              </Link>
              <form action={logoutAction}>
                <button
                  type="submit"
                  aria-label="Cerrar sesión"
                  className="grid h-9 w-9 place-items-center rounded-full text-white/75 transition hover:bg-white/10 hover:text-white"
                >
                  <LogOut className="h-[18px] w-[18px]" />
                </button>
              </form>
            </div>
          </div>
        </header>
        <div className="border-b border-white/10 bg-navy lg:hidden">
          <AdminNav
            unread={unread}
            mobile
            permissions={Array.from(session.permissions)}
            isSuperAdmin={session.isSuperAdmin}
          />
        </div>

        <main className="mx-auto w-full max-w-[1180px] px-4 py-6 sm:px-6 lg:px-10 lg:py-10">
          {children}
        </main>
      </div>
    </div>
  );
}
