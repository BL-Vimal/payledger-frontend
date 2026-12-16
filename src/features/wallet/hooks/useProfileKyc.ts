import { useRef, useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { ROUTES } from "../../../app/router/routes";
import type { ApiError } from "../../../shared/types/api";
import type { AuthUser } from "../../../shared/types/auth";
import { useAuth } from "../../auth/hooks/useAuth";
import {
  getUserDeviceSessions,
  revokeUserDeviceSession,
} from "../../../shared/utils/deviceSessions";
import {
  fetchContactVerification,
  fetchUserKyc,
  formatAadhaarInput,
  formatPanInput,
  generateUserKycIds,
  getStoredProfileContactState,
  sendContactOtp,
  submitUserKyc,
  validateAadhaarInput,
  verifyContactOtp,
} from "../api/wallet.api";
import { useWallet, WALLET_QUERY_KEYS } from "./useWallet";
import type {
  ContactVerificationChannel,
  ContactVerificationState,
  ProfileContactChangeState,
  SendOtpResult,
  UserDeviceSession,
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
  errorMsg: string | null;
  successMsg: string | null;
  activeOtpChannel: ContactVerificationChannel | null;
  otpInput: string;
  otpHint: SendOtpResult | null;
  isSendingOtp: boolean;
  sendingOtpByChannel: Record<ContactVerificationChannel, boolean>;
  isVerifyingOtp: boolean;
  otpErrorMsg: string | null;
  otpSuccessMsg: string | null;
  customerSince: string;
  devices: UserDeviceSession[];
  currentDeviceId: string;
  contactChangeState: ProfileContactChangeState;
  startEditing: () => void;
  cancelEditing: () => void;
  handleAadhaarChange: (value: string) => void;
  handlePanChange: (value: string) => void;
  handleGenerateTestIds: () => void;
  handleSubmitKyc: (e: FormEvent) => void;
  handleSendOtp: (channel: ContactVerificationChannel) => Promise<void>;
  handleOtpInputChange: (value: string) => void;
  handleVerifyOtp: (e: FormEvent) => void;
  handleCancelOtp: () => void;
  handleContactChangeUpdated: (
    nextState: ProfileContactChangeState,
    channel: ContactVerificationChannel
  ) => void;
  handleDeviceSignOut: (deviceId: string) => void;
  refreshProfile: () => Promise<void>;
}

/**
 * Manages the customer's Profile details, Mobile/Email OTP verification,
 * masked Aadhaar & PAN KYC submission, and logged-in device sessions.
 */
export function useProfileKyc(): UseProfileKycReturn {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { user, setUser, logout } = useAuth();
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
  const [sendingOtpByChannel, setSendingOtpByChannel] = useState<
    Record<ContactVerificationChannel, boolean>
  >({
    MOBILE: false,
    EMAIL: false,
  });
  const latestRequestedChannelRef = useRef<ContactVerificationChannel | null>(
    null
  );
  const [deviceSnapshot, setDeviceSnapshot] = useState<{
    currentDeviceId: string;
    devices: UserDeviceSession[];
  }>(() => getUserDeviceSessions(userId));
  const [contactChangeState, setContactChangeState] =
    useState<ProfileContactChangeState>(() => getStoredProfileContactState());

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
        "KYC submitted! Status is Pending approval from Operations."
      );
      await queryClient.invalidateQueries({ queryKey: WALLET_QUERY_KEYS.all });
    },
    onError: (err) => {
      setSuccessMsg(null);
      setErrorMsg(err.message || "Could not submit KYC details.");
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
    if (kyc?.submittedAt && kyc.kycStatus !== "REJECTED") {
      return;
    }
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

  const isContactVerified =
    Boolean(verification?.mobileVerified) &&
    Boolean(verification?.emailVerified);

  const handleAadhaarChange = (value: string) => {
    if (!isContactVerified) return;
    setAadhaarInput(formatAadhaarInput(value));
    setErrorMsg(null);
    setSuccessMsg(null);
  };

  const handlePanChange = (value: string) => {
    if (!isContactVerified) return;
    setPanInput(formatPanInput(value));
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

    const mobileOk = Boolean(verification?.mobileVerified);
    const emailOk = Boolean(verification?.emailVerified);
    if (!mobileOk && !emailOk) {
      setErrorMsg(
        "Please verify your phone number and email address first before submitting KYC."
      );
      return;
    }
    if (!mobileOk) {
      setErrorMsg(
        "Please verify your phone number first before submitting KYC."
      );
      return;
    }
    if (!emailOk) {
      setErrorMsg(
        "Please verify your email address first before submitting KYC."
      );
      return;
    }

    const aadhaarError = validateAadhaarInput(aadhaarInput);
    if (aadhaarError) {
      setErrorMsg(aadhaarError);
      return;
    }

    const cleanPan = panInput.trim().toUpperCase();
    if (!/^[A-Z]{5}[0-9]{4}[A-Z]$/.test(cleanPan)) {
      setErrorMsg(
        "Enter a valid PAN number: 5 letters, 4 digits, 1 letter (example: ABCDE1234F)."
      );
      return;
    }

    submitMutation.mutate({
      aadhaarNumber: aadhaarInput,
      panNumber: cleanPan,
    });
  };

  const handleSendOtp = async (channel: ContactVerificationChannel) => {
    if (sendingOtpByChannel[channel]) return;

    latestRequestedChannelRef.current = channel;
    setOtpErrorMsg(null);
    setOtpSuccessMsg(null);
    setSendingOtpByChannel((prev) => ({ ...prev, [channel]: true }));

    try {
      const result = await sendContactOtp(channel);
      const resolvedChannel = result?.channel || channel;
      if (latestRequestedChannelRef.current === channel) {
        setActiveOtpChannel(resolvedChannel);
        setOtpInput("");
        setOtpHint({ ...result, channel: resolvedChannel });
      }
    } catch (err) {
      const message =
        typeof err === "object" &&
        err !== null &&
        "message" in err &&
        typeof (err as { message?: unknown }).message === "string" &&
        (err as { message: string }).message
          ? (err as { message: string }).message
          : "Could not send OTP.";
      if (latestRequestedChannelRef.current === channel) {
        setOtpErrorMsg(message);
      }
    } finally {
      setSendingOtpByChannel((prev) => ({ ...prev, [channel]: false }));
    }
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
    latestRequestedChannelRef.current = null;
    setActiveOtpChannel(null);
    setOtpInput("");
    setOtpHint(null);
    setOtpErrorMsg(null);
  };

  const handleDeviceSignOut = (deviceId: string) => {
    const result = revokeUserDeviceSession(userId, deviceId);
    setDeviceSnapshot((prev) => ({
      currentDeviceId: prev.currentDeviceId,
      devices: result.devices,
    }));
    if (result.revokedCurrent) {
      logout();
      navigate(ROUTES.AUTH.LOGIN, { replace: true });
    } else {
      setSuccessMsg("Device signed out.");
    }
  };

  const handleContactChangeUpdated = (
    nextState: ProfileContactChangeState,
    channel: ContactVerificationChannel
  ) => {
    setContactChangeState(nextState);
    if (nextState.email && user && user.email !== nextState.email) {
      setUser({ ...user, email: nextState.email });
    }
    setSuccessMsg(
      channel === "MOBILE" ? "Phone number updated." : "Email updated."
    );
    void Promise.all([
      queryClient.invalidateQueries({
        queryKey: ["wallet", "verification", userId],
      }),
      queryClient.invalidateQueries({ queryKey: WALLET_QUERY_KEYS.all }),
    ]);
  };

  const refreshProfile = async () => {
    setDeviceSnapshot(getUserDeviceSessions(userId));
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
    errorMsg,
    successMsg,
    activeOtpChannel,
    otpInput,
    otpHint,
    isSendingOtp: activeOtpChannel
      ? sendingOtpByChannel[activeOtpChannel]
      : sendingOtpByChannel.MOBILE || sendingOtpByChannel.EMAIL,
    sendingOtpByChannel,
    isVerifyingOtp: verifyOtpMutation.isPending,
    otpErrorMsg,
    otpSuccessMsg,
    customerSince,
    devices: deviceSnapshot.devices,
    currentDeviceId: deviceSnapshot.currentDeviceId,
    contactChangeState,
    startEditing,
    cancelEditing,
    handleAadhaarChange,
    handlePanChange,
    handleGenerateTestIds,
    handleSubmitKyc,
    handleSendOtp,
    handleOtpInputChange,
    handleVerifyOtp,
    handleCancelOtp,
    handleContactChangeUpdated,
    handleDeviceSignOut,
    refreshProfile,
  };
}
