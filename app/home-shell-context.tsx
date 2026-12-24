"use client";

import React, { createContext, useContext } from "react";

export type View = "home" | "signin" | "signup" | "account";

type HomeShellContextValue = {
  view: View;
  notice: string;
  go: (view: View, notice?: string) => void;
};

const HomeShellContext = createContext<HomeShellContextValue | null>(null);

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
