// Native dialogs handle focus trapping and Escape; restore focus to the originating signboard.
export function mountAccommodation(root) {
  const controller = new AbortController();
  const on = (element, event, callback) => element.addEventListener(event, callback, { signal: controller.signal });
  const dialogs = Array.from(root.querySelectorAll(".acc-dialog"));
  let activeDialog = null;
  let trigger = null;
  let priorOverflow = "";
  root.querySelectorAll("[data-open]").forEach((button) => {
    on(button, "click", () => {
      const dialog = root.querySelector("#acc-" + button.dataset.open);
      if (!dialog || activeDialog) return;
      trigger = button;
      activeDialog = dialog;
      priorOverflow = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      const frame = dialog.querySelector("[data-map-src]");
      if (frame && !frame.hasAttribute("src")) frame.src = frame.dataset.mapSrc;
      dialog.showModal();
    });
  });
  dialogs.forEach((dialog) => {
    on(dialog.querySelector("[data-close]"), "click", () => dialog.close());
    on(dialog, "click", (event) => {
      if (event.target === dialog) {
        const bounds = dialog.getBoundingClientRect();
        if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close();
      }
    });
    on(dialog, "close", () => {
      if (activeDialog !== dialog) return;
      document.body.style.overflow = priorOverflow;
      activeDialog = null;
      trigger?.focus({ preventScroll: true });
      trigger = null;
    });
  });
  return () => {
    controller.abort();
    if (activeDialog) {
      activeDialog.close();
      document.body.style.overflow = priorOverflow;
    }
  };
}
