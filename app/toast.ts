export type ToastType = "success" | "error" | "info";

/** Shows a message in the site-wide Toaster (rendered by app/layout.tsx). */
export const toast = (message: string, type: ToastType = "success") => {
  window.dispatchEvent(new CustomEvent("sf-toast", { detail: { message, type } }));
};
