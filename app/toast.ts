export type ToastType = "success" | "error" | "info";

/** Shows a message in the site-wide Toaster (rendered by app/layout.tsx). */
export const toast = (message: string, type: ToastType = "success") => {
  window.dispatchEvent(new CustomEvent("sf-toast", { detail: { message, type } }));
};

const PENDING_KEY = "sf-pending-toast";

/** For actions that end in a full page load: the Toaster shows it once the next page is up. */
export const toastOnNextPage = (message: string, type: ToastType = "success") => {
  try { sessionStorage.setItem(PENDING_KEY, JSON.stringify({ message, type })); } catch { /* storage blocked */ }
};

export const flushPendingToast = () => {
  try {
    const raw = sessionStorage.getItem(PENDING_KEY);
    if (!raw) return;
    sessionStorage.removeItem(PENDING_KEY);
    const { message, type } = JSON.parse(raw);
    toast(message, type);
  } catch { /* storage blocked */ }
};
