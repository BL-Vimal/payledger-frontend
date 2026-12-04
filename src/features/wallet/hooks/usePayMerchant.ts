import { useEffect, useState, type FormEvent } from "react";
import { useQuery } from "@tanstack/react-query";
import { getMerchants, payMerchant } from "../api/wallet.api";
import { useWallet } from "./useWallet";
import {
  formatInr,
  type MerchantPayee,
  type WalletSummary,
  type WalletTransaction,
} from "../types/wallet.types";

export type PayMerchantStep = "pick" | "confirm" | "processing" | "result";

export interface UsePayMerchantReturn {
  step: PayMerchantStep;
  wallet: WalletSummary | undefined;
  merchants: MerchantPayee[];
  selectedMerchant: MerchantPayee | null;
  amountInput: string;
  setAmountInput: (value: string) => void;
  pin: string;
  setPin: (value: string) => void;
  errorMsg: string | null;
  setErrorMsg: (msg: string | null) => void;
  isSubmitting: boolean;
  isLoading: boolean;
  isError: boolean;
  resultTxn: WalletTransaction | null;
  visibleStepCount: number;
  handleSelectMerchant: (merchant: MerchantPayee) => void;
  handleConfirmPay: (e: FormEvent) => Promise<void>;
  handleBackToPick: () => void;
  handleReset: () => void;
  refreshWallet: () => Promise<void>;
}

function generateIdempotencyKey(): string {
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    return crypto.randomUUID();
  }
  return `idem-${Date.now()}-${Math.floor(Math.random() * 1_000_000)}`;
}

function extractErrorMessage(err: unknown): string {
  if (typeof err === "object" && err !== null && "message" in err) {
    const msg = (err as { message?: unknown }).message;
    if (typeof msg === "string" && msg.trim().length > 0) {
      return msg;
    }
  }
  return "Merchant payment could not be completed. Please try again.";
}

export function usePayMerchant(): UsePayMerchantReturn {
  const { wallet, isLoading, isError, refreshWallet } = useWallet();

  const merchantsQuery = useQuery<MerchantPayee[]>({
    queryKey: ["wallet", "merchants"],
    queryFn: getMerchants,
    staleTime: 60_000,
  });

  const merchants = merchantsQuery.data ?? [];

  const [step, setStep] = useState<PayMerchantStep>("pick");
  const [selectedMerchant, setSelectedMerchant] =
    useState<MerchantPayee | null>(null);
  const [amountInput, setAmountInput] = useState<string>("");
  const [pin, setPin] = useState<string>("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [resultTxn, setResultTxn] = useState<WalletTransaction | null>(null);
  const [visibleStepCount, setVisibleStepCount] = useState<number>(0);

  useEffect(() => {
    if (step !== "processing" || !resultTxn) {
      return;
    }

    const totalSteps = resultTxn.steps?.length ?? 0;
    if (visibleStepCount >= totalSteps) {
      const doneTimer = window.setTimeout(() => {
        void refreshWallet().then(() => {
          setStep("result");
        });
      }, 300);
      return () => window.clearTimeout(doneTimer);
    }

    const stepTimer = window.setTimeout(() => {
      setVisibleStepCount((prev) => prev + 1);
    }, 360);

    return () => window.clearTimeout(stepTimer);
  }, [step, resultTxn, visibleStepCount, refreshWallet]);

  const handleSelectMerchant = (merchant: MerchantPayee) => {
    setSelectedMerchant(merchant);
    setAmountInput("");
    setPin("");
    setErrorMsg(null);
    setResultTxn(null);
    setVisibleStepCount(0);
    setStep("confirm");
  };

  const handleConfirmPay = async (e: FormEvent) => {
    e.preventDefault();
    if (!wallet || !selectedMerchant) return;

    if (wallet.status !== "ACTIVE") {
      setErrorMsg("Your wallet is not active for outgoing payments.");
      return;
    }

    const numericVal = Number(amountInput);
    if (Number.isNaN(numericVal) || numericVal < 1) {
      setErrorMsg("Minimum payment amount is ₹1.");
      return;
    }

    const paise = Math.round(numericVal * 100);
    if (paise > wallet.availableBalancePaise) {
      setErrorMsg(
        `Insufficient available balance (${formatInr(wallet.availableBalancePaise)}).`
      );
      return;
    }

    if (!pin.trim()) {
      setErrorMsg("Please enter your App PIN.");
      return;
    }

    setIsSubmitting(true);
    setErrorMsg(null);

    try {
      const res = await payMerchant({
        merchantId: selectedMerchant.id,
        amountPaise: paise,
        idempotencyKey: generateIdempotencyKey(),
        pin,
      });

      setResultTxn(res.transaction);
      setVisibleStepCount(1);
      setStep("processing");
    } catch (err) {
      setErrorMsg(extractErrorMessage(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleBackToPick = () => {
    setErrorMsg(null);
    setPin("");
    setStep("pick");
  };

  const handleReset = () => {
    setSelectedMerchant(null);
    setAmountInput("");
    setPin("");
    setErrorMsg(null);
    setResultTxn(null);
    setVisibleStepCount(0);
    setStep("pick");
  };

  return {
    step,
    wallet,
    merchants,
    selectedMerchant,
    amountInput,
    setAmountInput,
    pin,
    setPin,
    errorMsg,
    setErrorMsg,
    isSubmitting,
    isLoading: isLoading || merchantsQuery.isLoading,
    isError,
    resultTxn,
    visibleStepCount,
    handleSelectMerchant,
    handleConfirmPay,
    handleBackToPick,
    handleReset,
    refreshWallet,
  };
}
