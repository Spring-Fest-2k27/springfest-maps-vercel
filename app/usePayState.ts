import { useCallback, useEffect, useState } from "react";
import { type AccoUser, getContingentMembers, getPaidStatus, isContingentLeader } from "./accommodation/api";

/** "checking" until the server answers, "due" while this person can still pay for something, else "paid". */
export type PayState = "checking" | "due" | "paid";

async function askServer(token: string, user: AccoUser): Promise<PayState> {
  const [self, members] = await Promise.all([getPaidStatus(token), getContingentMembers(token)]);
  // when the server can't tell us, the payment window still checks before anyone can pay
  if (members.status === "error") return "due";
  if (members.status === "member") {
    const { contingent } = members;
    // only the leader can pay for the others, so a paid member has nothing left to pay
    const othersDue =
      isContingentLeader(contingent, user) &&
      !contingent.contingent_payment_status &&
      contingent.updatedMembersInfo.some((m) => m.id !== user.id && !m.paymentStatus);
    if (othersDue) return "due";
    if (contingent.updatedMembersInfo.some((m) => m.id === user.id && m.paymentStatus)) return "paid";
  }
  return self.status === "paid" ? "paid" : "due";
}

export function usePayState(token: string | undefined, rawId: number | string | undefined): { state: PayState; refresh: () => void } {
  const [known, setKnown] = useState<{ token: string; state: PayState } | null>(null);
  const [round, setRound] = useState(0);
  const id = rawId === undefined || rawId === "" ? undefined : Number(rawId);

  useEffect(() => {
    if (!token) return;
    let stopped = false;
    const finish = (state: PayState) => { if (!stopped) setKnown({ token, state }); };
    // a slow server must not hide the button for good
    const slow = window.setTimeout(() => setKnown((k) => (k?.token === token ? k : { token, state: "due" })), 6000);
    askServer(token, { id }).then(finish, () => finish("due")).finally(() => window.clearTimeout(slow));
    return () => { stopped = true; window.clearTimeout(slow); };
  }, [token, id, round]);

  const refresh = useCallback(() => setRound((n) => n + 1), []);
  return { state: known && known.token === token ? known.state : "checking", refresh };
}
