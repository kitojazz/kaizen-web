import catalog from "@/db/permissions-catalog.js";

export type Action = "view" | "create" | "edit" | "delete" | "publish" | "export";

export type PermissionModule = {
  key: string;
  label: string;
  description: string;
  actions: Action[];
  navHref?: string;
  navLabel?: string;
  group?: string;
  serviceId?: string;
};

export type PermissionKey = `${string}.${Action}`;

export const ACTION_LABELS = catalog.ACTION_LABELS as Record<Action, string>;
export const PERMISSION_MODULES = catalog.modules as PermissionModule[];
export const ALL_PERMISSIONS = catalog.permissions.map(
  (permission: { key: string }) => permission.key as PermissionKey,
);

const VALID_PERMISSIONS = new Set<string>(ALL_PERMISSIONS);

export function isValidPermission(key: string): key is PermissionKey {
  return VALID_PERMISSIONS.has(key);
}

export function permissionKey(module: string, action: Action): PermissionKey {
  return `${module}.${action}` as PermissionKey;
}

export function hasPermission(
  permissions: readonly string[] | Set<string>,
  key: PermissionKey,
): boolean {
  return permissions instanceof Set
    ? permissions.has(key)
    : permissions.includes(key);
}

export function moduleForServiceId(serviceId: string): PermissionModule | undefined {
  return PERMISSION_MODULES.find((module) => module.serviceId === serviceId);
}

export function moduleForRoute(pathname: string): PermissionModule | undefined {
  const clean = pathname.split("?")[0].replace(/\/+$/, "") || "/admin";
  const matched = PERMISSION_MODULES.find((module) => module.navHref === clean);
  if (matched) return matched;
  if (clean.startsWith("/admin/servicios/")) {
    const id = clean.slice("/admin/servicios/".length);
    return moduleForServiceId(id) ?? PERMISSION_MODULES.find((m) => m.key === "services");
  }
  return undefined;
}

export function routeViewPermission(pathname: string): PermissionKey | null {
  if (pathname === "/admin" || pathname === "/admin/") return "dashboard.view";
  const module = moduleForRoute(pathname);
  return module ? permissionKey(module.key, "view") : null;
}

export function navSections(permissions: Set<string>, isSuperAdmin: boolean) {
  const allowed = PERMISSION_MODULES.filter(
    (module) =>
      module.navHref &&
      (isSuperAdmin ||
        (module.actions.includes("view") && hasPermission(permissions, permissionKey(module.key, "view")))),
  );
  const groups: { label: string; items: PermissionModule[] }[] = [
    { label: "Contenido del sitio", items: [] },
    { label: "Páginas del sitio", items: [] },
  ];
  for (const module of allowed) {
    const target = module.group === "paginas" ? groups[1] : groups[0];
    target.items.push(module);
  }
  return groups.filter((group) => group.items.length > 0);
}
