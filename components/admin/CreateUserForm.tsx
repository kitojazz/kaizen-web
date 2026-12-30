"use client";

import { useEffect, useRef, useState } from "react";
import { useFormState } from "react-dom";
import { PERMISSION_MODULES } from "@/lib/permissions";
import PermissionMatrix from "@/components/admin/PermissionMatrix";
import SubmitButton from "@/components/admin/SubmitButton";
import {
  createUserAction,
  type CreateUserFormState,
} from "@/app/admin/users-actions";

export default function CreateUserForm() {
  const [mode, setMode] = useState<"direct" | "invite">("direct");
  const [open, setOpen] = useState(false);
  const [dismissedError, setDismissedError] = useState<string | null>(null);
  const [state, formAction] = useFormState(
    createUserAction,
    null as CreateUserFormState,
  );
  const errorRef = useRef<HTMLDivElement>(null);

  const error = state?.message && state.message !== dismissedError ? state.message : null;

  useEffect(() => {
    if (!error) return;
    setOpen(true);
    setDismissedError(null);
    errorRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [error]);

  return (
    <div className="rounded-[24px] border border-line bg-white">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4 sm:px-6">
        <div>
          <h2 className="font-display text-[16px] font-extrabold tracking-[-0.02em] text-ink">
            Nueva cuenta
          </h2>
          <p className="mt-0.5 text-[11px] text-muted">
            Los permisos se asignan individualmente; por defecto ninguno está habilitado.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            if (open && error) setDismissedError(error);
            setOpen((value) => !value);
          }}
          className="btn btn-primary"
        >
          {open ? "Cerrar formulario" : "Crear usuario"}
        </button>
      </div>

      {open ? (
        <form action={formAction} className="space-y-6 p-5 sm:p-6">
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

          <input type="hidden" name="mode" value={mode} />

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setMode("direct")}
              className={`rounded-full px-4 py-2 text-[11px] font-bold transition ${
                mode === "direct"
                  ? "bg-navy text-white"
                  : "border border-line bg-[#f9fcff] text-body hover:border-[#bdd4ea]"
              }`}
            >
              Modalidad A · Creación directa
            </button>
            <button
              type="button"
              onClick={() => setMode("invite")}
              className={`rounded-full px-4 py-2 text-[11px] font-bold transition ${
                mode === "invite"
                  ? "bg-navy text-white"
                  : "border border-line bg-[#f9fcff] text-body hover:border-[#bdd4ea]"
              }`}
            >
              Modalidad B · Invitación por enlace
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="new-firstName" className="field-label">
                Nombre
              </label>
              <input id="new-firstName" name="firstName" required className="field-input" />
            </div>
            <div>
              <label htmlFor="new-lastName" className="field-label">
                Apellido
              </label>
              <input id="new-lastName" name="lastName" className="field-input" />
            </div>
            <div>
              <label htmlFor="new-email" className="field-label">
                Correo electrónico
              </label>
              <input
                id="new-email"
                name="email"
                type="email"
                required
                placeholder="nombre@kaizen.com.uy"
                className="field-input"
              />
            </div>
            {mode === "direct" ? (
              <div>
                <label htmlFor="new-username" className="field-label">
                  Nombre de usuario
                </label>
                <input
                  id="new-username"
                  name="username"
                  required
                  minLength={3}
                  maxLength={40}
                  pattern="[a-zA-Z0-9._-]+"
                  placeholder="nombre.apellido"
                  className="field-input"
                />
              </div>
            ) : null}
          </div>

          {mode === "direct" ? (
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="new-password" className="field-label">
                  Contraseña temporal inicial
                </label>
                <input
                  id="new-password"
                  name="password"
                  type="password"
                  required
                  minLength={10}
                  autoComplete="new-password"
                  className="field-input"
                />
              </div>
              <div>
                <label htmlFor="new-confirm" className="field-label">
                  Confirmación de contraseña
                </label>
                <input
                  id="new-confirm"
                  name="confirmPassword"
                  type="password"
                  required
                  minLength={10}
                  autoComplete="new-password"
                  className="field-input"
                />
              </div>
              <label className="flex items-center gap-2 text-[11.5px] font-semibold text-body sm:col-span-2">
                <input type="checkbox" name="isActive" defaultChecked className="h-4 w-4 accent-[#0b5db5]" />
                Cuenta activa
              </label>
              <p className="text-[10.5px] leading-5 text-muted sm:col-span-2">
                Al ingresar por primera vez, el empleado deberá establecer su propia contraseña.
              </p>
            </div>
          ) : (
            <div className="rounded-2xl border border-line bg-[#f9fcff] p-4 text-[11.5px] leading-5 text-body">
              Se generará un enlace privado de un solo uso con vencimiento en 72 horas. El empleado
              elegirá su nombre de usuario y contraseña al abrirlo. Si el correo no está configurado,
              podés copiar el enlace desde el panel para enviárselo de forma privada.
            </div>
          )}

          <div className="space-y-3">
            <h3 className="font-display text-[14px] font-extrabold text-ink">
              Permisos personalizados
            </h3>
            <PermissionMatrix modules={PERMISSION_MODULES} initialPermissions={[]} />
          </div>

          <SubmitButton className="btn btn-primary" pendingText="Guardando...">
            {mode === "invite" ? "Crear invitación" : "Crear usuario"}
          </SubmitButton>
        </form>
      ) : null}
    </div>
  );
}
