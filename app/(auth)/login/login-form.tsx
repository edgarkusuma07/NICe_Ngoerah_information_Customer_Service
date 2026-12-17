"use client";

import { useActionState } from "react";
import { PasswordInput } from "@/components/password-input";
import { login, type LoginState } from "./actions";

export function LoginForm() {
  const [state, action, pending] = useActionState<LoginState, FormData>(login, {});
  return (
    <form className="fm" action={action}>
      {state.error && <div className="err" role="alert">{state.error}</div>}
      <label>
        Email
        <input name="email" type="email" required autoComplete="username" defaultValue={state.email} />
      </label>
      <label>
        Password
        <PasswordInput name="password" required autoComplete="current-password" />
      </label>
      <button className="btn" disabled={pending} style={{ width: "100%" }}>
        {pending ? "Memeriksa…" : "Masuk"}
      </button>
    </form>
  );
}
