import { useState } from "react";
import env from "../../../app/config/env";
import { openRazorpayTestCheckout } from "../../../infrastructure/payments/razorpay";
import {
  addMoneyToWallet,
  createRazorpayOrder,
  recordFailedRazorpayPayment,
  verifyRazorpayPayment,
} from "../api/wallet.api";
import { useWallet } from "./useWallet";
import { formatInrWhole } from "../types/wallet.types";
import type { WalletSummary } from "../types/wallet.types";

export type TopupStep = "form" | "checkout" | "wait" | "success" | "failed";

export interface UseAddMoneyReturn {
  step: TopupStep;
  setStep: (step: TopupStep) => void;
  amountInput: string;
  setAmountInput: (val: string) => void;
  errorMsg: string | null;
  setErrorMsg: (msg: string | null) => void;
  checkoutError: string | null;
  failureReason: string | null;
  orderId: string;
  paymentId: string;
  eventId: string;
  confirmedPaise: number;
  wallet: WalletSummary | undefined;
  isLoading: boolean;
  isError: boolean;
  isOpeningGateway: boolean;
  awaitingExternalLink: boolean;
  hasRazorpayKey: boolean;
  razorpayTestUrl: string;
  remainingMonthlyLoad: number;
  remainingCap: number;
  duplicatesCount: number;
  replayMessage: string | null;
  handleChipClick: (amount: number) => void;
  handleFormSubmit: (e: React.FormEvent) => void;
  handleRazorpayTestPay: () => Promise<void>;
  handleConfirmExternalPayment: () => void;
  handleSimulatePayment: (success: boolean) => void;
  handleReplayWebhook: () => void;
  handleReset: () => void;
  refreshWallet: () => Promise<void>;
}

function generateId(prefix: string): string {
  const rand = Math.floor(1000000000 + Math.random() * 9000000000);
  return `${prefix}_PL${rand}`;
}

export function useAddMoney(): UseAddMoneyReturn {
  const { wallet, isLoading, isError, refreshWallet } = useWallet();

  const [step, setStep] = useState<TopupStep>("form");
  const [amountInput, setAmountInput] = useState<string>("1000");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [failureReason, setFailureReason] = useState<string | null>(null);
  const [isOpeningGateway, setIsOpeningGateway] = useState<boolean>(false);
  const [awaitingExternalLink, setAwaitingExternalLink] =
    useState<boolean>(false);

  // Transaction identifiers generated during the add money flow
  const [orderId, setOrderId] = useState<string>("");
  const [paymentId, setPaymentId] = useState<string>("");
  const [eventId, setEventId] = useState<string>("");
  const [confirmedPaise, setConfirmedPaise] = useState<number>(0);
  const [duplicatesCount, setDuplicatesCount] = useState<number>(0);
  const [replayMessage, setReplayMessage] = useState<string | null>(null);

  const limits = wallet?.limits;
  const ledgerBalancePaise = wallet?.ledgerBalancePaise ?? 0;
  const remainingMonthlyLoad = limits
    ? Math.max(0, limits.monthlyLoadLimitPaise - limits.monthlyLoadedPaise)
    : 0;
  const remainingCap = limits
    ? Math.max(0, limits.balanceCapPaise - ledgerBalancePaise)
    : 0;

  const hasRazorpayKey = Boolean(env.razorpayKeyId);
  const razorpayTestUrl = env.razorpayTestUrl;

  const completePayment = (
    resolvedPaymentId?: string,
    resolvedOrderId?: string,
    resolvedSignature?: string
  ) => {
    const finalPayId = resolvedPaymentId || paymentId;
    const finalOrderId = resolvedOrderId || orderId;
    if (resolvedPaymentId) setPaymentId(resolvedPaymentId);
    if (resolvedOrderId) setOrderId(resolvedOrderId);

    setIsOpeningGateway(false);
    setAwaitingExternalLink(false);
    setStep("wait");

    setTimeout(() => {
      void (async () => {
        try {
          if (resolvedOrderId && resolvedSignature && resolvedPaymentId) {
            const verified = await verifyRazorpayPayment({
              razorpayOrderId: resolvedOrderId,
              razorpayPaymentId: resolvedPaymentId,
              razorpaySignature: resolvedSignature,
            });
            if (!verified) {
              await addMoneyToWallet(confirmedPaise, finalOrderId, finalPayId);
            }
          } else {
            await addMoneyToWallet(confirmedPaise, finalOrderId, finalPayId);
          }
          await refreshWallet();
          setStep("success");
        } catch (err) {
          const message =
            (err as { message?: string })?.message ||
            "Could not verify and capture Razorpay payment.";
          setFailureReason(message);
          setStep("failed");
        }
      })();
    }, 1500);
  };

  const handleChipClick = (amount: number) => {
    setAmountInput(String(amount));
    setErrorMsg(null);
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!wallet) return;

    const val = Number(amountInput);
    if (Number.isNaN(val) || val < 100) {
      setErrorMsg("Minimum top-up amount is ₹100.");
      return;
    }

    const paise = Math.round(val * 100);
    if (paise > remainingMonthlyLoad) {
      setErrorMsg(
        `Amount exceeds your remaining monthly load limit of ${formatInrWhole(
          remainingMonthlyLoad
        )}.`
      );
      return;
    }

    if (paise > remainingCap) {
      setErrorMsg(
        `Amount would exceed your wallet balance cap of ${formatInrWhole(
          wallet.limits.balanceCapPaise
        )}.`
      );
      return;
    }

    setErrorMsg(null);
    setCheckoutError(null);
    setFailureReason(null);
    setAwaitingExternalLink(false);
    setConfirmedPaise(paise);
    setOrderId(generateId("order"));
    setPaymentId(generateId("pay"));
    setEventId(generateId("evt"));
    setStep("checkout");
  };

  const handleRazorpayTestPay = async () => {
    setCheckoutError(null);

    if (env.razorpayKeyId) {
      setIsOpeningGateway(true);
      let backendOrderId: string | undefined;
      let resolvedKeyId = env.razorpayKeyId;
      let customerName = wallet?.ownerName;
      let customerEmail: string | undefined;
      let customerContact: string | undefined;

      try {
        const order = await createRazorpayOrder(confirmedPaise);
        if (order) {
          backendOrderId = order.orderId;
          setOrderId(order.orderId);
          if (order.keyId) {
            resolvedKeyId = order.keyId;
          }
          customerName = order.customerName || customerName;
          customerEmail = order.customerEmail || undefined;
          customerContact = order.customerMobile || undefined;
        }
      } catch (err) {
        setIsOpeningGateway(false);
        const message =
          (err as { message?: string })?.message ||
          "Could not create Razorpay order on the backend.";
        setCheckoutError(message);
        return;
      }

      const opened = await openRazorpayTestCheckout(
        {
          key: resolvedKeyId,
          amount: confirmedPaise,
          currency: "INR",
          name: "PayLedger",
          description: "Wallet top-up (Test Mode)",
          ...(backendOrderId ? { order_id: backendOrderId } : {}),
          prefill: {
            name: customerName,
            ...(customerEmail ? { email: customerEmail } : {}),
            ...(customerContact ? { contact: customerContact } : {}),
          },
          theme: {
            color: "#1565C0",
          },
          handler: (response) => {
            completePayment(
              response.razorpay_payment_id,
              response.razorpay_order_id || backendOrderId,
              response.razorpay_signature
            );
          },
          modal: {
            ondismiss: () => {
              setIsOpeningGateway(false);
            },
          },
        },
        (reason) => {
          setIsOpeningGateway(false);
          if (backendOrderId) {
            void recordFailedRazorpayPayment(backendOrderId, reason);
          }
          setFailureReason(reason);
          setStep("failed");
        }
      );

      if (!opened) {
        setIsOpeningGateway(false);
        setCheckoutError(
          "Could not load Razorpay Checkout script (checkout.razorpay.com). Check your network connection."
        );
      }
      return;
    }

    if (env.razorpayTestUrl) {
      window.open(env.razorpayTestUrl, "_blank", "noopener,noreferrer");
      setAwaitingExternalLink(true);
      return;
    }

    setCheckoutError(
      "Razorpay test mode is not configured. Set VITE_RAZORPAY_KEY_ID (rzp_test_...) or VITE_RAZORPAY_TEST_URL in .env."
    );
  };

  const handleConfirmExternalPayment = () => {
    completePayment();
  };

  const handleSimulatePayment = (success: boolean) => {
    if (!success) {
      setFailureReason("The gateway declined the test payment");
      setStep("failed");
      return;
    }
    completePayment();
  };

  const handleReplayWebhook = () => {
    setDuplicatesCount((prev) => prev + 1);
    setReplayMessage(
      `Webhook ${eventId} already processed. Ignored; wallet not credited again.`
    );
  };

  const handleReset = () => {
    setStep("form");
    setAmountInput("1000");
    setErrorMsg(null);
    setCheckoutError(null);
    setFailureReason(null);
    setIsOpeningGateway(false);
    setAwaitingExternalLink(false);
    setDuplicatesCount(0);
    setReplayMessage(null);
  };

  return {
    step,
    setStep,
    amountInput,
    setAmountInput,
    errorMsg,
    setErrorMsg,
    checkoutError,
    failureReason,
    orderId,
    paymentId,
    eventId,
    confirmedPaise,
    wallet,
    isLoading,
    isError,
    isOpeningGateway,
    awaitingExternalLink,
    hasRazorpayKey,
    razorpayTestUrl,
    remainingMonthlyLoad,
    remainingCap,
    duplicatesCount,
    replayMessage,
    handleChipClick,
    handleFormSubmit,
    handleRazorpayTestPay,
    handleConfirmExternalPayment,
    handleSimulatePayment,
    handleReplayWebhook,
    handleReset,
    refreshWallet,
  };
}
