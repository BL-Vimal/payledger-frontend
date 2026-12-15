import { useEffect, useState, type FormEvent } from "react";
import { useQuery } from "@tanstack/react-query";
import { getP2pRecipients, sendMoneyP2P } from "../api/wallet.api";
import { useWallet } from "./useWallet";
import {
  formatInr,
  formatInrWhole,
  type P2pRecipient,
  type WalletSummary,
  type WalletTransaction,
} from "../types/wallet.types";

export type SendStep = "form" | "review" | "processing" | "result";

export interface UseSendMoneyReturn {
  step: SendStep;
  wallet: WalletSummary | undefined;
  recipients: P2pRecipient[];
  selectedRecipient: P2pRecipient | undefined;
  recipientId: string;
  setRecipientId: (id: string) => void;
  amountInput: string;
  setAmountInput: (value: string) => void;
  note: string;
  setNote: (value: string) => void;
  pin: string;
  setPin: (value: string) => void;
  idempotencyKey: string;
  confirmedPaise: number;
  errorMsg: string | null;
  setErrorMsg: (msg: string | null) => void;
  isSubmitting: boolean;
  isLoading: boolean;
  isError: boolean;
  recipientsError: string | null;
  resultTxn: WalletTransaction | null;
  visibleStepCount: number;
  replayMessage: string | null;
  remainingDailyP2p: number;
  handleReviewSubmit: (e: FormEvent) => void;
  handleConfirmSend: (e: FormEvent) => Promise<void>;
  handleReplaySameRequest: () => Promise<void>;
  handleBackToForm: () => void;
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
  return "Transfer could not be processed. Please try again.";
}

export function useSendMoney(): UseSendMoneyReturn {
  const { wallet, isLoading, isError, refreshWallet } = useWallet();

  const recipientsQuery = useQuery<P2pRecipient[]>({
    queryKey: ["wallet", "p2p-recipients", wallet?.walletId ?? "default"],
    queryFn: getP2pRecipients,
    staleTime: 30_000,
    refetchOnMount: "always",
    retry: 1,
  });

  const recipients = recipientsQuery.data ?? [];
  const recipientsError = recipientsQuery.isError
    ? extractErrorMessage(recipientsQuery.error)
    : null;

  const [step, setStep] = useState<SendStep>("form");
  const [recipientId, setRecipientId] = useState<string>("");
  const [amountInput, setAmountInput] = useState<string>("");
  const [note, setNote] = useState<string>("");
  const [pin, setPin] = useState<string>("");
  const [idempotencyKey, setIdempotencyKey] = useState<string>("");
  const [confirmedPaise, setConfirmedPaise] = useState<number>(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [resultTxn, setResultTxn] = useState<WalletTransaction | null>(null);
  const [visibleStepCount, setVisibleStepCount] = useState<number>(0);
  const [replayMessage, setReplayMessage] = useState<string | null>(null);

  const activeRecipientId = recipientId;
  const selectedRecipient = activeRecipientId
    ? recipients.find((r) => r.id === activeRecipientId)
    : undefined;

  const remainingDailyP2p = wallet
    ? Math.max(
        0,
        wallet.limits.p2pDailyLimitPaise - wallet.limits.p2pSentTodayPaise
      )
    : 0;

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
    }, 380);

    return () => window.clearTimeout(stepTimer);
  }, [step, resultTxn, visibleStepCount, refreshWallet]);

  const handleReviewSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!wallet) return;

    if (!activeRecipientId) {
      setErrorMsg("Please select a recipient.");
      return;
    }

    if (!wallet.limits.p2pAllowed || wallet.status !== "ACTIVE") {
      setErrorMsg("Full KYC and an active wallet are required to send money.");
      return;
    }

    const numericVal = Number(amountInput);
    if (Number.isNaN(numericVal) || numericVal < 1) {
      setErrorMsg("Minimum transfer amount is ₹1.");
      return;
    }

    const paise = Math.round(numericVal * 100);
    if (paise > wallet.availableBalancePaise) {
      setErrorMsg(
        `Insufficient available balance (${formatInr(wallet.availableBalancePaise)}).`
      );
      return;
    }

    if (paise > remainingDailyP2p) {
      setErrorMsg(
        `Exceeds your remaining daily P2P limit of ${formatInrWhole(
          remainingDailyP2p
        )}.`
      );
      return;
    }

    setErrorMsg(null);
    setConfirmedPaise(paise);
    setIdempotencyKey(generateIdempotencyKey());
    setPin("");
    setReplayMessage(null);
    setStep("review");
  };

  const handleConfirmSend = async (e: FormEvent) => {
    e.preventDefault();
    if (!activeRecipientId || confirmedPaise <= 0) return;

    if (!pin.trim()) {
      setErrorMsg("Please enter your App PIN.");
      return;
    }

    setIsSubmitting(true);
    setErrorMsg(null);

    try {
      const res = await sendMoneyP2P({
        recipientId: activeRecipientId,
        amountPaise: confirmedPaise,
        note: note.trim() || undefined,
        idempotencyKey,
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

  const handleReplaySameRequest = async () => {
    if (!activeRecipientId || !idempotencyKey || !resultTxn) return;

    setIsSubmitting(true);
    try {
      const res = await sendMoneyP2P({
        recipientId: activeRecipientId,
        amountPaise: confirmedPaise,
        note: note.trim() || undefined,
        idempotencyKey,
        pin,
      });

      setReplayMessage(
        `Same Idempotency-Key (${idempotencyKey}) → original response replayed (${res.transaction.status}). No new journal, no money moved.`
      );
    } catch (err) {
      setReplayMessage(extractErrorMessage(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleBackToForm = () => {
    setErrorMsg(null);
    setStep("form");
  };

  const handleReset = () => {
    setStep("form");
    setRecipientId("");
    setAmountInput("");
    setNote("");
    setPin("");
    setErrorMsg(null);
    setResultTxn(null);
    setVisibleStepCount(0);
    setReplayMessage(null);
  };

  return {
    step,
    wallet,
    recipients,
    selectedRecipient,
    recipientId: activeRecipientId,
    setRecipientId,
    amountInput,
    setAmountInput,
    note,
    setNote,
    pin,
    setPin,
    idempotencyKey,
    confirmedPaise,
    errorMsg,
    setErrorMsg,
    isSubmitting,
    isLoading: isLoading || recipientsQuery.isLoading,
    isError,
    recipientsError,
    resultTxn,
    visibleStepCount,
    replayMessage,
    remainingDailyP2p,
    handleReviewSubmit,
    handleConfirmSend,
    handleReplaySameRequest,
    handleBackToForm,
    handleReset,
    refreshWallet,
  };
}
