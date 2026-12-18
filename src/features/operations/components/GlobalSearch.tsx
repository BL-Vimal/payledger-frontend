import { useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { ROUTES } from "../../../app/router/routes";
import type { OpsTxnRow } from "../components/opsTxnColumns";
import { useOperations } from "../context/OperationsContext";
import { OPS_TRANSACTIONS_QUERY_KEYS } from "../hooks/useOpsTransactions";
import { inr } from "../utils/formatters";

export function GlobalSearch() {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { openTxnModal, setTxnFilters } = useOperations();

  // Read only cached transactions loaded by OpsTransactionsPage (do not fetch here)
  const cachedLists = queryClient.getQueriesData<OpsTxnRow[]>({
    queryKey: OPS_TRANSACTIONS_QUERY_KEYS.all,
  });
  const allTransactions: OpsTxnRow[] = cachedLists[0]?.[1] ?? [];

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener("click", onDocClick);
    return () => document.removeEventListener("click", onDocClick);
  }, []);

  const q = query.trim().toLowerCase();
  const matchedTxns =
    q.length >= 2
      ? allTransactions
          .filter((t) =>
            `${t.id} ${t.journal || ""} ${t.from} ${t.to} ${t.type}`
              .toLowerCase()
              .includes(q)
          )
          .slice(0, 6)
      : [];

  const selectFirst = () => {
    if (matchedTxns.length > 0) {
      setOpen(false);
      setQuery("");
      openTxnModal(matchedTxns[0].id);
    } else if (q.length >= 2) {
      setOpen(false);
      setTxnFilters({ q: query.trim(), type: "", status: "" });
      navigate(ROUTES.OPERATIONS.TRANSACTIONS);
    }
  };

  return (
    <div ref={containerRef} className="relative flex-1 sm:flex-initial">
      <svg
        width="15"
        height="15"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2"
        style={{ color: "var(--ink-3)" }}
      >
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-3.5-3.5" />
      </svg>
      <input
        type="search"
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setOpen(e.target.value.trim().length >= 2);
        }}
        onFocus={() => {
          if (query.trim().length >= 2) setOpen(true);
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            selectFirst();
          }
          if (e.key === "Escape") {
            setOpen(false);
          }
        }}
        placeholder="Search transactions"
        autoComplete="off"
        aria-label="Search transactions by id, journal id, or party"
        className="min-h-[36px] w-full rounded-md border py-1.5 pr-2.5 pl-8 text-[14px] sm:w-[250px]"
        style={{
          borderColor: "var(--line-2)",
          backgroundColor: "var(--surface)",
          color: "var(--ink)",
        }}
      />

      {open && q.length >= 2 && (
        <div
          className="absolute top-[calc(100%+4px)] left-0 z-40 max-h-[340px] w-max min-w-full max-w-[380px] overflow-auto rounded-lg border p-1"
          style={{
            backgroundColor: "var(--surface)",
            borderColor: "var(--line)",
            boxShadow: "var(--shadow)",
          }}
        >
          {matchedTxns.length > 0 ? (
            matchedTxns.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  setOpen(false);
                  setQuery("");
                  openTxnModal(t.id);
                }}
                className="flex w-full cursor-pointer justify-between gap-3.5 rounded-md border-0 bg-transparent px-2.5 py-2 text-left hover:bg-[var(--primary-soft)] focus:bg-[var(--primary-soft)]"
              >
                <span>
                  {t.type} · {inr(t.amount)}
                  <span
                    className="block text-[11.5px]"
                    style={{ color: "var(--ink-3)" }}
                  >
                    {t.from} → {t.to}
                  </span>
                </span>
                <span
                  className="text-[12.5px]"
                  style={{
                    fontFamily: "var(--f-mono)",
                    color: "var(--ink-2)",
                  }}
                >
                  {t.id}
                </span>
              </button>
            ))
          ) : (
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                setTxnFilters({ q: query.trim(), type: "", status: "" });
                navigate(ROUTES.OPERATIONS.TRANSACTIONS);
              }}
              className="m-1 block w-[calc(100%-8px)] cursor-pointer rounded-md border-0 bg-transparent px-2.5 py-2 text-left hover:bg-[var(--primary-soft)]"
              style={{ color: "var(--ink-2)" }}
            >
              Search &ldquo;{query.trim()}&rdquo; in Transactions →
            </button>
          )}
        </div>
      )}
    </div>
  );
}

export default GlobalSearch;
