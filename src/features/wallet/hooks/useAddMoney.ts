import { useState } from "react";
import { addMoneyToWallet } from "../api/wallet.api";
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
  orderId: string;
  paymentId: string;
  eventId: string;
  confirmedPaise: number;
  wallet: WalletSummary | undefined;
  isLoading: boolean;
  isError: boolean;
  remainingMonthlyLoad: number;
  remainingCap: number;
  duplicatesCount: number;
  replayMessage: string | null;
  handleChipClick: (amount: number) => void;
  handleFormSubmit: (e: React.FormEvent) => void;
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
    setConfirmedPaise(paise);
    setOrderId(generateId("order"));
    setPaymentId(generateId("pay"));
    setEventId(generateId("evt"));
    setStep("checkout");
  };

  const handleSimulatePayment = (success: boolean) => {
    if (!success) {
      setStep("failed");
      return;
    }

    setStep("wait");
    // Simulate gateway webhook processing and credit wallet
    setTimeout(() => {
      void (async () => {
        await addMoneyToWallet(confirmedPaise, orderId, paymentId);
        await refreshWallet();
        setStep("success");
      })();
    }, 1500);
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
    orderId,
    paymentId,
    eventId,
    confirmedPaise,
    wallet,
    isLoading,
    isError,
    remainingMonthlyLoad,
    remainingCap,
    duplicatesCount,
    replayMessage,
    handleChipClick,
    handleFormSubmit,
    handleSimulatePayment,
    handleReplayWebhook,
    handleReset,
    refreshWallet,
  };
}
