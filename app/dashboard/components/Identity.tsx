import { useState } from "react";
import { toast } from "../../toast";
import type { DashUser } from "../session";

/** Avatar medallion, name and SF ID. */
export default function Identity({ user }: { user: DashUser }) {
  const [broken, setBroken] = useState(false);

  const copyId = async () => {
    try {
      await navigator.clipboard.writeText(user.sfId || "");
      toast("SF ID copied.");
    } catch {
      toast("Could not copy your SF ID. Please copy it manually.", "error");
    }
  };

  return (
    <div className="dsh-identity">
      <div className="dsh-medallion">
        {user.picture && !broken ? (
          <img src={user.picture} alt="" referrerPolicy="no-referrer" onError={() => setBroken(true)} />
        ) : (
          <span className="dsh-rabbit" />
        )}
      </div>
      <h1>{user.name || "Spring Fest Guest"}</h1>
      {user.sfId && (
        <button type="button" className="dsh-sfid" onClick={copyId} aria-label={`Copy SF ID ${user.sfId}`}>
          SF-ID: {user.sfId}
          <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="8" y="8" width="12" height="12" rx="2" /><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" /></svg>
        </button>
      )}
    </div>
  );
}
