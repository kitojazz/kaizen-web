"use client";

import { useEffect, useRef, useState } from "react";
import { useFormState } from "react-dom";
import { updateUserAction, type UpdateUserFormState } from "@/app/admin/users-actions";
import ConfirmActionButton from "@/components/admin/ConfirmActionButton";
import PermissionMatrix from "@/components/admin/PermissionMatrix";
import { PERMISSION_MODULES } from "@/lib/permissions";
import { formatDateTime } from "@/lib/utils";
import type { UserRecord } from "@/lib/users";

export default function EditUserForm({
  user,
  employees,
}: {
  user: UserRecord;
  employees: { id: string; label: string; permissions: string[] }[];
}) {
  const [dismissedError, setDismissedError] = useState<string | null>(null);
  const [state, formAction] = useFormState(
    updateUserAction,
    null as UpdateUserFormState,
  );
  const errorRef = useRef<HTMLDivElement>(null);
  const isSuper = user.isSuperAdmin;

  const error = state?.message && state.message !== dismissedError ? state.message : null;

  useEffect(() => {
    if (!error) return;
    setDismissedError(null);
    errorRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [error]);

  return (
    <form action={formAction} className="space-y-6">
      <input type="hidden" name="id" value={user.id} />

      {error ? (
        <div
          ref={errorRef}
          role="alert"
          className="flex items-start justify-between gap-3 rounded-2xl border border-[#f0c6c6] bg-[#fff6f6] px-4 py-3 text-[12px] font-semibold text-[#9d2323]"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={() => setDismissedError(error)}
            className="shrink-0 rounded-full px-1.5 text-[14px] leading-5 text-[#9d2323] transition hover:bg-[#fdeaea]"
            aria-label="Cerrar aviso de error"
          >
            ×
          </button>
        </div>
      ) : null}

      <section className="rounded-[24px] border border-line bg-white p-5 sm:p-6">
        <h2 className="font-display text-[16px] font-extrabold text-ink">
          Datos de la cuenta
        </h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="edit-firstName" className="field-label">
              Nombre
            </label>
            <input
              id="edit-firstName"
              name="firstName"
              required
              defaultValue={user.firstName}
              className="field-input"
            />
          </div>
          <div>
            <label htmlFor="edit-lastName" className="field-label">
              Apellido
            </label>
            <input
              id="edit-lastName"
              name="lastName"
              defaultValue={user.lastName}
              className="field-input"
            />
          </div>
          <div>
            <label htmlFor="edit-username" className="field-label">
              Nombre de usuario
            </label>
            <input
              id="edit-username"
              name="username"
              required
              defaultValue={user.username}
              className="field-input"
            />
          </div>
          <div>
            <label htmlFor="edit-email" className="field-label">
              Correo electrónico
            </label>
            <input
              id="edit-email"
              name="email"
              type="email"
              required
              defaultValue={user.email}
              className="field-input"
            />
          </div>
        </div>
        <p className="mt-3 text-[10.5px] text-muted">
          Rol: {isSuper ? "Super Admin" : "Empleado"} · Estado: {user.isActive ? "Activo" : "Inactivo"} ·
          Creado: {formatDateTime(user.createdAt)} · Último acceso:{" "}
          {user.lastLoginAt ? formatDateTime(user.lastLoginAt) : "Nunca"}
        </p>
      </section>

      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-[16px] font-extrabold text-ink">
              Matriz de permisos
            </h2>
            <p className="mt-0.5 text-[11px] text-muted">
              {isSuper
                ? "El Super Admin tiene todos los permisos de forma permanente."
                : "Cada casilla habilita una acción concreta sobre una sección del panel."}
            </p>
          </div>
        </div>

        <PermissionMatrix
          modules={PERMISSION_MODULES}
          initialPermissions={isSuper ? [] : user.permissions}
          disabled={isSuper}
          employees={employees}
        />
      </section>

      {!isSuper ? (
        <ConfirmActionButton
          message="¿Guardar los permisos actualizados? Los cambios se aplicarán de inmediato, incluso si el usuario tiene una sesión abierta."
          className="btn btn-primary"
          pendingText="Guardando..."
        >
          Guardar usuario y permisos
        </ConfirmActionButton>
      ) : null}
    </form>
  );
}
