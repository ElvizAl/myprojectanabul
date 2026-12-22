import { useState } from "react";
import { ArrowRight, Eye, EyeOff, Loader2, LockKeyhole, Mail, UserRound } from "lucide-react";
import type { UseFormRegisterReturn } from "react-hook-form";
import { Input } from "@anvia/ui/components/input";
import { Label } from "@anvia/ui/components/label";

type FieldProps = {
  field: UseFormRegisterReturn;
  label: string;
  placeholder: string;
  autoComplete: "name" | "email" | "new-password" | "current-password";
  error?: string;
  hint?: string;
};

export function AuthField({ field, label, placeholder, autoComplete, error, hint }: FieldProps) {
  const [visible, setVisible] = useState(false);
  const id = field.name;
  const password = autoComplete.endsWith("password");
  const Icon = password ? LockKeyhole : autoComplete === "email" ? Mail : UserRound;
  const descriptions = [hint && id + "-hint", error && id + "-error"].filter(Boolean).join(" ");
  return (
    <div className="auth-field">
      <Label htmlFor={id}>{label}</Label>
      <div className="auth-control">
        <Icon size={18} aria-hidden="true" />
        <Input
          {...field}
          id={id}
          type={
            password ? (visible ? "text" : "password") : autoComplete === "email" ? "email" : "text"
          }
          autoComplete={autoComplete}
          placeholder={placeholder}
          required
          minLength={autoComplete === "new-password" ? 8 : undefined}
          maxLength={password ? 128 : autoComplete === "email" ? 254 : 100}
          aria-invalid={!!error}
          aria-describedby={descriptions || undefined}
        />
        {password && (
          <button
            type="button"
            aria-label={(visible ? "Sembunyikan " : "Tampilkan ") + label.toLowerCase()}
            aria-pressed={visible}
            onClick={() => setVisible(!visible)}
          >
            {visible ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        )}
      </div>
      {hint && <p id={id + "-hint"}>{hint}</p>}
      {error && (
        <p role="alert" id={id + "-error"}>
          {error.replace(/password/gi, (match) =>
            match === "Password" ? "Kata sandi" : "kata sandi",
          )}
        </p>
      )}
    </div>
  );
}

export function AuthSubmit({ submitting, label }: { submitting: boolean; label: string }) {
  return (
    <button className="auth-submit" type="submit" disabled={submitting} aria-busy={submitting}>
      {submitting ? (
        <>
          Memproses… <Loader2 className="animate-spin" size={18} />
        </>
      ) : (
        <>
          {label}
          <ArrowRight size={18} />
        </>
      )}
    </button>
  );
}
