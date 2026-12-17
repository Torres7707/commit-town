"use client";

import { useRouter } from "next/navigation";
import { useId, useState, type FormEvent } from "react";
// The client-safe part of the Contribution Source seam: no fetching, no token.
import { parseUsername } from "@/lib/contributions/username";
import { getDictionary, type Locale } from "@/lib/i18n";

/** The home page form: a username in, the Share Link `/u/<username>` out. */
export function UsernameForm({ locale }: { readonly locale: Locale }) {
  const t = getDictionary(locale);
  const router = useRouter();
  const inputId = useId();
  const errorId = useId();
  const [value, setValue] = useState("");
  const [invalid, setInvalid] = useState(false);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const username = parseUsername(value);
    if (username === null) {
      setInvalid(true);
      return;
    }
    setInvalid(false);
    router.push(`/u/${username}`);
  }

  return (
    <form className="username-form" onSubmit={handleSubmit} noValidate>
      <label htmlFor={inputId}>{t.form.label}</label>
      <div className="username-form__row">
        <input
          id={inputId}
          name="username"
          type="text"
          value={value}
          onChange={(event) => setValue(event.target.value)}
          placeholder={t.form.placeholder}
          autoComplete="off"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          aria-invalid={invalid}
          aria-describedby={invalid ? errorId : undefined}
        />
        <button type="submit">{t.form.submit}</button>
      </div>
      {invalid && (
        <p id={errorId} role="alert" className="error-text">
          {t.form.invalid}
        </p>
      )}
    </form>
  );
}
