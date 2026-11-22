import type { BoardData, Card } from "@/lib/kanban";
import { getSessionUsername } from "@/lib/session";

const apiBaseUrl = process.env.NEXT_PUBLIC_API_URL ?? "";

export class ApiError extends Error {
  readonly status: number;
  readonly detail: string;

  constructor(status: number, detail: string) {
    super(`La solicitud falló (${status}): ${detail}`);
    this.name = "ApiError";
    this.status = status;
    this.detail = detail;
  }
}

const request = async <T>(path: string, init?: RequestInit): Promise<T> => {
  const response = await fetch(`${apiBaseUrl}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...init?.headers,
    },
  });

  if (!response.ok) {
    const body = await response.json().catch(() => null);
    const detail =
      typeof body?.detail === "string" ? body.detail : response.statusText;
    throw new ApiError(response.status, detail);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return response.json() as Promise<T>;
};

const currentUsername = () => {
  const username = getSessionUsername();
  if (!username) {
    throw new Error("No hay una sesión activa.");
  }
  return username;
};

const boardPath = (suffix = "") =>
  `/api/boards/${encodeURIComponent(currentUsername())}${suffix}`;

export type AuthResponse = {
  username: string;
};

export const registerUser = (username: string, password: string) =>
  request<AuthResponse>("/api/auth/register", {
    method: "POST",
    body: JSON.stringify({ username, password }),
  });

export const loginUser = (username: string, password: string) =>
  request<AuthResponse>("/api/auth/login", {
    method: "POST",
    body: JSON.stringify({ username, password }),
  });

export const changePassword = (
  username: string,
  currentPassword: string,
  newPassword: string
) =>
  request<{ status: string }>("/api/auth/change-password", {
    method: "POST",
    body: JSON.stringify({ username, currentPassword, newPassword }),
  });

export const getBoard = () => request<BoardData>(boardPath());

export const createCard = (columnId: string, title: string, details: string) =>
  request<Card>(boardPath(`/columns/${encodeURIComponent(columnId)}/cards`), {
    method: "POST",
    body: JSON.stringify({ title, details }),
  });

export const updateCard = (
  cardId: string,
  title: string,
  details: string
) =>
  request<Card>(boardPath(`/cards/${encodeURIComponent(cardId)}`), {
    method: "PATCH",
    body: JSON.stringify({ title, details }),
  });

export const deleteCard = (cardId: string) =>
  request<void>(boardPath(`/cards/${encodeURIComponent(cardId)}`), {
    method: "DELETE",
  });

export const renameColumn = (columnId: string, title: string) =>
  request<{ id: string; title: string }>(
    boardPath(`/columns/${encodeURIComponent(columnId)}`),
    {
      method: "PATCH",
      body: JSON.stringify({ title }),
    }
  );

export const saveCardOrder = (board: BoardData) =>
  request<{ status: string }>(boardPath("/cards/order"), {
    method: "PUT",
    body: JSON.stringify({
      columns: board.columns.map(({ id, cardIds }) => ({
        columnId: id,
        cardIds,
      })),
    }),
  });

export type ChatMessage = {
  role: "user" | "assistant";
  content: string;
};

export type BoardChatResponse = {
  reply: string;
  board: BoardData | null;
};

export const sendBoardChat = (message: string, history: ChatMessage[]) =>
  request<BoardChatResponse>(boardPath("/chat"), {
    method: "POST",
    body: JSON.stringify({ message, history }),
  });
