"use client";

import { useFormStatus } from "react-dom";
import { Button } from "@/components/ui/Button";
import type { ComponentProps } from "react";

export function SubmitButton({
  children,
  pendingLabel,
  variant,
  size,
  className,
  disabled,
  pending: pendingProp,
}: {
  children: React.ReactNode;
  pendingLabel?: string;
  disabled?: boolean;
  /** For forms submitted with `useKeptActionState`, which the form status doesn't see. */
  pending?: boolean;
} & Pick<ComponentProps<typeof Button>, "variant" | "size" | "className">) {
  const status = useFormStatus();
  const pending = pendingProp ?? status.pending;

  return (
    <Button
      type="submit"
      variant={variant}
      size={size}
      className={className}
      disabled={disabled || pending}
    >
      {pending ? pendingLabel ?? "Working…" : children}
    </Button>
  );
}
