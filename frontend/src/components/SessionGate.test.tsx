import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SessionGate } from "@/components/SessionGate";
import * as kanbanApi from "@/lib/kanbanApi";
import { SESSION_KEY } from "@/lib/session";

vi.mock("@/lib/kanbanApi", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/kanbanApi")>();
  return {
    ...actual,
    changePassword: vi.fn(),
    loginUser: vi.fn(),
    registerUser: vi.fn(),
  };
});

describe("SessionGate", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
    vi.mocked(kanbanApi.loginUser).mockResolvedValue({ username: "usuario" });
    vi.mocked(kanbanApi.registerUser).mockResolvedValue({
      username: "nueva",
    });
    vi.mocked(kanbanApi.changePassword).mockResolvedValue({ status: "ok" });
  });

  afterEach(() => {
    cleanup();
  });

  it("shows the login form when there is no saved session", async () => {
    render(
      <SessionGate>
        <p>Protected board</p>
      </SessionGate>
    );

    expect(await screen.findByRole("heading", { name: "Inicia sesión" })).toBeVisible();
    expect(screen.queryByText("Protected board")).not.toBeInTheDocument();
    expect(screen.queryByText(/credenciales/i)).not.toBeInTheDocument();
  });

  it("rejects incorrect credentials without exposing the board", async () => {
    vi.mocked(kanbanApi.loginUser).mockRejectedValue(
      new kanbanApi.ApiError(401, "Usuario o contraseña incorrectos.")
    );
    const user = userEvent.setup();
    render(
      <SessionGate>
        <p>Protected board</p>
      </SessionGate>
    );

    await user.type(await screen.findByLabelText("Usuario"), "wrong");
    await user.type(screen.getByLabelText("Contraseña"), "wrong");
    await user.click(screen.getByRole("button", { name: "Acceder" }));

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Usuario o contraseña incorrectos."
    );
    expect(screen.queryByText("Protected board")).not.toBeInTheDocument();
    expect(localStorage.getItem(SESSION_KEY)).toBeNull();
  });

  it("persists a valid session and returns to login after logout", async () => {
    const user = userEvent.setup();
    const board = (
      <SessionGate>
        <p>Protected board</p>
      </SessionGate>
    );
    const { rerender } = render(board);

    await user.type(await screen.findByLabelText("Usuario"), "usuario");
    await user.type(screen.getByLabelText("Contraseña"), "contraseña");
    await user.click(screen.getByRole("button", { name: "Acceder" }));

    expect(await screen.findByText("Protected board")).toBeVisible();
    expect(kanbanApi.loginUser).toHaveBeenCalledWith("usuario", "contraseña");
    expect(localStorage.getItem(SESSION_KEY)).toBe("usuario");

    rerender(board);
    await user.click(screen.getByRole("button", { name: "Cerrar sesión" }));

    expect(await screen.findByRole("heading", { name: "Inicia sesión" })).toBeVisible();
    expect(screen.queryByText("Protected board")).not.toBeInTheDocument();
    expect(localStorage.getItem(SESSION_KEY)).toBeNull();
  });

  it("registers a new account and starts the session", async () => {
    const user = userEvent.setup();
    render(
      <SessionGate>
        <p>Protected board</p>
      </SessionGate>
    );

    await user.click(await screen.findByRole("button", { name: "Regístrate" }));
    expect(
      screen.getByRole("heading", { name: "Crea tu cuenta" })
    ).toBeVisible();

    await user.type(screen.getByLabelText("Usuario"), "nueva");
    await user.type(screen.getByLabelText("Contraseña"), "secreto123");
    await user.type(screen.getByLabelText("Repetir contraseña"), "secreto123");
    await user.click(screen.getByRole("button", { name: "Crear cuenta" }));

    expect(await screen.findByText("Protected board")).toBeVisible();
    expect(kanbanApi.registerUser).toHaveBeenCalledWith("nueva", "secreto123");
    expect(localStorage.getItem(SESSION_KEY)).toBe("nueva");

    await user.click(screen.getByRole("button", { name: "Cerrar sesión" }));
    expect(
      await screen.findByRole("heading", { name: "Inicia sesión" })
    ).toBeVisible();
  });

  it("blocks registration when passwords do not match", async () => {
    const user = userEvent.setup();
    render(
      <SessionGate>
        <p>Protected board</p>
      </SessionGate>
    );

    await user.click(await screen.findByRole("button", { name: "Regístrate" }));
    await user.type(screen.getByLabelText("Usuario"), "nueva");
    await user.type(screen.getByLabelText("Contraseña"), "secreto123");
    await user.type(screen.getByLabelText("Repetir contraseña"), "distinta");
    await user.click(screen.getByRole("button", { name: "Crear cuenta" }));

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Las contraseñas no coinciden."
    );
    expect(kanbanApi.registerUser).not.toHaveBeenCalled();
    expect(screen.queryByText("Protected board")).not.toBeInTheDocument();
  });

  it("changes the password from inside the application", async () => {
    localStorage.setItem(SESSION_KEY, "usuario");
    const user = userEvent.setup();
    render(
      <SessionGate>
        <p>Protected board</p>
      </SessionGate>
    );

    expect(await screen.findByText("Protected board")).toBeVisible();
    await user.click(
      screen.getByRole("button", { name: "Cambiar contraseña" })
    );

    await user.type(screen.getByLabelText("Contraseña actual"), "contraseña");
    await user.type(screen.getByLabelText("Nueva contraseña"), "nueva-clave");
    await user.type(
      screen.getByLabelText("Repetir nueva contraseña"),
      "nueva-clave"
    );
    await user.click(screen.getByRole("button", { name: "Guardar contraseña" }));

    expect(
      await screen.findByRole("status")
    ).toHaveTextContent("Contraseña actualizada correctamente.");
    expect(kanbanApi.changePassword).toHaveBeenCalledWith(
      "usuario",
      "contraseña",
      "nueva-clave"
    );
  });
});
