"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "../toast";
import { Select } from "../components/Sheet";
import LiquidCard from "../components/scene/LiquidCard";
import LivingScene from "../components/scene/LivingScene";
import { SfIdBarcode } from "../SfIdBarcode";
import { CHECK_IN_DATES, checkOutDates } from "./stayDates";
import { DRAGON_WHEEL, DRAGON_WHEEL_TALL } from "./scene";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  AccoApiError,
  type AccoSession,
  type ContingentData,
  type HallResult,
  type MembersResult,
  type PaidResult,
  type PaymentType,
  addContingentMembers,
  createContingent,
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
import { FAQS, INFO, KEY_RULES, MAP_SRC, RULES, TRAVEL, type Section, hallMapUrl } from "./content";
import type { PendingPayment } from "./pendingPayment";
import { PAYMENTS_OPEN, PAYMENTS_SOON } from "../payments";
import { usePaymentForm } from "./usePaymentForm";
import { usePendingPayment } from "./usePendingPayment";

type DialogId = "contingent" | "info" | "faq" | "rules" | "map";
type ContingentView = "choose" | "join" | "create";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function CrownIcon() {
  return (
    <svg className="acc-crown" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M3 7.5l4.6 4L12 4.5l4.4 7 4.6-4L19.2 17H4.8zM4.8 18.6h14.4V21H4.8z" />
    </svg>
  );
}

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
  { id: "faq", label: "FAQ", Icon: FaqIcon },
  { id: "map", label: "Map", Icon: MapIcon },
];

const DIALOG_TITLES: Record<DialogId, string> = {
  contingent: "Contingent",
  info: "Accommodation info",
  faq: "Frequently asked questions",
  rules: "Rules",
  map: "Map and directions",
};

function CrossIcon() {
  return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>;
}

function Sections({ items }: { items: Section[] }) {
  return items.map(({ heading, body }) => (
    <article key={heading}>
      <h3>{heading}</h3>
      {body.map((text) => <p key={text}>{text}</p>)}
    </article>
  ));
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
          : "Please sign in to join or create a contingent, check hall allotment, or see your payment status."}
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

function PaymentsSoon() {
  return <button type="button" className="acc-btn acc-btn-pay" disabled>{PAYMENTS_SOON}</button>;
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
  const form = usePaymentForm({
    token: session.token,
    paymentType,
    prefill: { name: session.user.name, email: session.user.email },
    onSuccess: (response) => onPaymentSuccess(paymentType, response.razorpay_payment_id),
  });

  return (
    <form className="acc-panel" onSubmit={form.handleSubmit}>
      <StepHeader
        title={paymentType === "Contingent" ? "Pay for whole contingent" : "Pay individually"}
        onBack={onClose}
      />
      <p className="acc-hint">Common accommodation. You will pay securely through Razorpay.</p>

      <div className="acc-field-row">
        <label className="acc-field">
          <span>Check-in date</span>
          <Select label="Check-in date" placeholder="Select a date" title="Check-in date" options={CHECK_IN_DATES} value={form.checkIn} onChange={form.setCheckIn} />
        </label>
        <label className="acc-field">
          <span>Check-out date</span>
          <Select label="Check-out date" placeholder="Select a date" title="Check-out date" options={checkOutDates(form.checkIn)} value={form.checkOut} onChange={form.setCheckOut} />
        </label>
      </div>

      <label className="acc-field">
        <span>Emergency contact number</span>
        <input
          type="tel"
          inputMode="numeric"
          maxLength={10}
          placeholder="10-digit mobile number"
          value={form.emergencyNumber}
          onChange={(e) => form.updatePhone(e.target.value)}
          required
        />
      </label>

      {form.error && <p className="acc-alert acc-alert-error">{form.error}</p>}
      {(form.message || form.paymentUrl || form.paymentId) && (
        <div className="acc-alert acc-alert-success">
          {form.message && <p>{form.message}</p>}
          {form.paymentId && !form.message && (
            <p>Payment completed (ID: {form.paymentId}).</p>
          )}
          {form.paymentUrl && (
            <a
              className="acc-btn acc-btn-pay acc-inline-btn"
              href={form.paymentUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              Proceed to Razorpay
            </a>
          )}
        </div>
      )}

      <button type="submit" className="acc-btn acc-btn-pay" disabled={form.loading}>
        {form.loading ? "Opening Razorpay…" : "Continue to payment"}
      </button>
    </form>
  );
}

function ContingentDashboard({
  session,
  contingent,
  selfPaid,
  pendingNotice,
  onPaid,
  onRefresh,
}: {
  session: AccoSession;
  contingent: ContingentData;
  selfPaid: boolean;
  /** Shown, with both pay buttons locked, while a payment is being confirmed. */
  pendingNotice: React.ReactNode;
  onPaid: (type: PaymentType, paymentId: string) => void;
  onRefresh: () => Promise<void>;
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
  // the backend deletes a contingent when its leader leaves, and only once everyone else is out
  const hasOthers = contingent.updatedMembersInfo.some((m) => m.id !== contingent.leaderId);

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
      if (res.code === 0) toast(isLeader ? "Contingent deleted." : "You left the contingent.");
      else toast(res.message, "info");
      await onRefresh();
    } catch (err) {
      const message = err instanceof AccoApiError ? err.message : `Could not ${isLeader ? "delete" : "leave"} contingent.`;
      toast(message, "error");
    } finally {
      setLeaving(false);
    }
  };

  const handleAddMembers = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");

    const validRows = rows.map((r) => ({ sfId: r.sfId.trim().toUpperCase(), email: r.email.trim() }));
    if (validRows.some((r) => !r.sfId || !EMAIL_RE.test(r.email))) {
      setError("Please enter a valid SF ID and email address for every member.");
      return;
    }

    const seenIds = new Set<string>();
    const seenEmails = new Set<string>();
    for (const row of validRows) {
      const mail = row.email.toLowerCase();
      if (seenIds.has(row.sfId) || seenEmails.has(mail)) {
        setError("Each member row must have a unique SF ID and email.");
        return;
      }
      seenIds.add(row.sfId);
      seenEmails.add(mail);
    }

    setAdding(true);
    try {
      const res = await addContingentMembers(session.token, validRows);
      toast(`${res.count} member${res.count === 1 ? "" : "s"} added to your contingent.`);
      setRows([{ sfId: "", email: "" }]);
      setShowAdd(false);
      await onRefresh();
    } catch (err) {
      const message = err instanceof AccoApiError ? err.message : "Could not add members.";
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
      <div className="acc-summary-top">
        <div>
          <h3 className="acc-contingent-name">{contingent.contingent_name}</h3>
          <p className="acc-meta">
            {isLeader ? "You lead this contingent" : "You are a member"}
          </p>
        </div>
      </div>

      <div className="acc-id">
        <span className="acc-code-label">Contingent ID</span>
        <SfIdBarcode sfId={String(contingent.id)} />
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
        {isLeader && (PAYMENTS_OPEN || contingent.contingent_payment_status) && (
          <button
            type="button"
            className={"acc-btn acc-btn-pay" + (contingent.contingent_payment_status ? " is-done" : "")}
            disabled={contingent.contingent_payment_status || Boolean(pendingNotice)}
            onClick={() => setPaymentMode("Contingent")}
          >
            {contingent.contingent_payment_status ? "Contingent paid" : "Pay for whole contingent"}
          </button>
        )}
        {!PAYMENTS_OPEN && !pendingNotice && !(individualPaid && (!isLeader || contingent.contingent_payment_status)) && <PaymentsSoon />}
        {(PAYMENTS_OPEN || individualPaid) && <button
          type="button"
          className={`acc-btn acc-btn-pay ${isLeader ? "is-second" : ""} ${individualPaid ? "is-done" : ""}`}
          disabled={individualPaid || Boolean(pendingNotice)}
          onClick={() => setPaymentMode("Individual")}
        >
          {individualPaid ? "Your payment is done" : "Pay individually"}
        </button>}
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
              const isYou = member === currentMember;
              return (
                <li className="acc-member-item" key={`${member.id}-${member.sfId}`}>
                  <div className="acc-member-info">
                    <strong>
                      {isRowLeader && <CrownIcon />}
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
          <>
            <button
              type="button"
              className="acc-text-btn is-danger"
              disabled={isLeader && hasOthers}
              onClick={() => setConfirmLeave(true)}
            >
              {isLeader ? "Delete contingent" : "Leave contingent"}
            </button>
            {isLeader && hasOthers && (
              <p className="acc-hint">You can delete the contingent after all other members have left it.</p>
            )}
          </>
        ) : (
          <div className="acc-confirm-row">
            <span>
              {isLeader ? "Delete" : "Leave"} {contingent.contingent_name}?
              {isLeader && (contingent.contingent_payment_status ? " It is already paid for, and this can’t be undone." : " This can’t be undone.")}
            </span>
            <button
              type="button"
              className="acc-btn acc-btn-danger"
              disabled={leaving}
              onClick={handleLeave}
            >
              {isLeader ? (leaving ? "Deleting…" : "Yes, delete") : leaving ? "Leaving…" : "Yes, leave"}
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
  const router = useRouter();
  const [activeDialog, setActiveDialog] = useState<DialogId | null>(null);
  const [session, setSession] = useState<AccoSession | null>(null);

  const [contingentView, setContingentView] = useState<ContingentView>("choose");
  const [membersState, setMembersState] = useState<
    MembersResult | { status: "idle" } | { status: "loading" }
  >({ status: "idle" });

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

  const token = session && !session.expired ? session.token : undefined;
  const onConfirmed = useCallback(() => {
    if (!token) return;
    void refreshPaid(token);
    void refreshMembers(token);
    void refreshHall(token);
  }, [token, refreshPaid, refreshMembers, refreshHall]);
  const { pending, stalled, restore: restorePending, start: startPending, retry } = usePendingPayment(token, onConfirmed);

  const handlePaid = (type: PaymentType, paymentId: string) => {
    if (!session) return;
    setSoloPayOpen(false);
    setInfoPayOpen(false);
    startPending(session.user, type, paymentId);
  };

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
      // contingents and their payments are for signed-in visitors only
      if (id === "contingent" && !currentSession) {
        toast("Please sign in to manage your contingent.", "info");
        router.push("/");
        return;
      }
      if (id === "contingent" && currentSession?.expired) {
        signOut(true);
        return;
      }
      setSession(currentSession);
      setContingentView("choose");
      setJoinError("");
      setCreateError("");
      setSoloPayOpen(false);
      setInfoPayOpen(false);

      triggerRef.current = trigger;
      if (!scrollLockedRef.current) {
        priorOverflowRef.current = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        scrollLockedRef.current = true;
      }
      setActiveDialog(id);

      if ((id === "contingent" || id === "info") && currentSession && !currentSession.expired) {
        restorePending(currentSession.user);
        void refreshPaid(currentSession.token);
      }

      if (id === "contingent" && currentSession && !currentSession.expired) {
        void refreshMembers(currentSession.token);
      }

      if (id === "info" && currentSession && !currentSession.expired) {
        void refreshHall(currentSession.token);
      }
    },
    [activeDialog, refreshHall, refreshMembers, refreshPaid, restorePending, router]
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
    <PendingNotice pending={pending} stalled={stalled} onCheck={retry} />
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
      await joinContingent(session.token, joinId, joinCode);
      setJoinId("");
      setJoinCode("");
      toast("You joined the contingent.");
      await refreshMembers(session.token);
    } catch (err) {
      const message = err instanceof AccoApiError ? err.message : "Could not join contingent.";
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
      await createContingent(session.token, createName);
      setCreateName("");
      toast("Contingent created.");
      await refreshMembers(session.token);
    } catch (err) {
      const message = err instanceof AccoApiError ? err.message : "Could not create contingent.";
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
          selfPaid={paid.status === "paid"}
          pendingNotice={pendingNotice}
          onPaid={handlePaid}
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
              <strong>Coming solo?</strong> {PAYMENTS_OPEN ? "Pay for yourself without a contingent." : "You don’t need a contingent."}
            </p>
            {!PAYMENTS_OPEN && !soloPaid ? <PaymentsSoon /> : <button
              type="button"
              className={"acc-btn acc-btn-pay" + (soloPaid ? " is-done" : "")}
              disabled={soloPaid || Boolean(pending) || paid.status === "loading"}
              onClick={() => setSoloPayOpen(true)}
            >
              {soloPaid ? "Payment done" : "Pay individually"}
            </button>}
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
                      ? <a href={hallMapUrl(hallState.hall)} target="_blank" rel="noopener noreferrer">{hallState.hall}</a>
                      : hallState.message}
                </dd>
              </div>
            </dl>
            {pendingNotice}
            {!pending && (paid.status === "unpaid" || paid.status === "error") && (
              !PAYMENTS_OPEN ? <PaymentsSoon /> : <button
                type="button"
                className="acc-btn acc-btn-pay"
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

        <Sections items={INFO} />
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
      <LivingScene
        src="/scenes/dragon-wheel.webp" width={1670} height={941} motion={DRAGON_WHEEL} focus={0.94} from={0.1}
        tall={{ src: "/scenes/dragon-wheel-tall.webp", width: 941, height: 1671, motion: DRAGON_WHEEL_TALL, focus: 0.3, from: 1 }}
      />

      <div className="acc-stay">
        <h1>Accommodation</h1>
        <LiquidCard
          tone="water"
          className="acc-main-card"
          label="Contingent"
          hint={PAYMENTS_OPEN ? "Join, create or pay for your stay" : "Join or create your group"}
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
        <section className="acc-rules" aria-labelledby="acc-key-rules">
          <div className="acc-rules-head">
            <h2 id="acc-key-rules">Rules</h2>
            <button type="button" className="acc-text-btn" aria-haspopup="dialog" aria-controls="acc-rules" onClick={(e) => openDialog("rules", e.currentTarget)}>
              Read all rules
            </button>
          </div>
          <ul>
            {KEY_RULES.map((rule) => <li key={rule}>{rule}</li>)}
          </ul>
        </section>
      </div>

      {renderDialog("contingent", renderContingentDialogBody())}
      {renderDialog("info", renderInfoBody())}
      {renderDialog(
        "faq",
        <>
          {FAQS.map((item, idx) => (
            <details key={item.question} open={idx === 0}>
              <summary>{item.question}</summary>
              <p>{item.answer}</p>
            </details>
          ))}
        </>
      )}
      {renderDialog("rules", <ol className="acc-rule-list">{RULES.map((rule) => <li key={rule}>{rule}</li>)}</ol>)}
      {renderDialog(
        "map",
        <>
          <div className="acc-map">
            <iframe title="Google map of IIT Kharagpur" src={MAP_SRC} referrerPolicy="no-referrer-when-downgrade" allowFullScreen />
          </div>
          <Sections items={TRAVEL} />
        </>
      )}
    </div>
  );
}
