import { useState } from "react";
import type { FormEvent } from "react";
import { api, ApiError } from "@/lib/client";
import { loginErrorMessage } from "@/lib/login-error";
import type { Profile } from "@/lib/contracts";
import { Brand, Notice } from "./ui";
import styles from "./login.module.css";

export function Login({
  onLogin,
  expired,
  sessionError,
}: {
  onLogin: (profile: Profile) => void;
  expired: boolean;
  sessionError: string;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [attempted, setAttempted] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const fields = new FormData(event.currentTarget);
    setBusy(true);
    setError("");
    setAttempted(true);
    let phase: "credentials" | "session" = "credentials";
    try {
      await api("auth/login", {
        method: "POST",
        data: { email: fields.get("email"), password: fields.get("password") },
      });
      phase = "session";
      onLogin(await api<Profile>("auth/me"));
    } catch (problem) {
      setError(
        loginErrorMessage(
          problem instanceof ApiError ? problem.status : undefined,
          phase,
        ),
      );
    } finally {
      setBusy(false);
    }
  }

  const formError = attempted ? error : sessionError;
  return (
    <main className={styles.layout} id="conteudo">
      <div className={styles.picture} aria-hidden="true" />
      <section className={styles.access} aria-labelledby="login-title">
        <Brand />
        <div className={styles.content}>
          <h1 id="login-title">
            Entre no
            <br />
            Reserva Hub
          </h1>
          <p className={styles.intro}>
            Consulte horários e reserve os recursos que sua equipe compartilha.
          </p>
          {expired && (
            <Notice>
              Sua sessão terminou. Entre novamente para continuar.
            </Notice>
          )}
          <form className={styles.form} onSubmit={submit}>
            <label htmlFor="email">E-mail</label>
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="username"
              placeholder="voce@empresa.com"
              maxLength={254}
              required
            />
            <label htmlFor="password">Senha</label>
            <div className={styles.password}>
              <input
                id="password"
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                maxLength={256}
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                aria-controls="password"
                aria-pressed={showPassword}
              >
                {showPassword ? "Ocultar" : "Mostrar"}
              </button>
            </div>
            {formError && <Notice>{formError}</Notice>}
            <button className="button primary" disabled={busy}>
              {busy ? "Entrando…" : "Entrar"} <span aria-hidden="true">↗</span>
            </button>
          </form>
        </div>
        <p className={styles.help}>
          Precisa de acesso? Fale com a administração da equipe.
        </p>
      </section>
    </main>
  );
}
