import { useCallback, useEffect, useState } from "react";
import { toast } from "../toast";
import { type AccoUser, type PaymentType, getContingentMembers, getPaidStatus } from "./api";
import { type PendingPayment, clearPending, readPending, savePending } from "./pendingPayment";

/**
 * Razorpay tells our server about a payment separately from the browser. This remembers the payment,
 * asks the server until it shows as paid, then calls onConfirmed. `onConfirmed` must be stable.
 */
export function usePendingPayment(token: string | undefined, onConfirmed: (type: PaymentType) => void) {
  const [pending, setPending] = useState<PendingPayment | null>(null);
  const [stalled, setStalled] = useState(false);

  const restore = useCallback((user: AccoUser) => {
    setStalled(false);
    setPending(readPending(user));
  }, []);
  const start = useCallback((user: AccoUser, type: PaymentType, paymentId: string) => {
    setStalled(false);
    setPending(savePending(user, type, paymentId));
  }, []);
  const retry = useCallback(() => setStalled(false), []);

  useEffect(() => {
    if (!pending || stalled || !token) return;
    let stopped = false;
    void (async () => {
      for (let attempt = 0; attempt < 30 && !stopped; attempt++) {
        let confirmed: boolean;
        if (pending.type === "Contingent") {
          const res = await getContingentMembers(token);
          confirmed = res.status === "member" && res.contingent.contingent_payment_status;
        } else {
          confirmed = (await getPaidStatus(token)).status === "paid";
        }
        if (stopped) return;
        if (confirmed) {
          clearPending();
          setPending(null);
          toast("Payment confirmed.");
          onConfirmed(pending.type);
          return;
        }
        await new Promise((resolve) => window.setTimeout(resolve, attempt < 5 ? 3000 : 6000));
      }
      if (!stopped) setStalled(true);
    })();
    return () => {
      stopped = true;
    };
  }, [pending, stalled, token, onConfirmed]);

  return { pending, stalled, restore, start, retry };
}
