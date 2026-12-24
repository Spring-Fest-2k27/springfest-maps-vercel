"use client";

import { useCallback, useState } from "react";
import type { PaymentType, RazorpaySuccessResponse } from "./api";
import { CHECK_IN_DATES, checkOutDates } from "./stayDates";
import { type RazorpayPrefill, useRazorpayPayment } from "./useRazorpay";

const PHONE_RE = /^\d{10}$/;

export function usePaymentForm({
  token,
  paymentType,
  prefill,
  onSuccess,
}: {
  token: string;
  paymentType: PaymentType;
  prefill?: Omit<RazorpayPrefill, "contact">;
  onSuccess?: (response: RazorpaySuccessResponse) => void | Promise<void>;
}) {
  const [checkIn, setCheckInDate] = useState("");
  const [checkOut, setCheckOut] = useState("");
  const [emergencyNumber, setEmergencyNumber] = useState("");
  const [validationError, setValidationError] = useState("");
  const razorpay = useRazorpayPayment();

  const setCheckIn = useCallback((date: string) => {
    setCheckInDate(date);
    // a later check-in can rule out the check-out already chosen
    setCheckOut((out) => (out > date ? out : ""));
  }, []);

  const updatePhone = useCallback((raw: string) => {
    setEmergencyNumber(raw.replace(/\D/g, "").slice(0, 10));
  }, []);

  const handleSubmit = useCallback(
    async (e: React.FormEvent<HTMLFormElement>) => {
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
      if (!CHECK_IN_DATES.some((d) => d.value === checkIn) || !checkOutDates(checkIn).some((d) => d.value === checkOut)) {
        setValidationError("Check-in is from 21 to 23 January and check-out is by 25 January, after check-in.");
        return;
      }
      const cleanPhone = emergencyNumber.replace(/\D/g, "");
      if (!PHONE_RE.test(cleanPhone)) {
        setValidationError("Please enter a valid 10-digit emergency phone number.");
        return;
      }

      await razorpay.startPayment(
        token,
        {
          check_in: checkIn,
          check_out: checkOut,
          emergency_number: cleanPhone,
          type_of_acco: "Common",
          type_of_payment: paymentType,
        },
        {
          name: prefill?.name,
          email: prefill?.email,
          contact: cleanPhone,
        },
        onSuccess
      );
    },
    [
      checkIn,
      checkOut,
      emergencyNumber,
      onSuccess,
      paymentType,
      prefill?.email,
      prefill?.name,
      razorpay,
      token,
    ]
  );

  return {
    checkIn,
    setCheckIn,
    checkOut,
    setCheckOut,
    emergencyNumber,
    updatePhone,
    handleSubmit,
    error: validationError || razorpay.error,
    message: razorpay.message,
    paymentUrl: razorpay.paymentUrl,
    paymentId: razorpay.paymentId,
    loading: razorpay.loading,
  };
}
