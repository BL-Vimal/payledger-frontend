import { useState } from "react";
import { Link } from "react-router-dom";
import { ROUTES } from "../../../app/router/routes";
import Loader from "../../../shared/components/Loader/Loader";
import { addMoneyToWallet } from "../api/wallet.api";
import { useWallet } from "../hooks/useWallet";
import { formatInr, formatInrWhole } from "../types/wallet.types";

type TopupStep = "form" | "checkout" | "wait" | "success" | "failed";

function generateId(prefix: string): string {
  const rand = Math.floor(1000000000 + Math.random() * 9000000000);
  return `${prefix}_PL${rand}`;
}

function AddMoneyPage() {
  const { wallet, isLoading, isError, refreshWallet } = useWallet();

  const [step, setStep] = useState<TopupStep>("form");
  const [amountInput, setAmountInput] = useState<string>("1000");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Transaction details generated during flow
  const [orderId, setOrderId] = useState<string>("");
  const [paymentId, setPaymentId] = useState<string>("");
  const [eventId, setEventId] = useState<string>("");
  const [confirmedPaise, setConfirmedPaise] = useState<number>(0);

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

  const { limits, ledgerBalancePaise } = wallet;
  const remainingMonthlyLoad = Math.max(
    0,
    limits.monthlyLoadLimitPaise - limits.monthlyLoadedPaise
  );
  const remainingCap = Math.max(0, limits.balanceCapPaise - ledgerBalancePaise);

  const handleChipClick = (amount: number) => {
    setAmountInput(String(amount));
    setErrorMsg(null);
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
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
          limits.balanceCapPaise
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

  const handleReset = () => {
    setStep("form");
    setAmountInput("1000");
    setErrorMsg(null);
  };

  return (
    <div className="space-y-5">
      {/* Step 1: Form */}
      {step === "form" && (
        <>
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h2 className="m-0 text-xl font-bold tracking-tight">Add money</h2>
              <p className="mt-1 mb-0 text-xs" style={{ color: "var(--ink-2)" }}>
                Added this month {formatInrWhole(limits.monthlyLoadedPaise)} of{" "}
                {formatInrWhole(limits.monthlyLoadLimitPaise)} · balance cap{" "}
                {formatInrWhole(limits.balanceCapPaise)}
              </p>
            </div>
          </div>

          <section
            aria-label="Add money form"
            className="max-w-[560px] rounded-[10px] border p-5"
            style={{
              backgroundColor: "var(--surface)",
              borderColor: "var(--line)",
            }}
          >
            <form onSubmit={handleFormSubmit} className="flex flex-col gap-4">
              <label className="flex flex-col gap-1.5 text-sm font-semibold">
                <span>Amount (₹)</span>
                <div className="relative">
                  <span
                    className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-lg font-bold"
                    style={{ color: "var(--ink-2)" }}
                  >
                    ₹
                  </span>
                  <input
                    type="number"
                    min="100"
                    step="1"
                    inputMode="numeric"
                    value={amountInput}
                    onChange={(e) => {
                      setAmountInput(e.target.value);
                      setErrorMsg(null);
                    }}
                    placeholder="0"
                    required
                    className="w-full rounded-md border py-2.5 pr-3 pl-8 text-xl font-bold tabular-nums"
                    style={{
                      borderColor: "var(--line-2)",
                      backgroundColor: "var(--surface-2)",
                      color: "var(--ink)",
                    }}
                  />
                </div>
              </label>

              {errorMsg && (
                <div
                  role="alert"
                  className="rounded-md border p-2.5 text-xs font-semibold"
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

              <div className="flex flex-wrap gap-2">
                {[500, 1000, 2000, 5000].map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => handleChipClick(chip)}
                    className="rounded-md border px-3 py-1.5 text-xs font-semibold cursor-pointer transition hover:bg-[var(--primary-soft)]"
                    style={{
                      borderColor: "var(--line-2)",
                      backgroundColor: "var(--surface-2)",
                      color: "var(--ink)",
                    }}
                  >
                    ₹{chip.toLocaleString("en-IN")}
                  </button>
                ))}
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  className="rounded-md px-5 py-2.5 text-[13px] font-semibold cursor-pointer transition"
                  style={{
                    backgroundColor: "var(--primary)",
                    color: "var(--primary-ink)",
                  }}
                >
                  Proceed to pay
                </button>
              </div>
            </form>

            <p className="mt-4 mb-0 text-xs" style={{ color: "var(--ink-3)" }}>
              Payments run in Razorpay test mode. No real money moves.
            </p>
          </section>
        </>
      )}

      {/* Step 2: Checkout Simulation */}
      {step === "checkout" && (
        <>
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h2 className="m-0 text-xl font-bold tracking-tight">
                Pay with Razorpay
              </h2>
              <p
                className="mt-1 mb-0 text-xs tabular-nums"
                style={{ fontFamily: "var(--f-mono)", color: "var(--ink-2)" }}
              >
                {orderId} · payment intent created
              </p>
            </div>
          </div>

          <section
            aria-label="Razorpay Checkout"
            className="max-w-[560px] rounded-[10px] border p-5"
            style={{
              backgroundColor: "var(--surface)",
              borderColor: "var(--line)",
            }}
          >
            <div className="flex items-center justify-between">
              <span className="font-bold">Razorpay Checkout</span>
              <span
                className="rounded-xl px-2 py-0.5 text-[11px] font-bold"
                style={{
                  backgroundColor:
                    "color-mix(in srgb, var(--warn) 15%, transparent)",
                  color: "var(--warn)",
                }}
              >
                TEST MODE
              </span>
            </div>

            <div className="my-3 text-3xl font-bold tracking-tight tabular-nums">
              {formatInr(confirmedPaise)}
            </div>

            <p className="mb-4 text-xs" style={{ color: "var(--ink-2)" }}>
              PayLedger wallet top-up for <b>{wallet.ownerName}</b>
            </p>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => handleSimulatePayment(true)}
                className="rounded-md px-4 py-2 text-xs font-semibold cursor-pointer"
                style={{
                  backgroundColor: "var(--primary)",
                  color: "var(--primary-ink)",
                }}
              >
                Pay with test card (success)
              </button>

              <button
                type="button"
                onClick={() => handleSimulatePayment(false)}
                className="rounded-md border px-4 py-2 text-xs font-semibold cursor-pointer"
                style={{
                  borderColor: "var(--bad)",
                  color: "var(--bad)",
                  backgroundColor: "transparent",
                }}
              >
                Simulate payment failure
              </button>

              <button
                type="button"
                onClick={handleReset}
                className="rounded-md border px-3 py-2 text-xs font-semibold cursor-pointer"
                style={{
                  borderColor: "var(--line-2)",
                  color: "var(--ink-2)",
                  backgroundColor: "transparent",
                }}
              >
                Cancel
              </button>
            </div>
          </section>
        </>
      )}

      {/* Step 3: Waiting / Processing */}
      {step === "wait" && (
        <>
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h2 className="m-0 text-xl font-bold tracking-tight">
                Waiting for confirmation
              </h2>
              <p className="mt-1 mb-0 text-xs" style={{ color: "var(--ink-2)" }}>
                The gateway has captured the payment. Waiting for its signed
                webhook.
              </p>
            </div>
          </div>

          <section
            className="max-w-[560px] rounded-[10px] border p-5"
            style={{
              backgroundColor: "var(--surface)",
              borderColor: "var(--line)",
            }}
          >
            <ol className="m-0 flex list-none flex-col gap-3 p-0">
              <li className="flex items-start gap-3">
                <span
                  className="grid h-6 w-6 place-items-center rounded-full text-xs font-bold"
                  style={{ backgroundColor: "var(--ok)", color: "#fff" }}
                >
                  ✓
                </span>
                <div>
                  <b className="text-sm font-semibold">Payment intent created</b>
                  <div
                    className="text-xs"
                    style={{
                      fontFamily: "var(--f-mono)",
                      color: "var(--ink-2)",
                    }}
                  >
                    {orderId}
                  </div>
                </div>
              </li>

              <li className="flex items-start gap-3">
                <span
                  className="grid h-6 w-6 place-items-center rounded-full text-xs font-bold"
                  style={{ backgroundColor: "var(--ok)", color: "#fff" }}
                >
                  ✓
                </span>
                <div>
                  <b className="text-sm font-semibold">
                    Gateway captured payment
                  </b>
                  <div
                    className="text-xs"
                    style={{
                      fontFamily: "var(--f-mono)",
                      color: "var(--ink-2)",
                    }}
                  >
                    {paymentId}
                  </div>
                </div>
              </li>

              <li className="flex items-start gap-3">
                <span
                  className="grid h-6 w-6 animate-pulse place-items-center rounded-full text-xs font-bold"
                  style={{
                    backgroundColor: "var(--primary-soft)",
                    color: "var(--primary)",
                    border: "2px solid var(--primary)",
                  }}
                >
                  ⚡
                </span>
                <div>
                  <b className="text-sm font-semibold">Webhook verified</b>
                  <div className="text-xs" style={{ color: "var(--ink-2)" }}>
                    Listening on /webhooks/razorpay
                  </div>
                </div>
              </li>

              <li className="flex items-start gap-3 opacity-40">
                <span
                  className="grid h-6 w-6 place-items-center rounded-full border text-xs"
                  style={{ borderColor: "var(--line-2)" }}
                >
                  ○
                </span>
                <div>
                  <b className="text-sm font-semibold">Wallet credited</b>
                </div>
              </li>
            </ol>
          </section>
        </>
      )}

      {/* Step 4: Success */}
      {step === "success" && (
        <>
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h2 className="m-0 text-xl font-bold tracking-tight">
                Money added
              </h2>
              <p
                className="mt-1 mb-0 text-xs font-semibold"
                style={{ color: "var(--ok)" }}
              >
                +{formatInr(confirmedPaise)} added · Total available balance:{" "}
                {formatInr(wallet.availableBalancePaise)}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
            {/* Left Card: What happened */}
            <section
              className="rounded-[10px] border p-4"
              style={{
                backgroundColor: "var(--surface)",
                borderColor: "var(--line)",
              }}
            >
              <h3 className="m-0 mb-3 text-[15px] font-semibold">
                What happened
              </h3>
              <ol className="m-0 flex list-none flex-col gap-3 p-0">
                <li className="flex items-start gap-2.5">
                  <span
                    className="grid h-5 w-5 place-items-center rounded-full text-xs font-bold"
                    style={{ backgroundColor: "var(--ok)", color: "#fff" }}
                  >
                    ✓
                  </span>
                  <div>
                    <b className="text-xs font-semibold">
                      Payment intent created
                    </b>
                    <div
                      className="text-[11px]"
                      style={{
                        fontFamily: "var(--f-mono)",
                        color: "var(--ink-2)",
                      }}
                    >
                      {orderId}
                    </div>
                  </div>
                </li>

                <li className="flex items-start gap-2.5">
                  <span
                    className="grid h-5 w-5 place-items-center rounded-full text-xs font-bold"
                    style={{ backgroundColor: "var(--ok)", color: "#fff" }}
                  >
                    ✓
                  </span>
                  <div>
                    <b className="text-xs font-semibold">
                      Gateway captured payment
                    </b>
                    <div
                      className="text-[11px]"
                      style={{
                        fontFamily: "var(--f-mono)",
                        color: "var(--ink-2)",
                      }}
                    >
                      {paymentId}
                    </div>
                  </div>
                </li>

                <li className="flex items-start gap-2.5">
                  <span
                    className="grid h-5 w-5 place-items-center rounded-full text-xs font-bold"
                    style={{ backgroundColor: "var(--ok)", color: "#fff" }}
                  >
                    ✓
                  </span>
                  <div>
                    <b className="text-xs font-semibold">Webhook verified</b>
                    <div
                      className="text-[11px]"
                      style={{
                        fontFamily: "var(--f-mono)",
                        color: "var(--ink-2)",
                      }}
                    >
                      {eventId}, signature OK
                    </div>
                  </div>
                </li>

                <li className="flex items-start gap-2.5">
                  <span
                    className="grid h-5 w-5 place-items-center rounded-full text-xs font-bold"
                    style={{ backgroundColor: "var(--ok)", color: "#fff" }}
                  >
                    ✓
                  </span>
                  <div>
                    <b className="text-xs font-semibold">Wallet credited</b>
                    <div className="text-[11px]" style={{ color: "var(--ok)" }}>
                      +{formatInr(confirmedPaise)} (Total: {formatInr(wallet.availableBalancePaise)})
                    </div>
                  </div>
                </li>
              </ol>
            </section>

            {/* Right Card: Journal & Webhook */}
            <section
              className="rounded-[10px] border p-4"
              style={{
                backgroundColor: "var(--surface)",
                borderColor: "var(--line)",
              }}
            >
              <h3 className="m-0 mb-3 text-[15px] font-semibold">
                Journal and webhook
              </h3>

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
                    <tr
                      className="border-t"
                      style={{ borderColor: "var(--line)" }}
                    >
                      <td className="px-2.5 py-1.5">
                        <div>Gateway clearing</div>
                        <div
                          className="text-[11px]"
                          style={{
                            fontFamily: "var(--f-mono)",
                            color: "var(--ink-2)",
                          }}
                        >
                          AC10001 · GATEWAY_CLEARING
                        </div>
                      </td>
                      <td className="px-2.5 py-1.5 text-right tabular-nums">
                        {formatInr(confirmedPaise)}
                      </td>
                      <td className="px-2.5 py-1.5 text-right">—</td>
                    </tr>
                    <tr
                      className="border-t"
                      style={{ borderColor: "var(--line)" }}
                    >
                      <td className="px-2.5 py-1.5">
                        <div>{wallet.ownerName}</div>
                        <div
                          className="text-[11px]"
                          style={{
                            fontFamily: "var(--f-mono)",
                            color: "var(--ink-2)",
                          }}
                        >
                          {wallet.walletId} · USER_WALLET
                        </div>
                      </td>
                      <td className="px-2.5 py-1.5 text-right">—</td>
                      <td className="px-2.5 py-1.5 text-right tabular-nums">
                        {formatInr(confirmedPaise)}
                      </td>
                    </tr>
                    <tr
                      className="border-t-2 font-bold"
                      style={{ borderColor: "var(--line-2)" }}
                    >
                      <td className="px-2.5 py-1.5">
                        Total{" "}
                        <span style={{ color: "var(--ok)" }}>· balanced</span>
                      </td>
                      <td className="px-2.5 py-1.5 text-right tabular-nums">
                        {formatInr(confirmedPaise)}
                      </td>
                      <td className="px-2.5 py-1.5 text-right tabular-nums">
                        {formatInr(confirmedPaise)}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <div
                className="mt-3 overflow-x-auto rounded-lg border"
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
                        Webhook event
                      </th>
                      <th className="px-2.5 py-1.5 text-left font-semibold uppercase">
                        Signature
                      </th>
                      <th className="px-2.5 py-1.5 text-right font-semibold uppercase">
                        Duplicates
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr
                      className="border-t"
                      style={{ borderColor: "var(--line)" }}
                    >
                      <td
                        className="px-2.5 py-1.5"
                        style={{ fontFamily: "var(--f-mono)" }}
                      >
                        {eventId}
                      </td>
                      <td
                        className="px-2.5 py-1.5 font-semibold"
                        style={{ color: "var(--ok)" }}
                      >
                        Verified
                      </td>
                      <td className="px-2.5 py-1.5 text-right tabular-nums">
                        0
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleReset}
                  className="rounded-md border px-3 py-1.5 text-xs font-semibold cursor-pointer"
                  style={{
                    borderColor: "var(--primary)",
                    color: "var(--primary)",
                    backgroundColor: "transparent",
                  }}
                >
                  Add more
                </button>
                <Link
                  to={ROUTES.CUSTOMER.WALLET}
                  className="rounded-md px-3 py-1.5 text-xs font-semibold no-underline"
                  style={{
                    backgroundColor: "var(--primary)",
                    color: "var(--primary-ink)",
                  }}
                >
                  Replay this webhook
                </Link>
              </div>

              <p
                className="mt-3 mb-0 text-[11px]"
                style={{ color: "var(--ink-3)" }}
              >
                Gateways can send the same webhook more than once; the event id
                makes processing safe (idempotent).
              </p>
            </section>
          </div>
        </>
      )}

      {/* Step 5: Failed */}
      {step === "failed" && (
        <>
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h2 className="m-0 text-xl font-bold tracking-tight">
                Payment failed
              </h2>
              <p className="mt-1 mb-0 text-xs" style={{ color: "var(--bad)" }}>
                The gateway declined the test payment
              </p>
            </div>
          </div>

          <section
            aria-label="Payment failed"
            className="max-w-[560px] rounded-[10px] border p-5"
            style={{
              backgroundColor: "var(--surface)",
              borderColor: "var(--line)",
            }}
          >
            <div
              className="rounded-md border p-3 text-xs font-semibold"
              style={{
                backgroundColor:
                  "color-mix(in srgb, var(--bad) 10%, var(--surface))",
                borderColor: "var(--bad)",
                color: "var(--bad)",
              }}
            >
              No money moved and nothing was posted to the ledger.
            </div>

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
                Try again
              </button>
            </div>
          </section>
        </>
      )}
    </div>
  );
}

export default AddMoneyPage;
