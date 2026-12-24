"use client";

import { useState, type ReactNode } from "react";

export default function ConfirmActionButton({
  message,
  className,
  pendingText,
  children,
}: {
  message: string;
  className?: string;
  pendingText?: string;
  children: ReactNode;
}) {
  const [pending, setPending] = useState(false);

  return (
    <button
      type="submit"
      disabled={pending}
      onClick={(event) => {
        if (!window.confirm(message)) event.preventDefault();
        else setPending(true);
      }}
      className={className}
    >
      {pending && pendingText ? pendingText : children}
    </button>
  );
}
