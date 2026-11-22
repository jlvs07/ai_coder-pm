export const SESSION_KEY = "kanban-mvp-session";
export const SESSION_EVENT = "kanban-session-change";

const LEGACY_SESSION_VALUE = "authenticated";
const LEGACY_USERNAME = "usuario";

const hasWindow = () => typeof window !== "undefined";

export const getSessionUsername = (): string | null => {
  if (!hasWindow()) {
    return null;
  }

  const stored = window.localStorage.getItem(SESSION_KEY);
  if (!stored) {
    return null;
  }
  return stored === LEGACY_SESSION_VALUE ? LEGACY_USERNAME : stored;
};

export const setSessionUsername = (username: string) => {
  if (!hasWindow()) {
    return;
  }

  window.localStorage.setItem(SESSION_KEY, username);
  window.dispatchEvent(new Event(SESSION_EVENT));
};

export const clearSession = () => {
  if (!hasWindow()) {
    return;
  }

  window.localStorage.removeItem(SESSION_KEY);
  window.dispatchEvent(new Event(SESSION_EVENT));
};

export const subscribeToSession = (callback: () => void) => {
  if (!hasWindow()) {
    return () => {};
  }

  window.addEventListener("storage", callback);
  window.addEventListener(SESSION_EVENT, callback);

  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(SESSION_EVENT, callback);
  };
};
