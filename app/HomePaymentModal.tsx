"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  type AccoUser,
  type ContingentData,
  type MembersResult,
  type PaymentType,
  findCurrentMember,
  getContingentMembers,
  getPaidStatus,
  isContingentLeader,
  isPaidStatus,
} from "./accommodation/api";
import { CHECK_IN_DATES, checkOutDates } from "./accommodation/stayDates";
import { usePaymentForm } from "./accommodation/usePaymentForm";
import { usePendingPayment } from "./accommodation/usePendingPayment";

type ModalUser = {
  id?: number | string;
  sfId?: string;
  name?: string;
  email?: string;
  payment_status?: boolean | number | string;
};

function toAccoUser(user: ModalUser): AccoUser {
  const numId =
    typeof user.id === "number"
      ? user.id
      : typeof user.id === "string" && /^\d+$/.test(user.id.trim())
      ? Number(user.id.trim())
      : undefined;
  return {
    id: numId,
    sfId: user.sfId,
    name: user.name,
    email: user.email,
    payment_status: user.payment_status,
  };
}

function ModalPaymentForm({
  token,
  user,
  paymentType,
  contingent,
  onPaid,
}: {
  token: string;
  user: ModalUser;
  paymentType: PaymentType;
  contingent: ContingentData | null;
  onPaid: (paymentType: PaymentType, paymentId: string) => void;
}) {
  const form = usePaymentForm({
    token,
    paymentType,
    prefill: { name: user.name, email: user.email },
    onSuccess: (response) => onPaid(paymentType, response.razorpay_payment_id),
  });

  return (
    <form onSubmit={form.handleSubmit} noValidate>
      <p className="note" style={{ margin: "0 0 2px" }}>
        {paymentType === "Contingent" && contingent
          ? `Paying for ${contingent.contingent_name} (${contingent.id}) · Common accommodation`
          : "Individual accommodation · Common · Powered by Razorpay"}
      </p>

      <div className="grid">
        <div className="field">
          <label htmlFor="pay-check-in">Check-in Date <span className="req">*</span></label>
          <select id="pay-check-in" value={form.checkIn} onChange={(e) => form.setCheckIn(e.target.value)} required>
            <option value="">Select a date</option>
            {CHECK_IN_DATES.map((d) => <option key={d.value} value={d.value}>{d.label}</option>)}
          </select>
        </div>
        <div className="field">
          <label htmlFor="pay-check-out">Check-out Date <span className="req">*</span></label>
          <select id="pay-check-out" value={form.checkOut} onChange={(e) => form.setCheckOut(e.target.value)} required>
            <option value="">Select a date</option>
            {checkOutDates(form.checkIn).map((d) => <option key={d.value} value={d.value}>{d.label}</option>)}
          </select>
        </div>
        <div className="field full">
          <label>Emergency Contact Number (10 digits) <span className="req">*</span></label>
          <input
            type="tel"
            inputMode="numeric"
            maxLength={10}
            placeholder="9876543210"
            value={form.emergencyNumber}
            onChange={(e) => form.updatePhone(e.target.value)}
            required
          />
        </div>
      </div>

      {form.error && <div className="errbox" role="alert">{form.error}</div>}
      {(form.message || form.paymentUrl) && (
        <div className="sf-pay-success">
          {form.message && <p>{form.message}</p>}
          {form.paymentUrl && (
            <a
              className="btn sm pay"
              href={form.paymentUrl}
              target="_blank"
              rel="noopener noreferrer"
              style={{ marginLeft: 0 }}
            >
              Proceed to Razorpay
            </a>
          )}
        </div>
      )}

      <button className="btn pay" type="submit" disabled={form.loading}>
        {form.loading
          ? "Opening Razorpay..."
          : paymentType === "Contingent"
          ? "Pay for Contingent"
          : "Pay Individually"}
      </button>
    </form>
  );
}

export default function HomePaymentModal({
  session,
  onClose,
  onLogout,
  onPaid,
}: {
  session: { token: string; user: ModalUser };
  onClose: () => void;
  onLogout: (notice?: string) => void;
  onPaid: (paymentType: PaymentType) => void;
}) {
  const [membersState, setMembersState] = useState<MembersResult | { status: "loading" }>({
    status: "loading",
  });
  const [paymentType, setPaymentType] = useState<PaymentType>("Individual");
  const [paidIndividual, setPaidIndividual] = useState(false);
  const [paidContingent, setPaidContingent] = useState(false);
  const onCloseRef = useRef(onClose);
  const onLogoutRef = useRef(onLogout);

  useEffect(() => {
    onCloseRef.current = onClose;
    onLogoutRef.current = onLogout;
  }, [onClose, onLogout]);

  const loadStatus = useCallback(
    async (signal?: AbortSignal) => {
      try {
        const [res, paid] = await Promise.all([getContingentMembers(session.token, signal), getPaidStatus(session.token)]);
        if (signal?.aborted) return;
        if (paid.status === "paid") setPaidIndividual(true);
        if ((res.status === "error" && res.expired) || (paid.status === "error" && paid.expired)) {
          onCloseRef.current();
          onLogoutRef.current("Your session expired. Please sign in again.");
          return;
        }
        setMembersState(res);
      } catch (err) {
        if (signal?.aborted || (err instanceof Error && err.name === "AbortError")) return;
        setMembersState({
          status: "error",
          message: err instanceof Error ? err.message : "Could not check contingent membership.",
        });
      }
    },
    [session.token]
  );

  const onConfirmed = useCallback((mode: PaymentType) => {
    if (mode === "Contingent") setPaidContingent(true);
    else setPaidIndividual(true);
    onPaid(mode);
    void loadStatus();
  }, [loadStatus, onPaid]);
  const { pending, stalled, restore, start, retry } = usePendingPayment(session.token, onConfirmed);

  const accoUser = useMemo(() => toAccoUser(session.user), [session.user]);
  useEffect(() => { restore(accoUser); }, [accoUser, restore]);

  useEffect(() => {
    const controller = new AbortController();
    void loadStatus(controller.signal);
    return () => controller.abort();
  }, [loadStatus]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (document.querySelector(".razorpay-container")?.checkVisibility()) return;
        e.stopPropagation();
        onCloseRef.current();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const contingent = membersState.status === "member" ? membersState.contingent : null;
  const isLeader = contingent ? isContingentLeader(contingent, accoUser) : false;
  const currentMember = contingent ? findCurrentMember(contingent, accoUser) : undefined;
  const individualPaid =
    paidIndividual ||
    (currentMember ? currentMember.paymentStatus : isPaidStatus(session.user.payment_status));
  const contingentPaid = paidContingent || Boolean(contingent?.contingent_payment_status);
  const effectiveType: PaymentType = isLeader ? paymentType : "Individual";
  const selectedPaid = effectiveType === "Contingent" ? contingentPaid : individualPaid;

  return (
    <div
      className="sf-pay-backdrop"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        className="sf-auth sf-pay-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="sf-pay-title"
      >
        <section className="acard wide sf-pay-card">
          <button
            className="sf-pay-close"
            type="button"
            aria-label="Close payment modal"
            onClick={onClose}
          >
            &times;
          </button>

          <img className="alogo" src="/assets/springfest-logo.webp" alt="Spring Fest — 68th Edition" />
          <h1 id="sf-pay-title">Accommodation Payment</h1>

          {membersState.status === "loading" ? (
            <p className="note">Checking your contingent &amp; payment status...</p>
          ) : (
            <>
              {membersState.status === "error" && (
                <div className="errbox sf-pay-warn" role="alert">
                  <span>{membersState.message} </span>
                  <button
                    type="button"
                    className="btn sm"
                    onClick={() => {
                      setMembersState({ status: "loading" });
                      void loadStatus();
                    }}
                    style={{ marginLeft: 8 }}
                  >
                    Retry
                  </button>
                </div>
              )}

              <div className={"sf-pay-options" + (isLeader ? " two" : "")} role="radiogroup" aria-label="Payment option">
                <button
                  type="button"
                  role="radio"
                  aria-checked={effectiveType === "Individual"}
                  className={"sf-pay-opt" + (effectiveType === "Individual" ? " on" : "")}
                  onClick={() => setPaymentType("Individual")}
                >
                  <span className="sf-pay-opt-head">
                    <b>Individual Payment</b>
                    <span className={"badge " + (individualPaid ? "res" : "prog")}>
                      {individualPaid ? "Paid" : "Self"}
                    </span>
                  </span>
                  <small>Accommodation payment for yourself</small>
                </button>

                {isLeader && contingent && (
                  <button
                    type="button"
                    role="radio"
                    aria-checked={effectiveType === "Contingent"}
                    className={"sf-pay-opt" + (effectiveType === "Contingent" ? " on" : "")}
                    onClick={() => setPaymentType("Contingent")}
                  >
                    <span className="sf-pay-opt-head">
                      <b>Contingent Payment</b>
                      <span className={"badge " + (contingentPaid ? "res" : "prog")}>
                        {contingentPaid ? "Paid" : "Leader"}
                      </span>
                    </span>
                    <small>
                      Whole contingent · {contingent.contingent_name} ({contingent.updatedMembersInfo.length}{" "}
                      member{contingent.updatedMembersInfo.length === 1 ? "" : "s"})
                    </small>
                  </button>
                )}
              </div>

              {contingent && !isLeader && (
                <p className="hint" style={{ marginBottom: 14 }}>
                  Contingent: {contingent.contingent_name} ({contingent.id}) — contingent payment is only available for the contingent leader.
                </p>
              )}

              {selectedPaid ? (
                <div className="sf-pay-done">
                  <div className="ok">
                    {effectiveType === "Contingent"
                      ? `Whole contingent payment for ${contingent?.contingent_name} is already completed.`
                      : "Your individual accommodation payment is already completed."}
                  </div>
                  <button className="btn" type="button" onClick={onClose}>
                    Close
                  </button>
                </div>
              ) : pending ? (
                <div className="sf-pay-done" role="status">
                  <div className="ok">{stalled ? "Still waiting for confirmation" : "Confirming your payment…"}</div>
                  <p className="note">Razorpay received your payment. Please don’t pay again. Payment ID: {pending.paymentId}</p>
                  {stalled && (
                    <>
                      <p className="note">
                        If this doesn’t change by tomorrow, send the payment ID to accommodation@springfest.in
                      </p>
                      <button className="btn" type="button" onClick={retry}>Check again</button>
                    </>
                  )}
                </div>
              ) : (
                <ModalPaymentForm
                  key={effectiveType}
                  token={session.token}
                  user={session.user}
                  paymentType={effectiveType}
                  contingent={contingent}
                  onPaid={(mode, paymentId) => start(accoUser, mode, paymentId)}
                />
              )}
            </>
          )}
        </section>
      </div>
    </div>
  );
}
