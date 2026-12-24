"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  FileText,
  ImageIcon,
  Inbox,
  Layers,
  LayoutDashboard,
  MessageSquare,
  Settings2,
  ShieldCheck,
  Sparkle,
  Tag,
  Users,
  type IconComponent,
} from "@/components/icons";
import { navSections } from "@/lib/permissions";

const icons: Record<string, IconComponent> = {
  LayoutDashboard,
  ImageIcon,
  Layers,
  Tag,
  FileText,
  MessageSquare,
  Users,
  Inbox,
  Sparkle,
  Settings2,
  ShieldCheck,
};

const iconForModule: Record<string, IconComponent> = {
  dashboard: LayoutDashboard,
  hero: ImageIcon,
  services: Layers,
  service_categories: Tag,
  service_planes_analisis: FileText,
  service_capacitaciones: Users,
  service_asesoramiento_tecnico: Settings2,
  blog: FileText,
  faqs: MessageSquare,
  team: Users,
  brands: Tag,
  gallery: ImageIcon,
  leads: Inbox,
  settings: Sparkle,
};

export default function AdminNav({
  unread = 0,
  mobile = false,
  permissions = [],
  isSuperAdmin = false,
}: {
  unread?: number;
  mobile?: boolean;
  permissions?: string[];
  isSuperAdmin?: boolean;
}) {
  const pathname = usePathname();
  const groups = navSections(new Set(permissions), isSuperAdmin);

  const renderLink = (
    href: string,
    label: string,
    Icon: IconComponent,
    badge?: number,
  ) => {
    const active =
      href === "/admin" ? pathname === "/admin" : pathname.startsWith(href);
    return (
      <Link
        key={href}
        href={href}
        className={`flex shrink-0 items-center gap-2.5 rounded-xl text-[12.5px] font-semibold transition ${
          mobile ? "px-3 py-2" : "px-3.5 py-2.5"
        } ${
          active
            ? "bg-white/12 text-white shadow-[inset_0_0_0_1px_rgba(255,255,255,.08)]"
            : "text-[#9fb1c8] hover:bg-white/[0.06] hover:text-white"
        }`}
        aria-current={active ? "page" : undefined}
      >
        <Icon className="h-[18px] w-[18px]" />
        <span>{label}</span>
        {badge !== undefined && badge > 0 ? (
          <span className="ml-auto grid min-w-5 place-items-center rounded-full bg-[#7ccbff] px-1.5 py-0.5 text-[9px] font-extrabold text-navy">
            {badge}
          </span>
        ) : null}
      </Link>
    );
  };

  return (
    <nav
      aria-label="Navegación del panel"
      className={
        mobile
          ? "flex gap-2 overflow-x-auto px-3 py-3"
          : "flex flex-col gap-3 px-3"
      }
    >
      {groups.map((group, index) => (
        <div key={group.label} className={mobile ? "flex gap-2" : "flex flex-col gap-1.5"}>
          {!mobile ? (
            <p className="px-3.5 pb-1 text-[8.5px] font-extrabold uppercase tracking-[0.17em] text-[#6f829a]">
              {index === 0 && group.label === "Contenido del sitio" && isSuperAdmin
                ? "Administración"
                : group.label}
            </p>
          ) : null}
          {group.items.map((item) =>
            renderLink(
              item.navHref!,
              item.navLabel!,
              iconForModule[item.key] ?? LayoutDashboard,
              item.key === "leads" && unread > 0 ? unread : undefined,
            ),
          )}
        </div>
      ))}

      {isSuperAdmin ? (
        <div className={mobile ? "flex gap-2" : "flex flex-col gap-1.5"}>
          {!mobile ? (
            <p className="px-3.5 pb-1 text-[8.5px] font-extrabold uppercase tracking-[0.17em] text-[#6f829a]">
              Seguridad
            </p>
          ) : null}
          {renderLink("/admin/usuarios", "Usuarios y permisos", ShieldCheck)}
          {renderLink("/admin/actividad", "Registro de actividad", Settings2)}
        </div>
      ) : null}
    </nav>
  );
}
