"use client";

import { useState, type ReactNode } from "react";
import { useFormStatus } from "react-dom";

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
  const { pending } = useFormStatus();
  const [confirmed, setConfirmed] = useState(false);

  return (
    <button
      type="submit"
      disabled={pending}
      onClick={(event) => {
        if (!confirmed && !window.confirm(message)) {
          event.preventDefault();
          return;
        }
        setConfirmed(true);
      }}
      className={className}
    >
      {pending && pendingText ? pendingText : children}
    </button>
  );
}
