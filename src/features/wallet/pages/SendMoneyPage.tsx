import Loader from "../../../shared/components/Loader/Loader";
import { SendMoneyForm } from "../components/SendMoneyForm";
import { useSendMoney } from "../hooks/useSendMoney";
import {
  FAILURE_REASON_LABELS,
  formatInr,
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

function SendMoneyPage() {
  const {
    step,
    wallet,
    recipients,
    selectedRecipient,
    recipientId,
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
    isLoading,
    isError,
    resultTxn,
    visibleStepCount,
    replayMessage,
    handleReviewSubmit,
    handleConfirmSend,
    handleReplaySameRequest,
    handleBackToForm,
    handleReset,
    refreshWallet,
  } = useSendMoney();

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
      {/* Step 1: Transfer Form */}
      {step === "form" && (
        <SendMoneyForm
          wallet={wallet}
          recipients={recipients}
          recipientId={recipientId}
          amountInput={amountInput}
          note={note}
          errorMsg={errorMsg}
          onRecipientChange={(id) => {
            setRecipientId(id);
            setErrorMsg(null);
          }}
          onAmountChange={(val) => {
            setAmountInput(val);
            setErrorMsg(null);
          }}
          onNoteChange={(val) => {
            setNote(val);
            setErrorMsg(null);
          }}
          onSubmit={handleReviewSubmit}
        />
      )}

      {/* Step 2: Review & App PIN */}
      {step === "review" && selectedRecipient && (
        <>
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h2 className="m-0 text-xl font-bold tracking-tight">
                Confirm transfer
              </h2>
              <p className="mt-1 mb-0 text-xs" style={{ color: "var(--ink-2)" }}>
                Check the details before you enter your PIN
              </p>
            </div>
          </div>

          <section
            aria-label="Confirm transfer"
            className="max-w-[560px] rounded-[10px] border p-5"
            style={{
              backgroundColor: "var(--surface)",
              borderColor: "var(--line)",
            }}
          >
            <div className="text-3xl font-bold tracking-tight tabular-nums">
              {formatInr(confirmedPaise)}
            </div>
            <p className="mt-1 mb-4 text-xs" style={{ color: "var(--ink-2)" }}>
              to <b>{selectedRecipient.name}</b> ·{" "}
              {selectedRecipient.maskedMobile}
            </p>

            <dl className="m-0 mb-5 grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-2 border-y py-3 text-xs"
              style={{ borderColor: "var(--line)" }}
            >
              <dt style={{ color: "var(--ink-2)" }}>Fee</dt>
              <dd className="m-0 text-right font-semibold tabular-nums">
                {formatInr(0)}
              </dd>

              <dt style={{ color: "var(--ink-2)" }}>Balance after</dt>
              <dd className="m-0 text-right font-semibold tabular-nums">
                {formatInr(wallet.availableBalancePaise - confirmedPaise)}
              </dd>

              {note.trim() && (
                <>
                  <dt style={{ color: "var(--ink-2)" }}>Note</dt>
                  <dd className="m-0 text-right font-semibold">{note.trim()}</dd>
                </>
              )}

              <dt style={{ color: "var(--ink-2)" }}>Idempotency-Key</dt>
              <dd
                className="m-0 break-all text-right text-[11px] font-semibold"
                style={{ fontFamily: "var(--f-mono)" }}
              >
                {idempotencyKey}
              </dd>
            </dl>

            {errorMsg && (
              <div
                role="alert"
                className="mb-4 rounded-md border p-2.5 text-xs font-semibold"
                style={{
                  backgroundColor:
                    "color-mix(in srgb, var(--bad) 10%, var(--surface))",
                  borderColor: "var(--bad)",
                  color: "var(--bad)",
                }}
              >
                {errorMsg}
              </div>
            )}

            <form
              onSubmit={(e) => void handleConfirmSend(e)}
              className="flex flex-wrap items-end gap-3"
            >
              <label className="flex flex-col gap-1 text-xs font-semibold">
                <span>App PIN</span>
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={6}
                  autoComplete="off"
                  value={pin}
                  onChange={(e) => {
                    setPin(e.target.value);
                    setErrorMsg(null);
                  }}
                  placeholder="••••"
                  required
                  className="w-32 rounded-md border px-3 py-2 text-center text-base font-bold tracking-[0.25em]"
                  style={{
                    borderColor: "var(--line-2)",
                    backgroundColor: "var(--surface-2)",
                    color: "var(--ink)",
                  }}
                />
              </label>

              <div className="ml-auto flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleBackToForm}
                  disabled={isSubmitting}
                  className="rounded-md border px-3.5 py-2 text-xs font-semibold cursor-pointer"
                  style={{
                    borderColor: "var(--line-2)",
                    color: "var(--ink-2)",
                    backgroundColor: "transparent",
                  }}
                >
                  Back
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="rounded-md px-4 py-2 text-xs font-semibold cursor-pointer disabled:opacity-60"
                  style={{
                    backgroundColor: "var(--primary)",
                    color: "var(--primary-ink)",
                  }}
                >
                  {isSubmitting ? "Sending..." : "Confirm and send"}
                </button>
              </div>
            </form>

            <p className="mt-4 mb-0 text-xs" style={{ color: "var(--ink-3)" }}>
              Prototype PIN: 1234.
            </p>
          </section>
        </>
      )}

      {/* Step 3 & 4: Live Transfer Saga + Result */}
      {(step === "processing" || step === "result") && resultTxn && (
        <>
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h2 className="m-0 text-xl font-bold tracking-tight">
                {step === "result" ? "Transfer result" : "Sending…"}
              </h2>
              <p className="mt-1 mb-0 text-xs" style={{ color: "var(--ink-2)" }}>
                {formatInr(resultTxn.amountPaise)} to{" "}
                <b>{resultTxn.counterpartyName}</b> ·{" "}
                <span style={{ fontFamily: "var(--f-mono)" }}>
                  {resultTxn.id}
                </span>
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
            {/* Left Card: Transfer Saga */}
            <section
              className="rounded-[10px] border p-4"
              style={{
                backgroundColor: "var(--surface)",
                borderColor: "var(--line)",
              }}
            >
              <h3 className="m-0 mb-3 text-[15px] font-semibold">
                Transfer saga
              </h3>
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

              <p
                className="mt-4 mb-0 text-[11px]"
                style={{ color: "var(--ink-3)" }}
              >
                Each step is recorded, so a crash can resume or compensate. Holds
                expire after 15 minutes.
              </p>
            </section>

            {/* Right Card: Result & Double-entry Journal */}
            {step === "result" && (
              <div className="space-y-3">
                <section
                  className="rounded-[10px] border p-4"
                  style={{
                    backgroundColor: "var(--surface)",
                    borderColor: "var(--line)",
                  }}
                >
                  <h3 className="m-0 mb-3 text-[15px] font-semibold">Result</h3>

                  {resultTxn.status === "COMPLETED" && (
                    <div
                      className="rounded-md border p-3 text-xs font-semibold"
                      style={{
                        backgroundColor:
                          "color-mix(in srgb, var(--ok) 12%, var(--surface))",
                        borderColor: "var(--ok)",
                        color: "var(--ok)",
                      }}
                    >
                      ✓ {formatInr(resultTxn.amountPaise)} sent to{" "}
                      {resultTxn.counterpartyName}
                    </div>
                  )}

                  {resultTxn.status === "UNDER_REVIEW" && (
                    <div
                      className="rounded-md border p-3 text-xs"
                      style={{
                        backgroundColor:
                          "color-mix(in srgb, var(--warn) 14%, var(--surface))",
                        borderColor: "var(--warn)",
                        color: "var(--warn)",
                      }}
                    >
                      <b>Held for a quick security review.</b> Your{" "}
                      {formatInr(resultTxn.amountPaise)} is reserved, not sent.
                      If not approved, the hold is released back to you.
                    </div>
                  )}

                  {resultTxn.status === "FAILED" && (
                    <div
                      className="rounded-md border p-3 text-xs font-semibold"
                      style={{
                        backgroundColor:
                          "color-mix(in srgb, var(--bad) 10%, var(--surface))",
                        borderColor: "var(--bad)",
                        color: "var(--bad)",
                      }}
                    >
                      Transfer failed: {failureReason ?? "Declined"}. No money
                      moved.
                    </div>
                  )}

                  <div className="mt-3.5">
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
                                    : "—"}
                                </td>
                                <td className="px-2.5 py-1.5 text-right tabular-nums">
                                  {line.direction === "CREDIT"
                                    ? formatInr(line.amountPaise)
                                    : "—"}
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
                      <p
                        className="m-0 text-xs"
                        style={{ color: "var(--ink-2)" }}
                      >
                        No journal posted.
                      </p>
                    )}
                  </div>

                  <div className="mt-4 flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={isSubmitting}
                      onClick={() => void handleReplaySameRequest()}
                      className="rounded-md border px-3 py-1.5 text-xs font-semibold cursor-pointer transition hover:bg-[var(--primary-soft)]"
                      style={{
                        borderColor: "var(--primary)",
                        color: "var(--primary)",
                        backgroundColor: "transparent",
                      }}
                    >
                      Send same request again
                    </button>
                    <button
                      type="button"
                      onClick={handleReset}
                      className="rounded-md px-3.5 py-1.5 text-xs font-semibold cursor-pointer"
                      style={{
                        backgroundColor: "var(--primary)",
                        color: "var(--primary-ink)",
                      }}
                    >
                      New transfer
                    </button>
                  </div>

                  <p
                    className="mt-3 mb-0 text-[11px]"
                    style={{ color: "var(--ink-3)" }}
                  >
                    &ldquo;Send same request again&rdquo; replays the request
                    with the same Idempotency-Key, like a client retry after a
                    timeout.
                  </p>
                </section>
              </div>
            )}
          </div>

          {step === "result" && replayMessage && (
            <div
              role="status"
              className="flex items-center gap-2.5 rounded-[10px] border p-3.5 text-xs font-semibold"
              style={{
                backgroundColor:
                  "color-mix(in srgb, var(--warn) 15%, var(--surface))",
                borderColor: "var(--warn)",
                color: "var(--warn)",
              }}
            >
              <span className="text-sm">⚠️</span>
              <span>{replayMessage}</span>
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default SendMoneyPage;
