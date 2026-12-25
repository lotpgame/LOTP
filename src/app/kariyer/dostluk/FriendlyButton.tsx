"use client";

/** Dostluk maçı düğmesi — sabit metinli tek dokunuş (serbest yazı yok). Gönderilirken kilitlenir → çift teklif olmaz. */
import { useFormStatus } from "react-dom";

function Submit({ label, primary, disabled }: { label: string; primary: boolean; disabled: boolean }) {
  const { pending } = useFormStatus();
  return (
    <button
      disabled={pending || disabled}
      className={`press min-h-11 shrink-0 rounded-md px-3 text-[13px] font-semibold disabled:opacity-45 ${
        primary ? "bg-ink text-arena-0 [text-shadow:none]" : "border border-steel bg-arena-0/60 text-ink"
      }`}
    >
      {label}
    </button>
  );
}

export function FriendlyButton({
  action,
  name,
  value,
  label,
  primary = false,
  disabled = false,
}: {
  action: (fd: FormData) => Promise<void>;
  name: "code" | "id";
  value: string | number;
  label: string;
  primary?: boolean;
  disabled?: boolean;
}) {
  return (
    <form action={action}>
      <input type="hidden" name={name} value={value} />
      <Submit label={label} primary={primary} disabled={disabled} />
    </form>
  );
}
