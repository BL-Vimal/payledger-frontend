import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { ROUTES } from "../../../app/router/routes";
import type { ApiError } from "../../../shared/types/api";
import type { AuthUser } from "../../../shared/types/auth";
import { useAuth } from "../../auth/hooks/useAuth";
import {
  fetchContactVerification,
  fetchUserKyc,
  formatAadhaarInput,
  generateUserKycIds,
  sendContactOtp,
  simulateKycApproval,
  submitUserKyc,
  verifyContactOtp,
} from "../api/wallet.api";
import { useWallet, WALLET_QUERY_KEYS } from "./useWallet";
import type {
  ContactVerificationChannel,
  ContactVerificationState,
  SendOtpResult,
  UserKycRecord,
  WalletSummary,
} from "../types/wallet.types";

export interface UseProfileKycReturn {
  user: AuthUser | null;
  wallet: WalletSummary | undefined;
  kyc: UserKycRecord | undefined;
  verification: ContactVerificationState | undefined;
  aadhaarInput: string;
  panInput: string;
  isEditing: boolean;
  isLoading: boolean;
  isError: boolean;
  error: ApiError | null;
  isSubmitting: boolean;
  isApproving: boolean;
  errorMsg: string | null;
  successMsg: string | null;
  activeOtpChannel: ContactVerificationChannel | null;
  otpInput: string;
  otpHint: SendOtpResult | null;
  isSendingOtp: boolean;
  isVerifyingOtp: boolean;
  otpErrorMsg: string | null;
  otpSuccessMsg: string | null;
  customerSince: string;
  deviceLabel: string;
  startEditing: () => void;
  cancelEditing: () => void;
  handleAadhaarChange: (value: string) => void;
  handlePanChange: (value: string) => void;
  handleGenerateTestIds: () => void;
  handleSubmitKyc: (e: FormEvent) => void;
  handleSimulateApproval: () => void;
  handleSendOtp: (channel: ContactVerificationChannel) => void;
  handleOtpInputChange: (value: string) => void;
  handleVerifyOtp: (e: FormEvent) => void;
  handleCancelOtp: () => void;
  handleSignOut: () => void;
  refreshProfile: () => Promise<void>;
}

function detectBrowserDeviceLabel(): string {
  if (typeof navigator === "undefined") {
    return "Web browser";
  }
  const ua = navigator.userAgent;
  const browser = ua.includes("Edg/")
    ? "Edge"
    : ua.includes("Chrome/") && !ua.includes("Edg/")
      ? "Chrome"
      : ua.includes("Firefox/")
        ? "Firefox"
        : ua.includes("Safari/") && !ua.includes("Chrome/")
          ? "Safari"
          : "Browser";

  const os = ua.includes("Windows")
    ? "Windows"
    : ua.includes("Mac OS X")
      ? "macOS"
      : ua.includes("Android")
        ? "Android"
        : ua.includes("iPhone") || ua.includes("iPad")
          ? "iOS"
          : ua.includes("Linux")
            ? "Linux"
            : "Desktop";

  return `${browser} on ${os}`;
}

/**
 * Manages the customer's Profile details, Mobile/Email OTP verification,
 * masked Aadhaar & PAN KYC submission, and active device session.
 */
export function useProfileKyc(): UseProfileKycReturn {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const userId = user?.id ?? "USR-1001";

  const {
    wallet,
    isLoading: isWalletLoading,
    isError: isWalletError,
    error: walletError,
    refreshWallet,
  } = useWallet(1);

  const kycQuery = useQuery<UserKycRecord, ApiError>({
    queryKey: ["wallet", "kyc", userId] as const,
    queryFn: fetchUserKyc,
    staleTime: 30_000,
    retry: 1,
  });

  const verificationQuery = useQuery<ContactVerificationState, ApiError>({
    queryKey: ["wallet", "verification", userId] as const,
    queryFn: fetchContactVerification,
    staleTime: 30_000,
    retry: 1,
  });

  const [aadhaarInput, setAadhaarInput] = useState<string>("");
  const [panInput, setPanInput] = useState<string>("");
  const [isEditing, setIsEditing] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const [activeOtpChannel, setActiveOtpChannel] =
    useState<ContactVerificationChannel | null>(null);
  const [otpInput, setOtpInput] = useState<string>("");
  const [otpHint, setOtpHint] = useState<SendOtpResult | null>(null);
  const [otpErrorMsg, setOtpErrorMsg] = useState<string | null>(null);
  const [otpSuccessMsg, setOtpSuccessMsg] = useState<string | null>(null);

  const kyc = kycQuery.data;
  const verification = verificationQuery.data;

  const submitMutation = useMutation<
    { kyc: UserKycRecord; summary: WalletSummary },
    ApiError,
    { aadhaarNumber: string; panNumber: string }
  >({
    mutationFn: submitUserKyc,
    onSuccess: async () => {
      setAadhaarInput("");
      setPanInput("");
      setIsEditing(false);
      setErrorMsg(null);
      setSuccessMsg(
        "KYC documents submitted. Maker-checker review is now pending."
      );
      await queryClient.invalidateQueries({ queryKey: WALLET_QUERY_KEYS.all });
    },
    onError: (err) => {
      setSuccessMsg(null);
      setErrorMsg(err.message || "Could not submit KYC details.");
    },
  });

  const approveMutation = useMutation<
    { kyc: UserKycRecord; summary: WalletSummary },
    ApiError
  >({
    mutationFn: simulateKycApproval,
    onSuccess: async () => {
      setErrorMsg(null);
      setSuccessMsg("Full KYC approved! Higher wallet limits are now active.");
      await queryClient.invalidateQueries({ queryKey: WALLET_QUERY_KEYS.all });
    },
    onError: (err) => {
      setSuccessMsg(null);
      setErrorMsg(err.message || "Could not complete approval.");
    },
  });

  const sendOtpMutation = useMutation<
    SendOtpResult,
    ApiError,
    ContactVerificationChannel
  >({
    mutationFn: sendContactOtp,
    onSuccess: (result) => {
      setActiveOtpChannel(result.channel);
      setOtpInput("");
      setOtpHint(result);
      setOtpErrorMsg(null);
      setOtpSuccessMsg(null);
    },
    onError: (err) => {
      setOtpErrorMsg(err.message || "Could not send OTP.");
    },
  });

  const verifyOtpMutation = useMutation<
    ContactVerificationState,
    ApiError,
    { channel: ContactVerificationChannel; otp: string }
  >({
    mutationFn: ({ channel, otp }) => verifyContactOtp(channel, otp),
    onSuccess: async (_nextState, variables) => {
      setActiveOtpChannel(null);
      setOtpInput("");
      setOtpHint(null);
      setOtpErrorMsg(null);
      setOtpSuccessMsg(
        variables.channel === "MOBILE"
          ? "Phone number verification completed."
          : null
      );
      await queryClient.invalidateQueries({
        queryKey: ["wallet", "verification", userId],
      });
    },
    onError: (err) => {
      setOtpErrorMsg(err.message || "OTP verification failed.");
    },
  });

  const startEditing = () => {
    setAadhaarInput("");
    setPanInput("");
    setErrorMsg(null);
    setSuccessMsg(null);
    setIsEditing(true);
  };

  const cancelEditing = () => {
    setAadhaarInput("");
    setPanInput("");
    setErrorMsg(null);
    setIsEditing(false);
  };

  const handleAadhaarChange = (value: string) => {
    setAadhaarInput(formatAadhaarInput(value));
    setErrorMsg(null);
    setSuccessMsg(null);
  };

  const handlePanChange = (value: string) => {
    const cleaned = value
      .replace(/[^a-zA-Z0-9]/g, "")
      .toUpperCase()
      .slice(0, 10);
    setPanInput(cleaned);
    setErrorMsg(null);
    setSuccessMsg(null);
  };

  const handleGenerateTestIds = () => {
    const generated = generateUserKycIds(
      userId,
      wallet?.ownerName ?? user?.name ?? "Customer"
    );
    setAadhaarInput(generated.aadhaarNumber);
    setPanInput(generated.panNumber);
    setErrorMsg(null);
    setSuccessMsg(null);
  };

  const handleSubmitKyc = (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);
    submitMutation.mutate({
      aadhaarNumber: aadhaarInput,
      panNumber: panInput,
    });
  };

  const handleSimulateApproval = () => {
    setErrorMsg(null);
    setSuccessMsg(null);
    approveMutation.mutate();
  };

  const handleSendOtp = (channel: ContactVerificationChannel) => {
    setOtpErrorMsg(null);
    setOtpSuccessMsg(null);
    sendOtpMutation.mutate(channel);
  };

  const handleOtpInputChange = (value: string) => {
    setOtpInput(value.replace(/\D/g, "").slice(0, 6));
    setOtpErrorMsg(null);
  };

  const handleVerifyOtp = (e: FormEvent) => {
    e.preventDefault();
    if (!activeOtpChannel) return;
    setOtpErrorMsg(null);
    verifyOtpMutation.mutate({
      channel: activeOtpChannel,
      otp: otpInput,
    });
  };

  const handleCancelOtp = () => {
    setActiveOtpChannel(null);
    setOtpInput("");
    setOtpHint(null);
    setOtpErrorMsg(null);
  };

  const handleSignOut = () => {
    logout();
    navigate(ROUTES.AUTH.LOGIN, { replace: true });
  };

  const refreshProfile = async () => {
    await Promise.all([
      refreshWallet(),
      queryClient.invalidateQueries({ queryKey: ["wallet", "kyc", userId] }),
      queryClient.invalidateQueries({
        queryKey: ["wallet", "verification", userId],
      }),
    ]);
  };

  const sinceIso = kyc?.submittedAt ?? wallet?.updatedAt ?? "";
  const sinceDate = sinceIso ? new Date(sinceIso) : null;
  const customerSince =
    sinceDate && !Number.isNaN(sinceDate.getTime())
      ? String(sinceDate.getFullYear())
      : String(new Date().getFullYear());

  return {
    user,
    wallet,
    kyc,
    verification,
    aadhaarInput,
    panInput,
    isEditing,
    isLoading:
      isWalletLoading || kycQuery.isLoading || verificationQuery.isLoading,
    isError: isWalletError || kycQuery.isError || verificationQuery.isError,
    error: walletError ?? kycQuery.error ?? verificationQuery.error ?? null,
    isSubmitting: submitMutation.isPending,
    isApproving: approveMutation.isPending,
    errorMsg,
    successMsg,
    activeOtpChannel,
    otpInput,
    otpHint,
    isSendingOtp: sendOtpMutation.isPending,
    isVerifyingOtp: verifyOtpMutation.isPending,
    otpErrorMsg,
    otpSuccessMsg,
    customerSince,
    deviceLabel: detectBrowserDeviceLabel(),
    startEditing,
    cancelEditing,
    handleAadhaarChange,
    handlePanChange,
    handleGenerateTestIds,
    handleSubmitKyc,
    handleSimulateApproval,
    handleSendOtp,
    handleOtpInputChange,
    handleVerifyOtp,
    handleCancelOtp,
    handleSignOut,
    refreshProfile,
  };
}
