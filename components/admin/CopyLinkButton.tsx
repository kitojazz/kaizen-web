"use client";

import { useState } from "react";

export default function CopyLinkButton({
  value,
  label = "Copiar enlace",
}: {
  value: string;
  label?: string;
}) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  }

  return (
    <button
      type="button"
      onClick={copy}
      className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-3 py-1.5 text-[10.5px] font-bold text-ink transition hover:border-[#bdd4ea] hover:text-blue-text"
    >
      {copied ? "Enlace copiado" : label}
    </button>
  );
}
