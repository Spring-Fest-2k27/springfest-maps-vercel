const OPEN = "sf-open-sign-in";

/** Goes to the sign-in form without reloading the site. `replace` leaves the current page out of the Back button's history. */
export const openSignIn = (replace = false) => {
  window.dispatchEvent(new CustomEvent(OPEN, { detail: { replace } }));
};

/** For RootShell, which does the switching. Returns its clean-up. */
export const onOpenSignIn = (listener: (replace: boolean) => void) => {
  const heard = (e: Event) => listener(!!(e as CustomEvent<{ replace: boolean }>).detail?.replace);
  window.addEventListener(OPEN, heard);
  return () => window.removeEventListener(OPEN, heard);
};
