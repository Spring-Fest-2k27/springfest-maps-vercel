"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  AccoApiError,
  type AccoSession,
  type ContingentData,
  type FaqItem,
  type HallResult,
  type MembersResult,
  type PaymentType,
  addContingentMembers,
  createContingent,
  fetchFaqs,
  findCurrentMember,
  getContingentMembers,
  getUserHall,
  isContingentLeader,
  isPaidStatus,
  joinContingent,
  leaveContingent,
  readStoredSession,
} from "./api";
import { usePaymentForm } from "./usePaymentForm";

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
    answer: "Use the Map signboard or open the interactive campus map at /maps.",
  },
];

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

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

const DIALOG_TITLES: Record<DialogId, string> = {
  contingent: "Contingent",
  info: "Accommodation Info",
  rules: "Accommodation Rules",
  faq: "Frequently Asked Questions",
  map: "Campus Map",
};

function SignInNotice({ expired }: { expired?: boolean }) {
  return (
    <div className="acc-auth-box">
      <p className="acc-status">
        {expired
          ? "Your session has expired. Please sign in again to manage accommodation."
          : "Please sign in to join or create a contingent, check hall allotment, or make a payment."}
      </p>
      <Link className="acc-btn acc-btn-primary" href="/?login=1">
        Sign in
      </Link>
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
  onPaymentSuccess?: () => void | Promise<void>;
}) {
  const form = usePaymentForm({
    token: session.token,
    paymentType,
    prefill: { name: session.user.name, email: session.user.email },
    onSuccess: onPaymentSuccess,
  });

  return (
    <form className="acc-panel" onSubmit={form.handleSubmit}>
      <div className="acc-panel-header">
        <h3>
          {paymentType === "Contingent"
            ? "Whole Contingent Payment"
            : "Individual Payment"}
        </h3>
        <button type="button" className="acc-link-btn" onClick={onClose}>
          Cancel
        </button>
      </div>
      <p className="acc-hint">
        Accommodation type: <strong>Common</strong> · Payment type:{" "}
        <strong>{paymentType}</strong> · Powered by Razorpay
      </p>

      <div className="acc-field-row">
        <label className="acc-field">
          <span>Check-in date</span>
          <input
            type="date"
            value={form.checkIn}
            onChange={(e) => form.setCheckIn(e.target.value)}
            required
          />
        </label>
        <label className="acc-field">
          <span>Check-out date</span>
          <input
            type="date"
            value={form.checkOut}
            min={form.checkIn || undefined}
            onChange={(e) => form.setCheckOut(e.target.value)}
            required
          />
        </label>
      </div>

      <label className="acc-field">
        <span>Emergency contact number (10 digits)</span>
        <input
          type="tel"
          inputMode="numeric"
          maxLength={10}
          placeholder="9876543210"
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
              className="acc-btn acc-btn-primary acc-inline-btn"
              href={form.paymentUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              Proceed to Razorpay
            </a>
          )}
        </div>
      )}

      <button type="submit" className="acc-btn acc-btn-primary" disabled={form.loading}>
        {form.loading ? "Opening Razorpay…" : "Initiate Payment"}
      </button>
    </form>
  );
}

function ContingentDashboard({
  session,
  contingent,
  notice,
  onRefresh,
  onNotice,
}: {
  session: AccoSession;
  contingent: ContingentData;
  notice: string;
  onRefresh: () => Promise<void>;
  onNotice: (msg: string) => void;
}) {
  const isLeader = isContingentLeader(contingent, session.user);
  const currentMember = findCurrentMember(contingent, session.user);
  const individualPaid = currentMember
    ? currentMember.paymentStatus
    : isPaidStatus(session.user.payment_status);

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
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const handleLeave = async () => {
    setError("");
    setLeaving(true);
    try {
      const res = await leaveContingent(session.token);
      setConfirmLeave(false);
      onNotice(res.message);
      await onRefresh();
    } catch (err) {
      setError(err instanceof AccoApiError ? err.message : "Could not leave contingent.");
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
      onNotice(`${res.message} (${res.count} added)`);
      setRows([{ sfId: "", email: "" }]);
      setShowAdd(false);
      await onRefresh();
    } catch (err) {
      setError(err instanceof AccoApiError ? err.message : "Could not add members.");
    } finally {
      setAdding(false);
    }
  };

  return (
    <div className="acc-dashboard">
      {notice && <p className="acc-alert acc-alert-success">{notice}</p>}
      {error && <p className="acc-alert acc-alert-error">{error}</p>}

      <div className="acc-summary-card">
        <div className="acc-summary-top">
          <div>
            <span className="acc-role-badge">
              {isLeader ? "Leader Contingent View" : "Member Contingent View"}
            </span>
            <h3 className="acc-contingent-name">{contingent.contingent_name}</h3>
            <p className="acc-meta">
              Contingent ID: <strong>{contingent.id}</strong>
            </p>
          </div>
          <span
            className={`acc-badge ${
              contingent.contingent_payment_status ? "acc-badge-paid" : "acc-badge-unpaid"
            }`}
          >
            {contingent.contingent_payment_status ? "Contingent Paid" : "Contingent Unpaid"}
          </span>
        </div>

        {contingent.code && (
          <div className="acc-code-row">
            <div>
              <span className="acc-code-label">Contingent Code</span>
              <code className="acc-code-value">{contingent.code}</code>
            </div>
            <button type="button" className="acc-btn acc-btn-secondary" onClick={handleCopyCode}>
              {copied ? "Copied!" : "Copy Code"}
            </button>
          </div>
        )}
      </div>

      <div className="acc-action-bar">
        <button
          type="button"
          className="acc-btn acc-btn-primary"
          disabled={individualPaid}
          onClick={() => setPaymentMode("Individual")}
        >
          {individualPaid ? "Individual Payment Paid" : "Pay Individually"}
        </button>

        {isLeader && (
          <button
            type="button"
            className="acc-btn acc-btn-primary"
            disabled={contingent.contingent_payment_status}
            onClick={() => setPaymentMode("Contingent")}
          >
            {contingent.contingent_payment_status
              ? "Contingent Payment Paid"
              : "Pay for Whole Contingent"}
          </button>
        )}

        {isLeader && (
          <button
            type="button"
            className="acc-btn acc-btn-secondary"
            onClick={() => setShowAdd((prev) => !prev)}
          >
            {showAdd ? "Close Add Members" : "Add Members"}
          </button>
        )}
      </div>

      {paymentMode && (
        <PaymentPanel
          key={paymentMode}
          session={session}
          paymentType={paymentMode}
          onClose={() => setPaymentMode(null)}
          onPaymentSuccess={() => onRefresh()}
        />
      )}

      {isLeader && showAdd && (
        <form className="acc-panel" onSubmit={handleAddMembers}>
          <div className="acc-panel-header">
            <h3>Add Members to Contingent</h3>
          </div>
          {rows.map((row, index) => (
            <div className="acc-member-input-row" key={index}>
              <input
                type="text"
                placeholder="SF ID (e.g. SF00194)"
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
                placeholder="member@example.com"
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
                  className="acc-link-btn"
                  aria-label="Remove member row"
                  onClick={() => setRows((prev) => prev.filter((_, i) => i !== index))}
                >
                  ×
                </button>
              )}
            </div>
          ))}
          <div className="acc-action-bar">
            <button
              type="button"
              className="acc-btn acc-btn-secondary"
              onClick={() => setRows((prev) => [...prev, { sfId: "", email: "" }])}
            >
              + Add Another
            </button>
            <button type="submit" className="acc-btn acc-btn-primary" disabled={adding}>
              {adding ? "Adding…" : "Add to Contingent"}
            </button>
          </div>
        </form>
      )}

      <div className="acc-members-section">
        <h3>Members ({contingent.updatedMembersInfo.length})</h3>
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
                      {member.name}
                      {isYou ? " (You)" : ""}
                      {isRowLeader ? " · Leader" : ""}
                    </strong>
                    <span>
                      {member.sfId}
                      {member.email ? ` · ${member.email}` : ""}
                    </span>
                  </div>
                  <span
                    className={`acc-badge ${
                      member.paymentStatus ? "acc-badge-paid" : "acc-badge-unpaid"
                    }`}
                  >
                    {member.paymentStatus ? "Paid" : "Unpaid"}
                  </span>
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
            className="acc-btn acc-btn-danger"
            onClick={() => setConfirmLeave(true)}
          >
            Leave Contingent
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
              {leaving ? "Leaving…" : "Confirm Leave"}
            </button>
            <button
              type="button"
              className="acc-link-btn"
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
  const [paidThisSession, setPaidThisSession] = useState(false);

  const [hallState, setHallState] = useState<
    HallResult | { status: "idle" } | { status: "loading" }
  >({ status: "idle" });
  const [infoPayOpen, setInfoPayOpen] = useState(false);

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
    [activeDialog, faqsLoaded, faqsLoading, mapLoaded, refreshHall, refreshMembers]
  );

  useEffect(() => {
    if (!activeDialog) return;
    dialogElRef.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        // Keep the underlying dialog open if Razorpay Checkout is active.
        if (document.querySelector(".razorpay-container")) return;
        e.stopPropagation();
        closeDialog();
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
      await refreshMembers(session.token);
    } catch (err) {
      setJoinError(err instanceof AccoApiError ? err.message : "Could not join contingent.");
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
      await refreshMembers(session.token);
    } catch (err) {
      setCreateError(
        err instanceof AccoApiError ? err.message : "Could not create contingent."
      );
    } finally {
      setCreateSubmitting(false);
    }
  };

  const renderContingentDialogBody = () => {
    if (!session || session.expired) {
      return <SignInNotice expired={Boolean(session?.expired)} />;
    }

    if (membersState.status === "loading" || membersState.status === "idle") {
      return <p className="acc-status">Checking your contingent status…</p>;
    }

    if (membersState.status === "error") {
      if (membersState.expired) {
        return <SignInNotice expired />;
      }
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
          onNotice={setContingentNotice}
          onRefresh={() => refreshMembers(session.token)}
        />
      );
    }

    const soloPaid = paidThisSession || isPaidStatus(session.user.payment_status);

    return (
      <div className="acc-form-stack">
        {contingentNotice && (
          <p className="acc-alert acc-alert-success">{contingentNotice}</p>
        )}
        <p className="acc-status">{membersState.message}</p>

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
              <span className="acc-choice-title">
                Join
                <br />
                Contingent
              </span>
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
              <span className="acc-choice-title">
                Create
                <br />
                Contingent
              </span>
            </button>
          </div>
        )}

        {contingentView === "join" && (
          <form className="acc-panel" onSubmit={handleJoinSubmit}>
            <div className="acc-panel-header">
              <h3>Join Contingent</h3>
              <button
                type="button"
                className="acc-link-btn"
                onClick={() => setContingentView("choose")}
              >
                Back
              </button>
            </div>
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
              <span>Contingent Code</span>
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
              {joinSubmitting ? "Joining…" : "Join Contingent"}
            </button>
          </form>
        )}

        {contingentView === "create" && (
          <form className="acc-panel" onSubmit={handleCreateSubmit}>
            <div className="acc-panel-header">
              <h3>Create Contingent</h3>
              <button
                type="button"
                className="acc-link-btn"
                onClick={() => setContingentView("choose")}
              >
                Back
              </button>
            </div>
            <label className="acc-field">
              <span>Contingent Name</span>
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
              {createSubmitting ? "Creating…" : "Create Contingent"}
            </button>
          </form>
        )}

        <div className="acc-solo-box">
          <p>
            <strong>Coming solo?</strong> Pay individually without joining a contingent.
          </p>
          {!soloPayOpen ? (
            <button
              type="button"
              className="acc-btn acc-btn-secondary"
              disabled={soloPaid}
              onClick={() => setSoloPayOpen(true)}
            >
              {soloPaid ? "Payment Completed" : "Pay Individually"}
            </button>
          ) : (
            <PaymentPanel
              session={session}
              paymentType="Individual"
              onClose={() => setSoloPayOpen(false)}
              onPaymentSuccess={() => {
                setPaidThisSession(true);
                void refreshHall(session.token);
              }}
            />
          )}
        </div>
      </div>
    );
  };

  const renderInfoBody = () => {
    const soloPaid =
      paidThisSession ||
      (session ? isPaidStatus(session.user.payment_status) : false) ||
      hallState.status === "alloted";

    return (
      <>
        {session && !session.expired ? (
          hallState.status === "error" && hallState.expired ? (
            <article>
              <SignInNotice expired />
            </article>
          ) : (
          <article className="acc-panel">
            <h3>Your Accommodation Status</h3>
            <p>
              Payment status:{" "}
              <span
                className={`acc-badge ${soloPaid ? "acc-badge-paid" : "acc-badge-unpaid"}`}
              >
                {soloPaid ? "Paid" : "Unpaid"}
              </span>
            </p>
            <p>
              Hall allocation:{" "}
              {hallState.status === "loading" || hallState.status === "idle" ? (
                <span>Checking…</span>
              ) : hallState.status === "alloted" ? (
                <strong>{hallState.hall}</strong>
              ) : (
                <span>{hallState.message}</span>
              )}
            </p>
            {!soloPaid && !infoPayOpen && (
              <button
                type="button"
                className="acc-btn acc-btn-primary"
                onClick={() => setInfoPayOpen(true)}
              >
                Pay Individually
              </button>
            )}
            {infoPayOpen && (
              <PaymentPanel
                session={session}
                paymentType="Individual"
                onClose={() => setInfoPayOpen(false)}
                onPaymentSuccess={() => {
                  setPaidThisSession(true);
                  return refreshHall(session.token);
                }}
              />
            )}
          </article>
          )
        ) : (
          <article>
            <SignInNotice expired={Boolean(session?.expired)} />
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
            <Link href="/maps">Explore the campus map →</Link>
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
                ×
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
      <div className="acc-background" aria-hidden="true">
        <div className="acc-scene">
          <span className="acc-banner-cover">Welcome</span>
        </div>
      </div>

      <div className="acc-main">
        <header className="acc-hero">
          <h1>Accommodation</h1>
        </header>

        <div className="acc-layout">
          <section className="acc-actions" aria-label="Contingent accommodation">
            <button
              className="acc-action"
              type="button"
              aria-haspopup="dialog"
              aria-controls="acc-contingent"
              onClick={(e) => openDialog("contingent", e.currentTarget)}
            >
              <span className="acc-action-icon">
                <JoinIcon />
              </span>
              <span className="acc-action-title">Contingent</span>
            </button>
          </section>

          <nav className="acc-board-list" aria-label="Accommodation information">
            <button
              type="button"
              className="acc-board"
              aria-haspopup="dialog"
              aria-controls="acc-info"
              onClick={(e) => openDialog("info", e.currentTarget)}
            >
              <span className="acc-board-face">
                <span className="acc-board-icon">
                  <InfoIcon />
                </span>
                <span className="acc-board-label">Info</span>
              </span>
            </button>

            <button
              type="button"
              className="acc-board"
              aria-haspopup="dialog"
              aria-controls="acc-rules"
              onClick={(e) => openDialog("rules", e.currentTarget)}
            >
              <span className="acc-board-face">
                <span className="acc-board-icon">
                  <RulesIcon />
                </span>
                <span className="acc-board-label">Rules</span>
              </span>
            </button>

            <button
              type="button"
              className="acc-board"
              aria-haspopup="dialog"
              aria-controls="acc-faq"
              onClick={(e) => openDialog("faq", e.currentTarget)}
            >
              <span className="acc-board-face">
                <span className="acc-board-icon">
                  <FaqIcon />
                </span>
                <span className="acc-board-label">FAQ</span>
              </span>
            </button>

            <button
              type="button"
              className="acc-board"
              aria-haspopup="dialog"
              aria-controls="acc-map"
              onClick={(e) => openDialog("map", e.currentTarget)}
            >
              <span className="acc-board-face">
                <span className="acc-board-icon">
                  <MapIcon />
                </span>
                <span className="acc-board-label">Map</span>
              </span>
            </button>
          </nav>
        </div>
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
          <p className="acc-status">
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
          <Link className="acc-map-link" href="/maps">
            Open interactive campus map →
          </Link>
        </>
      )}
    </div>
  );
}
