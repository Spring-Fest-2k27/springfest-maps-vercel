type Listener = (payload: Record<string, unknown>) => void;
const listeners = new Set<Listener>();
export function publishEventUpdate(payload: Record<string, unknown>) { for (const listener of listeners) listener(payload); }
export function subscribeEventUpdates(listener: Listener) { listeners.add(listener); return () => listeners.delete(listener); }
