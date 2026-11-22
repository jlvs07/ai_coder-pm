"use client";

import {
  useState,
  useSyncExternalStore,
  type FormEvent,
  type ReactNode,
} from "react";
import { LogoutIcon } from "@/components/Icons";
import {
  ApiError,
  changePassword,
  loginUser,
  registerUser,
} from "@/lib/kanbanApi";
import {
  clearSession,
  getSessionUsername,
  setSessionUsername,
  subscribeToSession,
} from "@/lib/session";

type SessionGateProps = {
  children: ReactNode;
};

type AuthMode = "login" | "register";

const describeError = (cause: unknown, fallback: string) => {
  if (cause instanceof ApiError) {
    return cause.detail;
  }
  if (cause instanceof Error) {
    return cause.message;
  }
  return fallback;
};

export const SessionGate = ({ children }: SessionGateProps) => {
  const sessionUsername = useSyncExternalStore(
    subscribeToSession,
    getSessionUsername,
    () => null
  );
  const [mode, setMode] = useState<AuthMode>("login");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [authError, setAuthError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isPasswordPanelOpen, setIsPasswordPanelOpen] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [passwordNotice, setPasswordNotice] = useState<string | null>(null);
  const [isSavingPassword, setIsSavingPassword] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setAuthError(null);

    if (mode === "register" && password.length < 6) {
      setAuthError("La contraseña debe tener al menos 6 caracteres.");
      return;
    }
    if (mode === "register" && password !== confirmPassword) {
      setAuthError("Las contraseñas no coinciden.");
      return;
    }

    setIsSubmitting(true);
    try {
      const result =
        mode === "register"
          ? await registerUser(username, password)
          : await loginUser(username, password);
      setSessionUsername(result.username);
      setUsername("");
      setPassword("");
      setConfirmPassword("");
    } catch (cause) {
      setAuthError(
        describeError(cause, "No se pudo completar el acceso.")
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleLogout = () => {
    clearSession();
    setMode("login");
    setUsername("");
    setPassword("");
    setConfirmPassword("");
    setAuthError(null);
    setIsPasswordPanelOpen(false);
    setCurrentPassword("");
    setNewPassword("");
    setConfirmNewPassword("");
    setPasswordError(null);
    setPasswordNotice(null);
  };

  const handlePasswordSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPasswordError(null);
    setPasswordNotice(null);

    if (!sessionUsername) {
      return;
    }
    if (newPassword.length < 6) {
      setPasswordError(
        "La nueva contraseña debe tener al menos 6 caracteres."
      );
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setPasswordError("Las nuevas contraseñas no coinciden.");
      return;
    }

    setIsSavingPassword(true);
    try {
      await changePassword(sessionUsername, currentPassword, newPassword);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmNewPassword("");
      setPasswordNotice("Contraseña actualizada correctamente.");
    } catch (cause) {
      setPasswordError(
        describeError(cause, "No se pudo cambiar la contraseña.")
      );
    } finally {
      setIsSavingPassword(false);
    }
  };

  if (sessionUsername) {
    return (
      <>
        <div className="relative mx-auto flex max-w-[1500px] flex-wrap items-center justify-end gap-3 px-6 pt-6">
          <span className="text-sm text-[var(--gray-text)]">
            {sessionUsername}
          </span>
          <button
            type="button"
            onClick={() => {
              setIsPasswordPanelOpen((isOpen) => !isOpen);
              setPasswordError(null);
              setPasswordNotice(null);
            }}
            className="rounded-full border border-[var(--stroke)] bg-white px-4 py-2 text-sm font-semibold text-[var(--navy-dark)] transition hover:border-[var(--primary-blue)]"
          >
            Cambiar contraseña
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="flex items-center gap-2 rounded-full border border-[var(--stroke)] bg-white px-4 py-2 text-sm font-semibold text-[var(--navy-dark)] transition hover:border-[var(--primary-blue)]"
          >
            <LogoutIcon />
            Cerrar sesión
          </button>
        </div>
        {isPasswordPanelOpen && (
          <section
            aria-label="Cambiar contraseña"
            className="mx-auto mt-4 max-w-md rounded-[24px] border border-[var(--stroke)] bg-white/90 p-6 shadow-[var(--shadow)]"
          >
            <h2 className="font-display text-xl font-semibold text-[var(--navy-dark)]">
              Cambiar contraseña
            </h2>
            <form className="mt-4 space-y-3" onSubmit={handlePasswordSubmit}>
              <label className="block text-sm font-semibold text-[var(--navy-dark)]">
                Contraseña actual
                <input
                  autoComplete="current-password"
                  className="mt-2 w-full rounded-xl border border-[var(--stroke)] bg-white px-4 py-2 font-normal outline-none transition focus:border-[var(--primary-blue)]"
                  onChange={(event) => {
                    setCurrentPassword(event.target.value);
                    setPasswordError(null);
                    setPasswordNotice(null);
                  }}
                  required
                  type="password"
                  value={currentPassword}
                />
              </label>
              <label className="block text-sm font-semibold text-[var(--navy-dark)]">
                Nueva contraseña
                <input
                  autoComplete="new-password"
                  className="mt-2 w-full rounded-xl border border-[var(--stroke)] bg-white px-4 py-2 font-normal outline-none transition focus:border-[var(--primary-blue)]"
                  onChange={(event) => {
                    setNewPassword(event.target.value);
                    setPasswordError(null);
                    setPasswordNotice(null);
                  }}
                  required
                  type="password"
                  value={newPassword}
                />
              </label>
              <label className="block text-sm font-semibold text-[var(--navy-dark)]">
                Repetir nueva contraseña
                <input
                  autoComplete="new-password"
                  className="mt-2 w-full rounded-xl border border-[var(--stroke)] bg-white px-4 py-2 font-normal outline-none transition focus:border-[var(--primary-blue)]"
                  onChange={(event) => {
                    setConfirmNewPassword(event.target.value);
                    setPasswordError(null);
                    setPasswordNotice(null);
                  }}
                  required
                  type="password"
                  value={confirmNewPassword}
                />
              </label>
              {passwordError && (
                <p role="alert" className="text-sm font-medium text-red-700">
                  {passwordError}
                </p>
              )}
              {passwordNotice && (
                <p
                  role="status"
                  className="text-sm font-medium text-[var(--primary-blue)]"
                >
                  {passwordNotice}
                </p>
              )}
              <div className="flex flex-wrap justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setIsPasswordPanelOpen(false)}
                  className="rounded-full border border-[var(--stroke)] px-4 py-2 text-sm font-semibold text-[var(--navy-dark)] transition hover:border-[var(--primary-blue)]"
                >
                  Cancelar
                </button>
                <button
                  className="rounded-full bg-[var(--secondary-purple)] px-4 py-2 text-sm font-semibold text-white transition hover:brightness-110 disabled:opacity-60"
                  disabled={isSavingPassword}
                  type="submit"
                >
                  Guardar contraseña
                </button>
              </div>
            </form>
          </section>
        )}
        {children}
      </>
    );
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[var(--surface)] px-6 py-12">
      <section className="w-full max-w-md rounded-[32px] border border-[var(--stroke)] bg-white/90 p-8 shadow-[var(--shadow)]">
        <p className="text-xs font-semibold uppercase tracking-[0.3em] text-[var(--gray-text)]">
          Estudio Kanban
        </p>
        <h1 className="mt-3 font-display text-3xl font-semibold text-[var(--navy-dark)]">
          {mode === "login" ? "Inicia sesión" : "Crea tu cuenta"}
        </h1>
        <p className="mt-3 text-sm leading-6 text-[var(--gray-text)]">
          {mode === "login"
            ? "Accede a tu tablero de proyecto."
            : "Registra un usuario nuevo para empezar a organizar tu tablero."}
        </p>
        <form className="mt-8 space-y-5" onSubmit={handleSubmit}>
          <label className="block text-sm font-semibold text-[var(--navy-dark)]">
            Usuario
            <input
              autoComplete="username"
              className="mt-2 w-full rounded-xl border border-[var(--stroke)] bg-white px-4 py-3 font-normal outline-none transition focus:border-[var(--primary-blue)]"
              onChange={(event) => {
                setUsername(event.target.value);
                setAuthError(null);
              }}
              required
              value={username}
            />
          </label>
          <label className="block text-sm font-semibold text-[var(--navy-dark)]">
            Contraseña
            <input
              autoComplete={
                mode === "login" ? "current-password" : "new-password"
              }
              className="mt-2 w-full rounded-xl border border-[var(--stroke)] bg-white px-4 py-3 font-normal outline-none transition focus:border-[var(--primary-blue)]"
              minLength={mode === "register" ? 6 : undefined}
              onChange={(event) => {
                setPassword(event.target.value);
                setAuthError(null);
              }}
              required
              type="password"
              value={password}
            />
          </label>
          {mode === "register" && (
            <label className="block text-sm font-semibold text-[var(--navy-dark)]">
              Repetir contraseña
              <input
                autoComplete="new-password"
                className="mt-2 w-full rounded-xl border border-[var(--stroke)] bg-white px-4 py-3 font-normal outline-none transition focus:border-[var(--primary-blue)]"
                minLength={6}
                onChange={(event) => {
                  setConfirmPassword(event.target.value);
                  setAuthError(null);
                }}
                required
                type="password"
                value={confirmPassword}
              />
            </label>
          )}
          {authError && (
            <p role="alert" className="text-sm font-medium text-red-700">
              {authError}
            </p>
          )}
          <button
            className="w-full rounded-full bg-[var(--secondary-purple)] px-5 py-3 text-sm font-semibold text-white transition hover:brightness-110 disabled:opacity-60"
            disabled={isSubmitting}
            type="submit"
          >
            {mode === "login" ? "Acceder" : "Crear cuenta"}
          </button>
        </form>
        <div className="mt-6 text-center text-sm text-[var(--gray-text)]">
          {mode === "login" ? (
            <>
              ¿No tienes usuario?{" "}
              <button
                type="button"
                className="font-semibold text-[var(--primary-blue)] underline-offset-4 hover:underline"
                onClick={() => {
                  setMode("register");
                  setPassword("");
                  setConfirmPassword("");
                  setAuthError(null);
                }}
              >
                Regístrate
              </button>
            </>
          ) : (
            <>
              ¿Ya tienes usuario?{" "}
              <button
                type="button"
                className="font-semibold text-[var(--primary-blue)] underline-offset-4 hover:underline"
                onClick={() => {
                  setMode("login");
                  setPassword("");
                  setConfirmPassword("");
                  setAuthError(null);
                }}
              >
                Inicia sesión
              </button>
            </>
          )}
        </div>
      </section>
    </main>
  );
};
