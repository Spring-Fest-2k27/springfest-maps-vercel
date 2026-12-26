"use client";

import React, { createContext, Fragment, useContext } from "react";

export type View = "home" | "signin" | "signup" | "account";

type HomeShellContextValue = {
  view: View;
  notice: string;
  go: (view: View, notice?: string) => void;
  /** Goes up whenever someone signs in or out. */
  visitor: number;
  newVisitor: () => void;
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

/** Next keeps visited pages alive. This starts the page afresh for each person, so nobody sees the last one's details. */
export function PerVisitor({ children }: { children: React.ReactNode }) {
  return <Fragment key={useHomeShell().visitor}>{children}</Fragment>;
}
