import Loader from "../../../shared/components/Loader/Loader";
import {
  MerchantQrGrid,
  PayMerchantForm,
} from "../components/PayMerchantForm";
import { usePayMerchant } from "../hooks/usePayMerchant";
import {
  FAILURE_REASON_LABELS,
  formatInr,
  formatWalletTimestamp,
  type SagaStepState,
} from "../types/wallet.types";

const SAGA_LABELS = [
  "Validate request and limits",
  "Place hold on funds",
  "Fraud check",
  "Post journal to ledger",
  "Capture hold and complete",
];

function StepIcon({ state }: { state: SagaStepState }) {
  if (state === "done") {
    return (
      <span
        className="grid h-5 w-5 shrink-0 place-items-center rounded-full text-xs font-bold"
        style={{ backgroundColor: "var(--ok)", color: "#fff" }}
      >
        ✓
      </span>
    );
  }
  if (state === "held") {
    return (
      <span
        className="grid h-5 w-5 shrink-0 place-items-center rounded-full text-xs font-bold"
        style={{ backgroundColor: "var(--warn)", color: "#fff" }}
      >
        !
      </span>
    );
  }
  if (state === "fail") {
    return (
      <span
        className="grid h-5 w-5 shrink-0 place-items-center rounded-full text-xs font-bold"
        style={{ backgroundColor: "var(--bad)", color: "#fff" }}
      >
        ✕
      </span>
    );
  }
  if (state === "run") {
    return (
      <span
        className="grid h-5 w-5 shrink-0 animate-pulse place-items-center rounded-full text-[11px] font-bold"
        style={{
          backgroundColor: "var(--primary-soft)",
          color: "var(--primary)",
          border: "2px solid var(--primary)",
        }}
      >
        •
      </span>
    );
  }
  return (
    <span
      className="grid h-5 w-5 shrink-0 place-items-center rounded-full border text-xs opacity-45"
      style={{ borderColor: "var(--line-2)" }}
    >
      ○
    </span>
  );
}

function PayMerchantPage() {
  const {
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
    isLoading,
    isError,
    resultTxn,
    visibleStepCount,
    handleSelectMerchant,
    handleConfirmPay,
    handleBackToPick,
    handleReset,
    refreshWallet,
  } = usePayMerchant();

  if (isLoading) {
    return (
      <div className="py-12">
        <Loader />
      </div>
    );
  }

  if (isError || !wallet) {
    return (
      <div
        role="alert"
        className="rounded-[10px] border p-4"
        style={{
          backgroundColor: "color-mix(in srgb, var(--bad) 10%, var(--surface))",
          borderColor: "color-mix(in srgb, var(--bad) 35%, transparent)",
        }}
      >
        <h2 className="m-0 text-base font-semibold">Could not load wallet</h2>
        <p className="mt-1 mb-3 text-[13px]" style={{ color: "var(--ink-2)" }}>
          Please check your connection and try again.
        </p>
        <button
          type="button"
          onClick={() => void refreshWallet()}
          className="rounded-md px-3.5 py-2 text-[13px] font-semibold cursor-pointer"
          style={{
            backgroundColor: "var(--primary)",
            color: "var(--primary-ink)",
          }}
        >
          Try again
        </button>
      </div>
    );
  }

  const displayedSteps = SAGA_LABELS.map((label, idx) => {
    const recorded = resultTxn?.steps?.[idx];
    if (recorded && idx < visibleStepCount) {
      return recorded;
    }
    if (step === "processing" && idx === visibleStepCount) {
      return { label, state: "run" as SagaStepState, detail: "" };
    }
    return { label, state: "pending" as SagaStepState, detail: "" };
  });

  const journalDebitTotal =
    resultTxn?.journal?.lines
      .filter((l) => l.direction === "DEBIT")
      .reduce((acc, l) => acc + l.amountPaise, 0) ?? 0;

  const journalCreditTotal =
    resultTxn?.journal?.lines
      .filter((l) => l.direction === "CREDIT")
      .reduce((acc, l) => acc + l.amountPaise, 0) ?? 0;

  const failureReason =
    resultTxn?.failReasonMessage ||
    (resultTxn?.failReasonCode
      ? FAILURE_REASON_LABELS[resultTxn.failReasonCode]
      : null) ||
    resultTxn?.failReasonCode;

  return (
    <div className="space-y-5">
      {/* Step 1: Pick Merchant QR */}
      {step === "pick" && (
        <MerchantQrGrid
          merchants={merchants}
          onSelect={handleSelectMerchant}
        />
      )}

      {/* Step 2: Confirm Amount & PIN */}
      {step === "confirm" && selectedMerchant && (
        <PayMerchantForm
          wallet={wallet}
          merchant={selectedMerchant}
          amountInput={amountInput}
          pin={pin}
          errorMsg={errorMsg}
          isSubmitting={isSubmitting}
          onAmountChange={(val) => {
            setAmountInput(val);
            setErrorMsg(null);
          }}
          onPinChange={(val) => {
            setPin(val);
            setErrorMsg(null);
          }}
          onBack={handleBackToPick}
          onSubmit={handleConfirmPay}
        />
      )}

      {/* Step 3 & 4: Processing Saga + Result & Journal */}
      {(step === "processing" || step === "result") && resultTxn && (
        <>
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h2 className="m-0 text-xl font-bold tracking-tight">
                {step === "result"
                  ? resultTxn.status === "COMPLETED"
                    ? "Payment successful"
                    : "Payment not completed"
                  : "Paying merchant…"}
              </h2>
              <p className="mt-1 mb-0 text-xs" style={{ color: "var(--ink-2)" }}>
                {resultTxn.counterpartyName} ·{" "}
                <span style={{ fontFamily: "var(--f-mono)" }}>
                  {resultTxn.id}
                </span>
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
            {/* Left Card: Result + Saga Steps */}
            <section
              className="rounded-[10px] border p-4"
              style={{
                backgroundColor: "var(--surface)",
                borderColor: "var(--line)",
              }}
            >
              <h3 className="m-0 mb-3 text-[15px] font-semibold">Result</h3>

              {step === "result" && resultTxn.status === "COMPLETED" && (
                <div
                  className="mb-3.5 rounded-md border p-3 text-xs font-semibold"
                  style={{
                    backgroundColor:
                      "color-mix(in srgb, var(--ok) 12%, var(--surface))",
                    borderColor: "var(--ok)",
                    color: "var(--ok)",
                  }}
                >
                  ✓ Paid {formatInr(resultTxn.amountPaise)} to{" "}
                  {resultTxn.counterpartyName}
                </div>
              )}

              {step === "result" && resultTxn.status === "FAILED" && (
                <div
                  className="mb-3.5 rounded-md border p-3 text-xs font-semibold"
                  style={{
                    backgroundColor:
                      "color-mix(in srgb, var(--bad) 10%, var(--surface))",
                    borderColor: "var(--bad)",
                    color: "var(--bad)",
                  }}
                >
                  {failureReason ?? "Payment failed"}. No money moved.
                </div>
              )}

              <ol className="m-0 flex list-none flex-col gap-3 p-0">
                {displayedSteps.map((s) => (
                  <li key={s.label} className="flex items-start gap-2.5">
                    <StepIcon state={s.state} />
                    <div>
                      <b className="text-xs font-semibold">{s.label}</b>
                      {s.detail && (
                        <div
                          className="text-[11px]"
                          style={{
                            color: "var(--ink-2)",
                            fontFamily: "var(--f-mono)",
                          }}
                        >
                          {s.detail}
                        </div>
                      )}
                    </div>
                  </li>
                ))}
              </ol>
            </section>

            {/* Right Card: Double-entry Journal (with MDR fee split if applicable) */}
            {step === "result" && (
              <section
                className="rounded-[10px] border p-4"
                style={{
                  backgroundColor: "var(--surface)",
                  borderColor: "var(--line)",
                }}
              >
                <h3 className="m-0 mb-3 text-[15px] font-semibold">Journal</h3>

                {resultTxn.journal ? (
                  <div
                    className="overflow-x-auto rounded-lg border"
                    style={{ borderColor: "var(--line)" }}
                  >
                    <table className="w-full border-collapse text-xs">
                      <thead>
                        <tr
                          style={{
                            backgroundColor: "var(--th)",
                            color: "var(--th-ink)",
                          }}
                        >
                          <th className="px-2.5 py-1.5 text-left font-semibold uppercase">
                            Account
                          </th>
                          <th className="px-2.5 py-1.5 text-right font-semibold uppercase">
                            Debit
                          </th>
                          <th className="px-2.5 py-1.5 text-right font-semibold uppercase">
                            Credit
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {resultTxn.journal.lines.map((line, index) => (
                          <tr
                            key={`${line.accountId}-${line.direction}-${index}`}
                            className="border-t"
                            style={{ borderColor: "var(--line)" }}
                          >
                            <td className="px-2.5 py-1.5">
                              <div>{line.accountName}</div>
                              <div
                                className="text-[11px]"
                                style={{
                                  fontFamily: "var(--f-mono)",
                                  color: "var(--ink-2)",
                                }}
                              >
                                {line.accountId} · {line.accountType}
                              </div>
                            </td>
                            <td className="px-2.5 py-1.5 text-right tabular-nums">
                              {line.direction === "DEBIT"
                                ? formatInr(line.amountPaise)
                                : ""}
                            </td>
                            <td className="px-2.5 py-1.5 text-right tabular-nums">
                              {line.direction === "CREDIT"
                                ? formatInr(line.amountPaise)
                                : ""}
                            </td>
                          </tr>
                        ))}
                        <tr
                          className="border-t-2 font-bold"
                          style={{ borderColor: "var(--line-2)" }}
                        >
                          <td className="px-2.5 py-1.5">
                            Total{" "}
                            <span style={{ color: "var(--ok)" }}>
                              · balanced
                            </span>
                          </td>
                          <td className="px-2.5 py-1.5 text-right tabular-nums">
                            {formatInr(journalDebitTotal)}
                          </td>
                          <td className="px-2.5 py-1.5 text-right tabular-nums">
                            {formatInr(journalCreditTotal)}
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p className="m-0 text-xs" style={{ color: "var(--ink-2)" }}>
                    No journal posted.
                  </p>
                )}

                {resultTxn.journal && (
                  <p
                    className="mt-1.5 mb-0 text-xs"
                    style={{ color: "var(--ink-3)" }}
                  >
                    <span style={{ fontFamily: "var(--f-mono)" }}>
                      {resultTxn.journal.id}
                    </span>{" "}
                    · {resultTxn.journal.type} · posted{" "}
                    {formatWalletTimestamp(resultTxn.journal.postedAt)} ·
                    immutable
                  </p>
                )}

                {resultTxn.feePaise > 0 && (
                  <p
                    className="mt-3 mb-0 text-[11px]"
                    style={{ color: "var(--ink-3)" }}
                  >
                    Your wallet is debited {formatInr(resultTxn.amountPaise)};
                    the merchant receives{" "}
                    {formatInr(resultTxn.amountPaise - resultTxn.feePaise)} and{" "}
                    {formatInr(resultTxn.feePaise)} goes to fee income.
                  </p>
                )}

                <div className="mt-4">
                  <button
                    type="button"
                    onClick={handleReset}
                    className="rounded-md px-4 py-2 text-xs font-semibold cursor-pointer"
                    style={{
                      backgroundColor: "var(--primary)",
                      color: "var(--primary-ink)",
                    }}
                  >
                    Pay another merchant
                  </button>
                </div>
              </section>
            )}
          </div>
        </>
      )}
    </div>
  );
}

export default PayMerchantPage;
