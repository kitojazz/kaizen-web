"use client";

import { useMemo, useState } from "react";
import { ACTION_LABELS, type Action, type PermissionModule } from "@/lib/permissions";

const ALL_ACTIONS: Action[] = ["view", "create", "edit", "delete", "publish", "export"];

type EmployeeOption = {
  id: string;
  label: string;
  permissions: string[];
};

export default function PermissionMatrix({
  modules,
  initialPermissions,
  employees = [],
  disabled = false,
}: {
  modules: PermissionModule[];
  initialPermissions: string[];
  employees?: EmployeeOption[];
  disabled?: boolean;
}) {
  const [selected, setSelected] = useState<Set<string>>(
    () => new Set(initialPermissions),
  );
  const [copyFrom, setCopyFrom] = useState("");

  const actions = useMemo(
    () => ALL_ACTIONS.filter((action) => modules.some((m) => m.actions.includes(action))),
    [modules],
  );

  const allKeys = useMemo(
    () => modules.flatMap((m) => m.actions.map((action) => `${m.key}.${action}`)),
    [modules],
  );

  function toggle(key: string) {
    if (disabled) return;
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }

  function setSection(module: PermissionModule, value: boolean) {
    if (disabled) return;
    setSelected((prev) => {
      const next = new Set(prev);
      for (const action of module.actions) {
        const key = `${module.key}.${action}`;
        if (value) next.add(key);
        else next.delete(key);
      }
      return next;
    });
  }

  function sectionState(module: PermissionModule) {
    const keys = module.actions.map((action) => `${module.key}.${action}`);
    const count = keys.filter((key) => selected.has(key)).length;
    return { count, total: keys.length, all: count === keys.length };
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-line bg-[#f9fcff] px-4 py-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={disabled}
            onClick={() => setSelected(new Set(allKeys))}
            className="rounded-full bg-navy px-3.5 py-1.5 text-[10.5px] font-bold text-white transition hover:opacity-90 disabled:opacity-50"
          >
            Seleccionar todos
          </button>
          <button
            type="button"
            disabled={disabled}
            onClick={() => setSelected(new Set())}
            className="rounded-full border border-line bg-white px-3.5 py-1.5 text-[10.5px] font-bold text-ink transition hover:border-[#bdd4ea] disabled:opacity-50"
          >
            Quitar todos
          </button>
          {employees.length > 0 ? (
            <div className="flex items-center gap-1.5">
              <select
                value={copyFrom}
                disabled={disabled}
                onChange={(event) => setCopyFrom(event.target.value)}
                className="rounded-full border border-line bg-white px-3 py-1.5 text-[10.5px] font-semibold text-body"
              >
                <option value="">Copiar permisos de...</option>
                {employees.map((employee) => (
                  <option key={employee.id} value={employee.id}>
                    {employee.label}
                  </option>
                ))}
              </select>
              <button
                type="button"
                disabled={disabled || !copyFrom}
                onClick={() => {
                  const source = employees.find((item) => item.id === copyFrom);
                  if (source) setSelected(new Set(source.permissions));
                }}
                className="rounded-full border border-line bg-white px-3 py-1.5 text-[10.5px] font-bold text-blue-text transition hover:border-[#bdd4ea] disabled:opacity-50"
              >
                Aplicar
              </button>
            </div>
          ) : null}
        </div>
        <p className="text-[10.5px] font-bold text-muted">
          {selected.size} de {allKeys.length} permisos seleccionados
        </p>
      </div>

      <div className="overflow-x-auto rounded-[22px] border border-line bg-white">
        <table className="w-full min-w-[640px] border-collapse text-left">
          <thead>
            <tr className="border-b border-line bg-[#f9fcff]">
              <th className="px-4 py-3 text-[10.5px] font-extrabold uppercase tracking-[0.08em] text-muted">
                Sección del panel
              </th>
              {actions.map((action) => (
                <th
                  key={action}
                  className="px-3 py-3 text-center text-[10.5px] font-extrabold uppercase tracking-[0.08em] text-muted"
                >
                  {ACTION_LABELS[action]}
                </th>
              ))}
              <th className="px-3 py-3 text-right text-[10px] font-bold text-muted">
                Fila
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {modules.map((module) => {
              const status = sectionState(module);
              return (
                <tr key={module.key} className="align-top">
                  <td className="px-4 py-3">
                    <p className="text-[12px] font-bold text-ink">{module.label}</p>
                    <p className="mt-0.5 text-[10px] leading-4 text-muted">
                      {module.description}
                    </p>
                  </td>
                  {actions.map((action) => {
                    const key = `${module.key}.${action}`;
                    const enabled = module.actions.includes(action);
                    return (
                      <td key={key} className="px-3 py-3 text-center">
                        {enabled ? (
                          <label className="inline-flex cursor-pointer items-center justify-center">
                            <input
                              type="checkbox"
                              name="permissions"
                              value={key}
                              checked={selected.has(key)}
                              disabled={disabled}
                              onChange={() => toggle(key)}
                              className="h-4 w-4 accent-[#0b5db5]"
                              aria-label={`${module.label}: ${ACTION_LABELS[action]}`}
                            />
                          </label>
                        ) : (
                          <span className="text-[11px] text-[#c4d1df]">—</span>
                        )}
                      </td>
                    );
                  })}
                  <td className="px-3 py-3 text-right">
                    <div className="flex justify-end gap-1">
                      <button
                        type="button"
                        disabled={disabled || status.all}
                        onClick={() => setSection(module, true)}
                        className="rounded-full border border-line bg-[#f9fcff] px-2.5 py-1 text-[9.5px] font-bold text-blue-text transition hover:border-[#bdd4ea] disabled:opacity-40"
                      >
                        Todos
                      </button>
                      <button
                        type="button"
                        disabled={disabled || status.count === 0}
                        onClick={() => setSection(module, false)}
                        className="rounded-full border border-line bg-[#f9fcff] px-2.5 py-1 text-[9.5px] font-bold text-muted transition hover:border-[#bdd4ea] disabled:opacity-40"
                      >
                        Ninguno
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
