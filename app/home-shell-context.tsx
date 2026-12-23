"use client";

import React, { createContext, useContext } from "react";

export type View = "home" | "signin" | "signup" | "account";
export type ToastType = "success" | "error";

type HomeShellContextValue = {
  view: View;
  notice: string;
  go: (view: View, notice?: string) => void;
};

const HomeShellContext = createContext<HomeShellContextValue | null>(null);

// Any page can raise a toast without importing anything:
// window.dispatchEvent(new CustomEvent("sf-toast", { detail: { message: "Registered!", type: "success" } }))
export const toast = (message: string, type: ToastType = "success") => {
  window.dispatchEvent(new CustomEvent("sf-toast", { detail: { message, type } }));
};

export function HomeShellProvider({
  value,
  children,
}: {
  value: HomeShellContextValue;
  children: React.ReactNode;
}) {
  return (
    <HomeShellContext.Provider value={value}>
      {children}
    </HomeShellContext.Provider>
  );
}

export function useHomeShell(): HomeShellContextValue {
  const ctx = useContext(HomeShellContext);
  if (!ctx) {
    throw new Error("useHomeShell must be used inside HomeShellProvider");
  }
  return ctx;
}
