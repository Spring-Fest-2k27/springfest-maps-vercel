import { useCallback, useEffect, useState } from "react";
import { userApi } from "../session";

/** Loads a list endpoint and exposes a reload for after a submit. */
export function useList<T>(token: string, path: string) {
  const [state, setState] = useState<{ status: "loading" | "ready" | "error"; items: T[]; error: string }>({ status: "loading", items: [], error: "" });

  const reload = useCallback(async () => {
    const r = await userApi(token, path);
    if (r.ok) setState({ status: "ready", items: Array.isArray(r.data) ? r.data : [], error: "" });
    else setState({ status: "error", items: [], error: r.message });
  }, [token, path]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- state is only set after the request resolves
    void reload();
  }, [reload]);

  return { ...state, reload };
}

export const formatDate = (value?: string) => {
  const date = value ? new Date(value) : null;
  return date && !Number.isNaN(date.getTime()) ? date.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "";
};
