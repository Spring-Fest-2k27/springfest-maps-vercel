"use client";

import { useCallback, useState } from "react";
import { toast } from "../toast";
import {
  type PaymentPayload,
  type RazorpayOrderData,
  type RazorpaySuccessResponse,
  initiatePayment,
  verifyPayment,
} from "./api";

const RAZORPAY_SCRIPT_SRC = "https://checkout.razorpay.com/v1/checkout.js";
const LINK_READY = "Payment link ready. Use Proceed to Razorpay to continue.";
const UNAVAILABLE = "Online payment is unavailable right now. Please try again later.";

type RazorpayFailureResponse = {
  error?: {
    code?: string;
    description?: string;
    reason?: string;
  };
};

type RazorpayOptions = {
  key: string;
  amount?: number;
  currency?: string;
  name: string;
  description?: string;
  order_id?: string;
  prefill?: {
    name?: string;
    email?: string;
    contact?: string;
  };
  theme?: {
    color?: string;
  };
  handler: (response: RazorpaySuccessResponse) => void;
  modal?: {
    ondismiss?: () => void;
  };
};

type RazorpayInstance = {
  open: () => void;
  on: (event: "payment.failed", callback: (response: RazorpayFailureResponse) => void) => void;
};

declare global {
  interface Window {
    Razorpay?: new (options: RazorpayOptions) => RazorpayInstance;
  }
}

let razorpayScriptPromise: Promise<boolean> | null = null;

export function loadRazorpayScript(): Promise<boolean> {
  if (typeof window === "undefined") return Promise.resolve(false);
  if (window.Razorpay) return Promise.resolve(true);
  if (razorpayScriptPromise) return razorpayScriptPromise;

  razorpayScriptPromise = new Promise<boolean>((resolve) => {
    const existing = document.querySelector<HTMLScriptElement>(
      `script[src="${RAZORPAY_SCRIPT_SRC}"]`
    );
    if (existing) {
      if (window.Razorpay) {
        resolve(true);
        return;
      }
      existing.addEventListener("load", () => resolve(Boolean(window.Razorpay)), { once: true });
      existing.addEventListener("error", () => {
        razorpayScriptPromise = null;
        resolve(false);
      }, { once: true });
      return;
    }

    const script = document.createElement("script");
    script.src = RAZORPAY_SCRIPT_SRC;
    script.async = true;
    script.onload = () => resolve(Boolean(window.Razorpay));
    script.onerror = () => {
      razorpayScriptPromise = null;
      resolve(false);
    };
    document.body.appendChild(script);
  });

  return razorpayScriptPromise;
}

export type RazorpayPrefill = {
  name?: string;
  email?: string;
  contact?: string;
};

export type UseRazorpayResult = {
  loading: boolean;
  error: string;
  message: string;
  paymentUrl: string | null;
  paymentId: string | null;
  startPayment: (
    token: string,
    payload: PaymentPayload,
    prefill?: RazorpayPrefill,
    onSuccess?: (response: RazorpaySuccessResponse) => void | Promise<void>
  ) => Promise<void>;
  reset: () => void;
};

const ENV_RAZORPAY_KEY = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || "";

function buildRazorpayOptions(
  order: RazorpayOrderData,
  payload: PaymentPayload,
  prefill: RazorpayPrefill | undefined,
  onSuccess: (response: RazorpaySuccessResponse) => void,
  onDismiss: () => void
): RazorpayOptions | null {
  const key = order.key || ENV_RAZORPAY_KEY;
  if (!key) return null;

  return {
    key,
    amount: order.amount,
    currency: order.currency || "INR",
    name: order.name || "Spring Fest",
    description:
      order.description ||
      (payload.type_of_payment === "Contingent"
        ? "Whole Contingent Accommodation"
        : "Individual Accommodation"),
    order_id: order.orderId,
    prefill: {
      name: prefill?.name || "",
      email: prefill?.email || "",
      contact: prefill?.contact || payload.emergency_number,
    },
    theme: {
      color: "#9f3235",
    },
    handler: onSuccess,
    modal: {
      ondismiss: onDismiss,
    },
  };
}

/**
 * Initiates accommodation payment via POST /payment/initiate and opens
 * Razorpay Checkout when an order or Razorpay key is available.
 * Falls back cleanly to a hosted payment URL if the API returns one.
 */
export function useRazorpayPayment(): UseRazorpayResult {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [paymentUrl, setPaymentUrl] = useState<string | null>(null);
  const [paymentId, setPaymentId] = useState<string | null>(null);

  const reset = useCallback(() => {
    setError("");
    setMessage("");
    setPaymentUrl(null);
    setPaymentId(null);
  }, []);

  const startPayment = useCallback(
    async (
      token: string,
      payload: PaymentPayload,
      prefill?: RazorpayPrefill,
      onSuccess?: (response: RazorpaySuccessResponse) => void | Promise<void>
    ) => {
      setError("");
      setMessage("");
      setPaymentUrl(null);
      setPaymentId(null);
      setLoading(true);

      try {
        const initiated = await initiatePayment(token, payload);
        const order = initiated.razorpayOrder;
        const resolvedKey = order?.key || ENV_RAZORPAY_KEY;

        // If backend returned a hosted payment link without a Razorpay order ID, use it directly.
        if (initiated.paymentUrl && !order?.orderId) {
          setPaymentUrl(initiated.paymentUrl);
          setMessage(initiated.message);
          toast(LINK_READY, "info");
          setLoading(false);
          return;
        }

        // Open Razorpay Checkout if we have a key and either an order ID or amount.
        if (resolvedKey && (order?.orderId || order?.amount !== undefined)) {
          const loaded = await loadRazorpayScript();
          if (!loaded || !window.Razorpay) {
            if (initiated.paymentUrl) {
              setPaymentUrl(initiated.paymentUrl);
              setMessage(
                "Could not load Razorpay Checkout script. Use the payment link below to continue."
              );
              toast(LINK_READY, "info");
            } else {
              setError(
                "Could not load Razorpay Checkout. Check your internet connection or ad blocker and try again."
              );
              toast("Could not load Razorpay Checkout. Please try again.", "error");
            }
            setLoading(false);
            return;
          }

          const options = buildRazorpayOptions(
            order ?? {},
            payload,
            prefill,
            (response) => {
              void (async () => {
                setPaymentId(response.razorpay_payment_id);
                try {
                  const verifyMsg = await verifyPayment(token, response);
                  setMessage(
                    verifyMsg ||
                      `Payment received (ID: ${response.razorpay_payment_id}). Waiting for confirmation.`
                  );
                  toast("Payment received. Confirming it now.", "info");
                } catch (err) {
                  setError(
                    err instanceof Error
                      ? err.message
                      : "Payment received, but verification failed. Please contact the accommodation team."
                  );
                  toast("Payment received, but verification failed. Please contact the accommodation team.", "error");
                } finally {
                  setLoading(false);
                  if (onSuccess) await onSuccess(response);
                }
              })();
            },
            () => {
              setLoading(false);
              setMessage("Razorpay checkout was closed before completing payment.");
              toast("Checkout closed. Payment was not completed.", "info");
            }
          );

          if (!options) {
            setError("Razorpay key is missing. Set NEXT_PUBLIC_RAZORPAY_KEY_ID in .env.local.");
            toast(UNAVAILABLE, "error");
            setLoading(false);
            return;
          }

          const rzp = new window.Razorpay(options);
          rzp.on("payment.failed", (failure) => {
            setLoading(false);
            const reason =
              failure?.error?.description ||
              failure?.error?.reason ||
              "Payment failed. Please try again.";
            setError(reason);
            toast(reason, "error");
          });
          rzp.open();
          return;
        }

        // Fallback when backend returns neither order_id/amount nor paymentUrl.
        if (initiated.paymentUrl) {
          setPaymentUrl(initiated.paymentUrl);
          setMessage(initiated.message);
          toast(LINK_READY, "info");
        } else if (!resolvedKey) {
          setMessage(initiated.message);
          setError(
            "Razorpay key is not configured. Set NEXT_PUBLIC_RAZORPAY_KEY_ID in .env.local or return key_id from /payment/initiate."
          );
          toast(UNAVAILABLE, "error");
        } else {
          setMessage(initiated.message);
          toast(initiated.message, "info");
        }
        setLoading(false);
      } catch (err) {
        const reason = err instanceof Error ? err.message : "Could not initiate payment.";
        setError(reason);
        toast(reason, "error");
        setLoading(false);
      }
    },
    []
  );

  return { loading, error, message, paymentUrl, paymentId, startPayment, reset };
}
