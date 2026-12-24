"use client";

import Link from "next/link";
import { toast } from "../toast";
import LiquidCard from "../components/scene/LiquidCard";
import LivingScene from "../components/scene/LivingScene";
import { DRAGON_WHEEL } from "./scene";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  AccoApiError,
  type AccoSession,
  type ContingentData,
  type FaqItem,
  type HallResult,
  type MembersResult,
  type PaidResult,
  type PaymentType,
  addContingentMembers,
  createContingent,
  fetchFaqs,
  findCurrentMember,
  getContingentMembers,
  getPaidStatus,
  getUserHall,
  isContingentLeader,
  joinContingent,
  leaveContingent,
  readStoredSession,
} from "./api";
import { signOut } from "../dashboard/session";
import { type PendingPayment, clearPending, readPending, savePending } from "./pendingPayment";
import { useRazorpayPayment } from "./useRazorpay";

type DialogId = "contingent" | "info" | "rules" | "faq" | "map";
type ContingentView = "choose" | "join" | "create";

const MAP_EMBED_SRC =
  "https://www.openstreetmap.org/export/embed.html?bbox=87.296%2C22.304%2C87.326%2C22.326&layer=mapnik";

const FALLBACK_FAQS: FaqItem[] = [
  {
    question: "When will accommodation registration open?",
    answer: "Booking dates have not been announced on this page yet.",
  },
  {
    question: "Can I stay with my contingent?",
    answer:
      "The contingent options are intended for group stays. Group allotment will depend on the official accommodation policy.",
  },
  {
    question: "How far is IIT Kharagpur from Kolkata?",
    answer: "Kharagpur is about 140 km west of Kolkata and is connected by road and rail.",
  },
  {
    question: "Where can I find the campus map?",
    answer: "Use the Map card or open the interactive campus map at /maps.",
  },
];

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_RE = /^\d{10}$/;

function JoinIcon() {
  return (
    <svg viewBox="0 0 64 64" fill="currentColor" aria-hidden="true">
      <circle cx="32" cy="15" r="9" />
      <circle cx="12" cy="24" r="7" />
      <circle cx="52" cy="24" r="7" />
      <path d="M19 34c0-7 6-12 13-12s13 5 13 12v23H19zM2 39c0-6 5-11 11-11 2 0 4 1 6 2-3 3-4 7-4 11v16H2zM62 39c0-6-5-11-11-11-2 0-4 1-6 2 3 3 4 7 4 11v16h13z" />
    </svg>
  );
}

function CreateIcon() {
  return (
    <svg viewBox="0 0 64 64" fill="currentColor" aria-hidden="true">
      <path d="m32 2 4 9h-8zM20 27l12-16 12 16h-5v5H25v-5zM27 36h10v7h-10zM18 55h9V43h10v12h9V33H18zM5 26l6-12 6 12zM7 29h8v27H7zM47 26l6-12 6 12zM49 29h8v27h-6V38h-4zM0 57h64v4H0z" />
      <path d="M1 37h5v18H1zm57 0h5v18h-5z" />
    </svg>
  );
}

function InfoIcon() {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true">
      <circle cx="16" cy="16" r="15" fill="currentColor" />
      <path
        d="M16 14v9m-4 0h8m-8-9h4"
        stroke="#ffca82"
        strokeWidth="2.8"
        strokeLinecap="round"
      />
      <circle cx="16" cy="9" r="1.9" fill="#ffca82" />
    </svg>
  );
}

function RulesIcon() {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true">
      <rect x="4" y="2" width="24" height="28" rx="3" fill="currentColor" />
      <path
        d="M14 9h9M14 16h9M14 23h9"
        stroke="#ffca82"
        strokeWidth="2.3"
        strokeLinecap="round"
      />
      <path
        d="m8 9 1 1 2-3m-3 9 1 1 2-3m-3 9 1 1 2-3"
        fill="none"
        stroke="#ffca82"
        strokeLinecap="round"
        strokeWidth="1.8"
      />
    </svg>
  );
}

function FaqIcon() {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true">
      <circle cx="16" cy="16" r="15" fill="currentColor" />
      <path
        d="M11.5 11a4.5 4.5 0 1 1 7 3.8c-1.8 1.2-2.5 2-2.5 3.8"
        fill="none"
        stroke="#ffca82"
        strokeWidth="2.8"
        strokeLinecap="round"
      />
      <circle cx="16" cy="23" r="1.6" fill="#ffca82" />
    </svg>
  );
}

function MapIcon() {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true">
      <path
        d="M16 1C9.6 1 5 5.7 5 12c0 8 11 19 11 19s11-11 11-19C27 5.7 22.4 1 16 1z"
        fill="currentColor"
      />
      <circle cx="16" cy="12" r="5" fill="#ffca82" />
    </svg>
  );
}

const INFO_CARDS: Array<{ id: DialogId; label: string; Icon: () => React.JSX.Element }> = [
  { id: "info", label: "Info", Icon: InfoIcon },
  { id: "rules", label: "Rules", Icon: RulesIcon },
  { id: "faq", label: "FAQ", Icon: FaqIcon },
  { id: "map", label: "Map", Icon: MapIcon },
];

const DIALOG_TITLES: Record<DialogId, string> = {
  contingent: "Contingent",
  info: "Accommodation info",
  rules: "Accommodation rules",
  faq: "Frequently asked questions",
  map: "Campus map",
};

function CrossIcon() {
  return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>;
}

/** Heading of a step inside a dialog, with the way back. */
function StepHeader({ title, onBack }: { title: string; onBack: () => void }) {
  return (
    <div className="acc-step">
      <button type="button" className="acc-back" onClick={onBack}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
        Back
      </button>
      <h3>{title}</h3>
    </div>
  );
}

function PaidState({ paid }: { paid: boolean }) {
  return <span className={`acc-paid ${paid ? "is-paid" : ""}`}>{paid ? "Paid" : "Unpaid"}</span>;
}

function SignInNotice({ expired }: { expired?: boolean }) {
  return (
    <div className="acc-auth-box">
      <p>
        {expired
          ? "Your session has expired. Please sign in again to manage accommodation."
          : "Please sign in to join or create a contingent, check hall allotment, or make a payment."}
      </p>
      {expired ? (
        <button type="button" className="acc-btn acc-btn-primary" onClick={() => signOut(true)}>
          Sign in again
        </button>
      ) : (
        <Link className="acc-btn acc-btn-primary" href="/?login=1">
          Sign in
        </Link>
      )}
    </div>
  );
}

function PendingNotice({ pending, stalled, onCheck }: { pending: PendingPayment; stalled: boolean; onCheck: () => void }) {
  return (
    <div className="acc-pending" role="status">
      <b>{stalled ? "Still waiting for confirmation" : "Confirming your payment…"}</b>
      <p>Razorpay received your payment. Please don’t pay again. Payment ID: {pending.paymentId}</p>
      {stalled && (
        <>
          <p>
            If this doesn’t change by tomorrow, send the payment ID to{" "}
            <a href="mailto:accommodation@springfest.in">accommodation@springfest.in</a>
          </p>
          <button type="button" className="acc-text-btn" onClick={onCheck}>Check again</button>
        </>
      )}
    </div>
  );
}

function PaymentPanel({
  session,
  paymentType,
  onClose,
  onPaymentSuccess,
}: {
  session: AccoSession;
  paymentType: PaymentType;
  onClose: () => void;
  onPaymentSuccess: (type: PaymentType, paymentId: string) => void;
}) {
  const [checkIn, setCheckIn] = useState("");
  const [checkOut, setCheckOut] = useState("");
  const [emergencyNumber, setEmergencyNumber] = useState("");
  const [validationError, setValidationError] = useState("");
  const razorpay = useRazorpayPayment();

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setValidationError("");
    razorpay.reset();

    if (!checkIn) {
      setValidationError("Please select a check-in date.");
      return;
    }
    if (!checkOut) {
      setValidationError("Please select a check-out date.");
      return;
    }
    if (checkOut <= checkIn) {
      setValidationError("Check-out date must be after the check-in date.");
      return;
    }
    const cleanPhone = emergencyNumber.replace(/\D/g, "");
    if (!PHONE_RE.test(cleanPhone)) {
      setValidationError("Please enter a valid 10-digit emergency phone number.");
      return;
    }

    await razorpay.startPayment(
      session.token,
      {
        check_in: checkIn,
        check_out: checkOut,
        emergency_number: cleanPhone,
        type_of_acco: "Common",
        type_of_payment: paymentType,
      },
      {
        name: session.user.name,
        email: session.user.email,
        contact: cleanPhone,
      },
      (response) => onPaymentSuccess(paymentType, response.razorpay_payment_id)
    );
  };

  const displayError = validationError || razorpay.error;

  return (
    <form className="acc-panel" onSubmit={handleSubmit}>
      <StepHeader
        title={paymentType === "Contingent" ? "Pay for whole contingent" : "Pay individually"}
        onBack={onClose}
      />
      <p className="acc-hint">Common accommodation. You will pay securely through Razorpay.</p>

      <div className="acc-field-row">
        <label className="acc-field">
          <span>Check-in date</span>
          <input
            type="date"
            value={checkIn}
            onChange={(e) => setCheckIn(e.target.value)}
            required
          />
        </label>
        <label className="acc-field">
          <span>Check-out date</span>
          <input
            type="date"
            value={checkOut}
            min={checkIn || undefined}
            onChange={(e) => setCheckOut(e.target.value)}
            required
          />
        </label>
      </div>

      <label className="acc-field">
        <span>Emergency contact number</span>
        <input
          type="tel"
          inputMode="numeric"
          maxLength={10}
          placeholder="10-digit mobile number"
          value={emergencyNumber}
          onChange={(e) => setEmergencyNumber(e.target.value.replace(/\D/g, "").slice(0, 10))}
          required
        />
      </label>

      {displayError && <p className="acc-alert acc-alert-error">{displayError}</p>}
      {(razorpay.message || razorpay.paymentUrl || razorpay.paymentId) && (
        <div className="acc-alert acc-alert-success">
          {razorpay.message && <p>{razorpay.message}</p>}
          {razorpay.paymentId && !razorpay.message && (
            <p>Payment completed (ID: {razorpay.paymentId}).</p>
          )}
          {razorpay.paymentUrl && (
            <a
              className="acc-btn acc-btn-primary acc-inline-btn"
              href={razorpay.paymentUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              Proceed to Razorpay
            </a>
          )}
        </div>
      )}

      <button type="submit" className="acc-btn acc-btn-primary" disabled={razorpay.loading}>
        {razorpay.loading ? "Opening Razorpay…" : "Continue to payment"}
      </button>
    </form>
  );
}

function ContingentDashboard({
  session,
  contingent,
  notice,
  selfPaid,
  pendingNotice,
  onPaid,
  onRefresh,
  onNotice,
}: {
  session: AccoSession;
  contingent: ContingentData;
  notice: string;
  selfPaid: boolean;
  /** Shown, with both pay buttons locked, while a payment is being confirmed. */
  pendingNotice: React.ReactNode;
  onPaid: (type: PaymentType, paymentId: string) => void;
  onRefresh: () => Promise<void>;
  onNotice: (msg: string) => void;
}) {
  const isLeader = isContingentLeader(contingent, session.user);
  const currentMember = findCurrentMember(contingent, session.user);
  const individualPaid = selfPaid || Boolean(currentMember?.paymentStatus);

  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");
  const [paymentMode, setPaymentMode] = useState<PaymentType | null>(null);
  const [showAdd, setShowAdd] = useState(false);
  const [rows, setRows] = useState<Array<{ sfId: string; email: string }>>([
    { sfId: "", email: "" },
  ]);
  const [adding, setAdding] = useState(false);
  const [confirmLeave, setConfirmLeave] = useState(false);
  const [leaving, setLeaving] = useState(false);

  const handleCopyCode = async () => {
    if (!contingent.code) return;
    try {
      await navigator.clipboard.writeText(contingent.code);
      setCopied(true);
      toast("Contingent code copied.");
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
      toast("Could not copy the code. Please copy it manually.", "error");
    }
  };

  const handleLeave = async () => {
    setError("");
    setLeaving(true);
    try {
      const res = await leaveContingent(session.token);
      setConfirmLeave(false);
      onNotice(res.message);
      if (res.code === 0) toast("You left the contingent.");
      else toast(res.message, "info");
      await onRefresh();
    } catch (err) {
      const message = err instanceof AccoApiError ? err.message : "Could not leave contingent.";
      setError(message);
      toast(message, "error");
    } finally {
      setLeaving(false);
    }
  };

  const handleAddMembers = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");

    const validRows = rows.map((r) => ({ sfId: r.sfId.trim(), email: r.email.trim() }));
    if (validRows.some((r) => !r.sfId || !EMAIL_RE.test(r.email))) {
      setError("Please enter a valid SF ID and email address for every member.");
      return;
    }

    setAdding(true);
    try {
      const res = await addContingentMembers(session.token, validRows);
      onNotice(`${res.message} (${res.count} added)`);
      toast(`${res.count} member${res.count === 1 ? "" : "s"} added to your contingent.`);
      setRows([{ sfId: "", email: "" }]);
      setShowAdd(false);
      await onRefresh();
    } catch (err) {
      const message = err instanceof AccoApiError ? err.message : "Could not add members.";
      setError(message);
      toast(message, "error");
    } finally {
      setAdding(false);
    }
  };

  if (paymentMode) {
    return (
      <PaymentPanel
        session={session}
        paymentType={paymentMode}
        onClose={() => setPaymentMode(null)}
        onPaymentSuccess={(type, paymentId) => {
          setPaymentMode(null);
          onPaid(type, paymentId);
        }}
      />
    );
  }

  if (isLeader && showAdd) {
    return (
    <form className="acc-panel" onSubmit={handleAddMembers}>
      <StepHeader
        title="Add members"
        onBack={() => {
          setError("");
          setShowAdd(false);
        }}
      />
      <p className="acc-hint">Enter each person’s SF ID and the email on their account.</p>
      {error && <p className="acc-alert acc-alert-error">{error}</p>}
      {rows.map((row, index) => (
        <div className="acc-member-input-row" key={index}>
          <input
            type="text"
            placeholder="SF ID"
            aria-label={`SF ID of member ${index + 1}`}
            value={row.sfId}
            onChange={(e) =>
              setRows((prev) =>
                prev.map((item, i) =>
                  i === index ? { ...item, sfId: e.target.value } : item
                )
              )
            }
            required
          />
          <input
            type="email"
            placeholder="Email"
            aria-label={`Email of member ${index + 1}`}
            value={row.email}
            onChange={(e) =>
              setRows((prev) =>
                prev.map((item, i) =>
                  i === index ? { ...item, email: e.target.value } : item
                )
              )
            }
            required
          />
          {rows.length > 1 && (
            <button
              type="button"
              className="acc-remove"
              aria-label={`Remove member ${index + 1}`}
              onClick={() => setRows((prev) => prev.filter((_, i) => i !== index))}
            >
              <CrossIcon />
            </button>
          )}
        </div>
      ))}
      <div className="acc-form-end">
        <button
          type="button"
          className="acc-text-btn"
          onClick={() => setRows((prev) => [...prev, { sfId: "", email: "" }])}
        >
          Add another person
        </button>
        <button type="submit" className="acc-btn acc-btn-primary" disabled={adding}>
          {adding ? "Adding…" : "Add to contingent"}
        </button>
      </div>
    </form>
    );
  }

  return (
    <div className="acc-dashboard">
      {notice && <p className="acc-alert acc-alert-success">{notice}</p>}
      {error && <p className="acc-alert acc-alert-error">{error}</p>}

      <div className="acc-summary-top">
        <div>
          <h3 className="acc-contingent-name">{contingent.contingent_name}</h3>
          <p className="acc-meta">
            {isLeader ? "You lead this contingent" : "You are a member"} · ID {contingent.id}
          </p>
        </div>
        <PaidState paid={contingent.contingent_payment_status} />
      </div>

      {contingent.code && (
        <div className="acc-code-row">
          <div>
            <span className="acc-code-label">Contingent code</span>
            <code className="acc-code-value">{contingent.code}</code>
          </div>
          <button type="button" className="acc-text-btn" onClick={handleCopyCode}>
            {copied ? "Copied" : "Copy code"}
          </button>
        </div>
      )}

      {pendingNotice}

      <div className="acc-action-bar">
        {isLeader && (
          <button
            type="button"
            className="acc-btn acc-btn-primary"
            disabled={contingent.contingent_payment_status || Boolean(pendingNotice)}
            onClick={() => setPaymentMode("Contingent")}
          >
            {contingent.contingent_payment_status ? "Contingent paid" : "Pay for whole contingent"}
          </button>
        )}
        <button
          type="button"
          className={`acc-btn ${isLeader ? "acc-btn-secondary" : "acc-btn-primary"}`}
          disabled={individualPaid || Boolean(pendingNotice)}
          onClick={() => setPaymentMode("Individual")}
        >
          {individualPaid ? "Your payment is done" : "Pay individually"}
        </button>
      </div>

      <div className="acc-members-section">
        <div className="acc-section-head">
          <h3>Members ({contingent.updatedMembersInfo.length})</h3>
          {isLeader && (
            <button
              type="button"
              className="acc-text-btn"
              onClick={() => {
                setError("");
                setShowAdd(true);
              }}
            >
              Add members
            </button>
          )}
        </div>
        {contingent.updatedMembersInfo.length === 0 ? (
          <p className="acc-hint">No members listed yet.</p>
        ) : (
          <ul className="acc-member-list">
            {contingent.updatedMembersInfo.map((member) => {
              const isRowLeader = member.id === contingent.leaderId;
              const isYou = currentMember?.id === member.id;
              return (
                <li className="acc-member-item" key={`${member.id}-${member.sfId}`}>
                  <div className="acc-member-info">
                    <strong>
                      {member.name}
                      {isYou ? " (You)" : ""}
                      {isRowLeader ? " · Leader" : ""}
                    </strong>
                    <span>
                      {member.sfId}
                      {member.email ? ` · ${member.email}` : ""}
                    </span>
                  </div>
                  <PaidState paid={member.paymentStatus} />
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <div className="acc-leave-bar">
        {!confirmLeave ? (
          <button
            type="button"
            className="acc-text-btn is-danger"
            onClick={() => setConfirmLeave(true)}
          >
            Leave contingent
          </button>
        ) : (
          <div className="acc-confirm-row">
            <span>Leave {contingent.contingent_name}?</span>
            <button
              type="button"
              className="acc-btn acc-btn-danger"
              disabled={leaving}
              onClick={handleLeave}
            >
              {leaving ? "Leaving…" : "Yes, leave"}
            </button>
            <button
              type="button"
              className="acc-text-btn"
              onClick={() => setConfirmLeave(false)}
            >
              Cancel
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default function AccommodationClient() {
  const [activeDialog, setActiveDialog] = useState<DialogId | null>(null);
  const [session, setSession] = useState<AccoSession | null>(null);

  const [contingentView, setContingentView] = useState<ContingentView>("choose");
  const [membersState, setMembersState] = useState<
    MembersResult | { status: "idle" } | { status: "loading" }
  >({ status: "idle" });
  const [contingentNotice, setContingentNotice] = useState("");

  const [joinId, setJoinId] = useState("");
  const [joinCode, setJoinCode] = useState("");
  const [joinSubmitting, setJoinSubmitting] = useState(false);
  const [joinError, setJoinError] = useState("");

  const [createName, setCreateName] = useState("");
  const [createSubmitting, setCreateSubmitting] = useState(false);
  const [createError, setCreateError] = useState("");

  const [soloPayOpen, setSoloPayOpen] = useState(false);

  const [hallState, setHallState] = useState<
    HallResult | { status: "idle" } | { status: "loading" }
  >({ status: "idle" });
  const [infoPayOpen, setInfoPayOpen] = useState(false);

  const [paid, setPaid] = useState<PaidResult | { status: "loading" }>({ status: "loading" });
  const [pending, setPending] = useState<PendingPayment | null>(null);
  const [stalled, setStalled] = useState(false);

  const [faqs, setFaqs] = useState<FaqItem[]>(FALLBACK_FAQS);
  const [faqsLoaded, setFaqsLoaded] = useState(false);
  const [faqsLoading, setFaqsLoading] = useState(false);
  const [mapLoaded, setMapLoaded] = useState(false);

  const dialogElRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const priorOverflowRef = useRef<string>("");
  const scrollLockedRef = useRef(false);

  const refreshMembers = useCallback(async (token: string, signal?: AbortSignal) => {
    setMembersState({ status: "loading" });
    const res = await getContingentMembers(token, signal);
    setMembersState(res);
  }, []);

  const refreshHall = useCallback(async (token: string, signal?: AbortSignal) => {
    setHallState({ status: "loading" });
    const res = await getUserHall(token, signal);
    setHallState(res);
  }, []);

  const refreshPaid = useCallback(async (token: string) => {
    setPaid({ status: "loading" });
    setPaid(await getPaidStatus(token));
  }, []);

  const handlePaid = (type: PaymentType, paymentId: string) => {
    if (!session) return;
    setSoloPayOpen(false);
    setInfoPayOpen(false);
    setStalled(false);
    setPending(savePending(session.user, type, paymentId));
  };

  // Razorpay tells our server about the payment separately, so ask the server until it has it.
  useEffect(() => {
    if (!pending || stalled || !session || session.expired) return;
    let stopped = false;
    void (async () => {
      for (let attempt = 0; attempt < 30 && !stopped; attempt++) {
        let confirmed: boolean;
        if (pending.type === "Contingent") {
          const res = await getContingentMembers(session.token);
          confirmed = res.status === "member" && res.contingent.contingent_payment_status;
        } else {
          confirmed = (await getPaidStatus(session.token)).status === "paid";
        }
        if (stopped) return;
        if (confirmed) {
          clearPending();
          setPending(null);
          toast("Payment confirmed.");
          void refreshPaid(session.token);
          void refreshMembers(session.token);
          void refreshHall(session.token);
          return;
        }
        await new Promise((resolve) => window.setTimeout(resolve, attempt < 5 ? 3000 : 6000));
      }
      if (!stopped) setStalled(true);
    })();
    return () => {
      stopped = true;
    };
  }, [pending, stalled, session, refreshPaid, refreshMembers, refreshHall]);

  const closeDialog = useCallback(() => {
    setActiveDialog((current) => {
      if (!current) return current;
      if (scrollLockedRef.current) {
        document.body.style.overflow = priorOverflowRef.current;
        scrollLockedRef.current = false;
      }
      const opener = triggerRef.current;
      triggerRef.current = null;
      requestAnimationFrame(() => opener?.focus({ preventScroll: true }));
      return null;
    });
  }, []);

  const openDialog = useCallback(
    (id: DialogId, trigger: HTMLButtonElement) => {
      if (activeDialog === id) return;

      const currentSession = readStoredSession();
      setSession(currentSession);
      setContingentView("choose");
      setJoinError("");
      setCreateError("");
      setContingentNotice("");
      setSoloPayOpen(false);
      setInfoPayOpen(false);

      triggerRef.current = trigger;
      if (!scrollLockedRef.current) {
        priorOverflowRef.current = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        scrollLockedRef.current = true;
      }
      setActiveDialog(id);

      if (id === "map" && !mapLoaded) {
        setMapLoaded(true);
      }

      if ((id === "contingent" || id === "info") && currentSession && !currentSession.expired) {
        setStalled(false);
        setPending(readPending(currentSession.user));
        void refreshPaid(currentSession.token);
      }

      if (id === "contingent" && currentSession && !currentSession.expired) {
        void refreshMembers(currentSession.token);
      }

      if (id === "info" && currentSession && !currentSession.expired) {
        void refreshHall(currentSession.token);
      }

      if (id === "faq" && !faqsLoaded && !faqsLoading) {
        setFaqsLoading(true);
        fetchFaqs()
          .then((items) => {
            if (items.length > 0) setFaqs(items);
          })
          .catch(() => {
            /* Keep fallback FAQs if remote request fails */
          })
          .finally(() => {
            setFaqsLoading(false);
            setFaqsLoaded(true);
          });
      }
    },
    [activeDialog, faqsLoaded, faqsLoading, mapLoaded, refreshHall, refreshMembers, refreshPaid]
  );

  // Not a native <dialog>: showModal() would leave Razorpay Checkout behind it and unclickable.
  useEffect(() => {
    if (!activeDialog) return;
    dialogElRef.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (document.querySelector(".razorpay-container")?.checkVisibility()) return;
      if (e.key === "Escape") {
        e.stopPropagation();
        closeDialog();
      } else if (e.key === "Tab" && dialogElRef.current) {
        const items = [...dialogElRef.current.querySelectorAll<HTMLElement>("a[href], button:not(:disabled), input, summary, iframe")];
        const edge = e.shiftKey ? items[0] : items[items.length - 1];
        const inside = dialogElRef.current.contains(document.activeElement);
        if (!inside || document.activeElement === edge || (e.shiftKey && document.activeElement === dialogElRef.current)) {
          e.preventDefault();
          (e.shiftKey ? items[items.length - 1] : items[0])?.focus();
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [activeDialog, closeDialog]);

  useEffect(() => {
    return () => {
      if (scrollLockedRef.current) {
        document.body.style.overflow = priorOverflowRef.current;
        scrollLockedRef.current = false;
      }
    };
  }, []);

  const pendingNotice = pending && (
    <PendingNotice pending={pending} stalled={stalled} onCheck={() => setStalled(false)} />
  );

  const handleJoinSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!session || session.expired) return;
    setJoinError("");
    if (!joinId.trim() || !joinCode.trim()) {
      setJoinError("Please enter both Contingent ID and Contingent Code.");
      return;
    }

    setJoinSubmitting(true);
    try {
      const res = await joinContingent(session.token, joinId, joinCode);
      setJoinId("");
      setJoinCode("");
      setContingentNotice(res.message);
      toast("You joined the contingent.");
      await refreshMembers(session.token);
    } catch (err) {
      const message = err instanceof AccoApiError ? err.message : "Could not join contingent.";
      setJoinError(message);
      toast(message, "error");
    } finally {
      setJoinSubmitting(false);
    }
  };

  const handleCreateSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!session || session.expired) return;
    setCreateError("");
    if (!createName.trim()) {
      setCreateError("Please enter a contingent name.");
      return;
    }

    setCreateSubmitting(true);
    try {
      const res = await createContingent(session.token, createName);
      setCreateName("");
      setContingentNotice(
        res.contingentId
          ? `${res.message} Contingent ID: ${res.contingentId}`
          : res.message
      );
      toast("Contingent created.");
      await refreshMembers(session.token);
    } catch (err) {
      const message = err instanceof AccoApiError ? err.message : "Could not create contingent.";
      setCreateError(message);
      toast(message, "error");
    } finally {
      setCreateSubmitting(false);
    }
  };

  const renderContingentDialogBody = () => {
    if (!session || session.expired) {
      return <SignInNotice expired={Boolean(session?.expired)} />;
    }

    if (membersState.status === "loading" || membersState.status === "idle") {
      return <p className="acc-hint">Checking your contingent status…</p>;
    }

    if (membersState.status === "error") {
      if (membersState.expired) return <SignInNotice expired />;
      return (
        <div className="acc-auth-box">
          <p className="acc-alert acc-alert-error">{membersState.message}</p>
          <button
            type="button"
            className="acc-btn acc-btn-secondary"
            onClick={() => void refreshMembers(session.token)}
          >
            Retry
          </button>
        </div>
      );
    }

    if (membersState.status === "member") {
      return (
        <ContingentDashboard
          session={session}
          contingent={membersState.contingent}
          notice={contingentNotice}
          selfPaid={paid.status === "paid"}
          pendingNotice={pendingNotice}
          onPaid={handlePaid}
          onNotice={setContingentNotice}
          onRefresh={() => refreshMembers(session.token)}
        />
      );
    }

    const soloPaid = paid.status === "paid";

    if (soloPayOpen) {
      return (
        <PaymentPanel
          session={session}
          paymentType="Individual"
          onClose={() => setSoloPayOpen(false)}
          onPaymentSuccess={handlePaid}
        />
      );
    }

    return (
      <div className="acc-form-stack">
        {contingentNotice && (
          <p className="acc-alert acc-alert-success">{contingentNotice}</p>
        )}
        {contingentView === "choose" && <p className="acc-hint">{membersState.message}</p>}

        {contingentView === "choose" && (
          <div className="acc-choice-grid">
            <button
              type="button"
              className="acc-choice-card"
              onClick={() => {
                setJoinError("");
                setContingentView("join");
              }}
            >
              <span className="acc-choice-icon">
                <JoinIcon />
              </span>
              <span className="acc-choice-title">Join a contingent</span>
              <span className="acc-choice-hint">Use the ID and code from your leader</span>
            </button>

            <button
              type="button"
              className="acc-choice-card"
              onClick={() => {
                setCreateError("");
                setContingentView("create");
              }}
            >
              <span className="acc-choice-icon">
                <CreateIcon />
              </span>
              <span className="acc-choice-title">Create a contingent</span>
              <span className="acc-choice-hint">Start a group and invite others</span>
            </button>
          </div>
        )}

        {contingentView === "join" && (
          <form className="acc-panel" onSubmit={handleJoinSubmit}>
            <StepHeader title="Join a contingent" onBack={() => setContingentView("choose")} />
            <label className="acc-field">
              <span>Contingent ID</span>
              <input
                type="text"
                placeholder="e.g. CN000004"
                value={joinId}
                onChange={(e) => setJoinId(e.target.value)}
                required
              />
            </label>
            <label className="acc-field">
              <span>Contingent code</span>
              <input
                type="text"
                placeholder="e.g. rfymT8"
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value)}
                required
              />
            </label>
            {joinError && <p className="acc-alert acc-alert-error">{joinError}</p>}
            <button
              type="submit"
              className="acc-btn acc-btn-primary"
              disabled={joinSubmitting}
            >
              {joinSubmitting ? "Joining…" : "Join contingent"}
            </button>
          </form>
        )}

        {contingentView === "create" && (
          <form className="acc-panel" onSubmit={handleCreateSubmit}>
            <StepHeader title="Create a contingent" onBack={() => setContingentView("choose")} />
            <label className="acc-field">
              <span>Contingent name</span>
              <input
                type="text"
                placeholder="Enter your contingent name"
                value={createName}
                onChange={(e) => setCreateName(e.target.value)}
                required
              />
            </label>
            {createError && <p className="acc-alert acc-alert-error">{createError}</p>}
            <button
              type="submit"
              className="acc-btn acc-btn-primary"
              disabled={createSubmitting}
            >
              {createSubmitting ? "Creating…" : "Create contingent"}
            </button>
          </form>
        )}

        {contingentView === "choose" && pendingNotice}

        {contingentView === "choose" && (
          <div className="acc-solo-box">
            <p>
              <strong>Coming solo?</strong> Pay for yourself without a contingent.
            </p>
            <button
              type="button"
              className="acc-btn acc-btn-secondary"
              disabled={soloPaid || Boolean(pending) || paid.status === "loading"}
              onClick={() => setSoloPayOpen(true)}
            >
              {soloPaid ? "Payment done" : "Pay individually"}
            </button>
          </div>
        )}
      </div>
    );
  };

  const renderInfoBody = () => {
    const expired = Boolean(
      session?.expired || (paid.status === "error" && paid.expired) || (hallState.status === "error" && hallState.expired)
    );

    if (infoPayOpen && session && !expired) {
      return (
        <PaymentPanel
          session={session}
          paymentType="Individual"
          onClose={() => setInfoPayOpen(false)}
          onPaymentSuccess={handlePaid}
        />
      );
    }

    return (
      <>
        {session && !expired ? (
          <article>
            <h3>Your stay</h3>
            <dl className="acc-facts">
              <div>
                <dt>Payment</dt>
                <dd>
                  {paid.status === "loading" ? "Checking…" : paid.status === "error" ? "Could not check" : (
                    <PaidState paid={paid.status === "paid"} />
                  )}
                </dd>
              </div>
              <div>
                <dt>Hall</dt>
                <dd>
                  {hallState.status === "loading" || hallState.status === "idle"
                    ? "Checking…"
                    : hallState.status === "alloted"
                      ? hallState.hall
                      : hallState.message}
                </dd>
              </div>
            </dl>
            {pendingNotice}
            {!pending && (paid.status === "unpaid" || paid.status === "error") && (
              <button
                type="button"
                className="acc-btn acc-btn-primary"
                onClick={() => setInfoPayOpen(true)}
              >
                Pay individually
              </button>
            )}
          </article>
        ) : (
          <article>
            <SignInNotice expired={expired} />
          </article>
        )}

        <article>
          <h3>About Spring Fest</h3>
          <p>
            Spring Fest, since its inception in 1960, has stood as a celebration of art and
            culture, with diverse events, performances and visitors from across the country.
          </p>
        </article>
        <article>
          <h3>Getting to Kharagpur</h3>
          <p>
            Kharagpur is about 140 km west of Kolkata and is well connected by road and rail.
            The IIT Kharagpur campus is a short ride from Kharagpur station.
          </p>
          <p>
            <Link href="/maps">Explore the campus map</Link>
          </p>
        </article>
      </>
    );
  };

  const renderDialog = (id: DialogId, body: React.ReactNode) => {
    if (activeDialog !== id) return null;
    return (
      <div
        className="acc-backdrop"
        onMouseDown={(event) => {
          if (event.target === event.currentTarget) closeDialog();
        }}
      >
        <div
          className="acc-dialog"
          id={`acc-${id}`}
          role="dialog"
          aria-modal="true"
          aria-labelledby={`acc-${id}-title`}
          tabIndex={-1}
          ref={dialogElRef}
        >
          <div className="acc-dialog-inner">
            <div className="acc-dialog-heading">
              <h2 id={`acc-${id}-title`}>{DIALOG_TITLES[id]}</h2>
              <button
                type="button"
                className="acc-close"
                aria-label={`Close ${DIALOG_TITLES[id]}`}
                onClick={closeDialog}
              >
                <CrossIcon />
              </button>
            </div>
            <div className="acc-dialog-body">{body}</div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="sf-accommodation">
      <LivingScene src="/scenes/dragon-wheel.webp" width={1670} height={941} motion={DRAGON_WHEEL} focus={0.94} from={0.1} />

      <div className="acc-stay">
        <h1>Accommodation</h1>
        <LiquidCard
          tone="water"
          className="acc-main-card"
          label="Contingent"
          hint="Join, create or pay for your stay"
          icon={<JoinIcon />}
          aria-haspopup="dialog"
          aria-controls="acc-contingent"
          onClick={(e) => openDialog("contingent", e.currentTarget)}
        />
        <nav className="acc-cards" aria-label="Accommodation information">
          {INFO_CARDS.map(({ id, label, Icon }, i) => (
            <LiquidCard
              key={id}
              tone="water"
              index={i + 1}
              label={label}
              icon={<Icon />}
              aria-haspopup="dialog"
              aria-controls={`acc-${id}`}
              onClick={(e) => openDialog(id, e.currentTarget)}
            />
          ))}
        </nav>
      </div>

      {renderDialog("contingent", renderContingentDialogBody())}
      {renderDialog("info", renderInfoBody())}
      {renderDialog(
        "rules",
        <>
          <p>
            We care about our campus as much as we care about making Spring Fest memorable
            for everyone.
          </p>
          <p>
            Respect the campus and other guests, keep shared spaces clean, and follow
            instructions from the accommodation team.
          </p>
          <p className="acc-hint">
            The official accommodation rulebook is awaiting publication.
          </p>
        </>
      )}
      {renderDialog(
        "faq",
        <>
          {faqsLoading && <p className="acc-hint">Loading FAQs…</p>}
          {faqs.map((item, idx) => (
            <details key={`${idx}-${item.question}`} open={idx === 0}>
              <summary>{item.question}</summary>
              <p>{item.answer}</p>
            </details>
          ))}
        </>
      )}
      {renderDialog(
        "map",
        <>
          <p>Explore IIT Kharagpur and plan where to meet your contingent.</p>
          <div className="acc-map">
            <iframe
              title="Map of IIT Kharagpur"
              loading="lazy"
              src={mapLoaded ? MAP_EMBED_SRC : undefined}
            />
          </div>
          <Link className="acc-btn acc-btn-secondary" href="/maps">
            Open interactive campus map
          </Link>
        </>
      )}
    </div>
  );
}
