let open: () => void = () => {};

/** Settles once the page being opened has everything it needs. Extras, such as moving pictures, wait for it. */
export const siteOpen = new Promise<void>((resolve) => { open = resolve; });

export function openSite() {
  open();
  window.dispatchEvent(new Event("sf-ready")); // heard by the script in Preloader.tsx
}
