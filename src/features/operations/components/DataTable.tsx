import { useMemo, useState } from "react";
import type { ReactNode } from "react";

export interface DataTableColumn<T> {
  key: string;
  label: string;
  numeric?: boolean;
  nosort?: boolean;
  sortValue?: (row: T) => string | number | null | undefined;
  render?: (row: T) => ReactNode;
}

interface DataTableProps<T extends { id: string }> {
  columns: DataTableColumn<T>[];
  rows: T[];
  paged?: boolean;
  defaultPageSize?: number;
  defaultSortKey?: string | null;
  defaultSortAsc?: boolean;
  selectedRowId?: string | null;
  onRowClick?: (row: T) => void;
  totalsRow?: ReactNode;
  emptyText?: string;
  compact?: boolean;
}

export function DataTable<T extends { id: string }>({
  columns,
  rows,
  paged = false,
  defaultPageSize = 10,
  defaultSortKey = null,
  defaultSortAsc = true,
  selectedRowId = null,
  onRowClick,
  totalsRow,
  emptyText = "Nothing to show.",
  compact = false,
}: DataTableProps<T>) {
  const [sortKey, setSortKey] = useState<string | null>(defaultSortKey);
  const [sortAsc, setSortAsc] = useState<boolean>(defaultSortAsc);
  const [pageSize, setPageSize] = useState<number>(defaultPageSize);
  const [page, setPage] = useState<number>(0);

  const sortedRows = useMemo(() => {
    if (!sortKey) return rows;
    const col = columns.find((c) => c.key === sortKey);
    const dir = sortAsc ? 1 : -1;
    return [...rows].sort((a, b) => {
      const valA = col?.sortValue
        ? col.sortValue(a)
        : (a as Record<string, unknown>)[sortKey];
      const valB = col?.sortValue
        ? col.sortValue(b)
        : (b as Record<string, unknown>)[sortKey];
      if (valA === valB) return 0;
      if (valA == null || valA === "") return 1;
      if (valB == null || valB === "") return -1;
      return (valA < valB ? -1 : 1) * dir;
    });
  }, [rows, columns, sortKey, sortAsc]);

  const effectivePp = paged ? pageSize : Math.max(sortedRows.length, 1);
  const totalPages = Math.max(1, Math.ceil(sortedRows.length / effectivePp));
  const safePage = page >= totalPages ? totalPages - 1 : page;

  const visibleRows = paged
    ? sortedRows.slice(safePage * effectivePp, safePage * effectivePp + effectivePp)
    : sortedRows;

  const handleSort = (col: DataTableColumn<T>) => {
    if (col.nosort) return;
    if (sortKey === col.key) {
      setSortAsc((prev) => !prev);
    } else {
      setSortKey(col.key);
      setSortAsc(true);
    }
  };

  return (
    <div
      className="ops-tw"
      style={{
        width: "100%",
        overflowX: "auto",
        border: "1px solid #e8edf3",
        borderRadius: "10px",
        background: "#ffffff",
      }}
    >
      <table
        className={compact ? "ops-jt" : undefined}
        style={{
          width: "100%",
          borderCollapse: "separate",
          borderSpacing: 0,
          fontSize: "13px",
        }}
      >
        <thead>
          <tr>
            {columns.map((col) => (
              <th
                key={col.key}
                scope="col"
                className={col.numeric ? "num" : undefined}
                data-sortable={!col.nosort ? "true" : undefined}
                tabIndex={!col.nosort ? 0 : undefined}
                onClick={() => handleSort(col)}
                onKeyDown={(e) => {
                  if (!col.nosort && (e.key === "Enter" || e.key === " ")) {
                    e.preventDefault();
                    handleSort(col);
                  }
                }}
                style={{
                  padding: "14px 16px",
                  background: "#f8fafc",
                  color: "#64748b",
                  fontSize: "11px",
                  fontWeight: 700,
                  textTransform: "uppercase",
                  letterSpacing: "0.5px",
                  textAlign: col.numeric ? "right" : "left",
                  whiteSpace: "nowrap",
                  borderBottom: "1px solid #e8edf3",
                  cursor: col.nosort ? "default" : "pointer",
                  userSelect: "none",
                }}
              >
                {col.label}
                {sortKey === col.key ? (
                  <span style={{ color: "#2563eb", marginLeft: "5px" }}>
                    {sortAsc ? "▲" : "▼"}
                  </span>
                ) : !col.nosort ? (
                  <span style={{ color: "#cbd5e1", marginLeft: "5px" }}>
                    ↕
                  </span>
                ) : ""}
              </th>
            ))}
          </tr>
        </thead>

        <tbody>
          {visibleRows.length > 0 ? (
            visibleRows.map((row) => {
              const isSelected = selectedRowId === row.id;

              return (
                <tr
                  key={row.id}
                  className={[
                    onRowClick ? "click" : "",
                    isSelected ? "sel" : "",
                  ]
                    .filter(Boolean)
                    .join(" ")}
                  tabIndex={onRowClick ? 0 : undefined}
                  onClick={(e) => {
                    if (!onRowClick) return;
                    const target = e.target as HTMLElement;
                    if (
                      target.closest(
                        "select,button,a,input,textarea,label"
                      )
                    ) {
                      return;
                    }
                    onRowClick(row);
                  }}
                  onKeyDown={(e) => {
                    if (
                      onRowClick &&
                      (e.key === "Enter" || e.key === " ")
                    ) {
                      e.preventDefault();
                      onRowClick(row);
                    }
                  }}
                  style={{
                    background: isSelected ? "#eff6ff" : "#ffffff",
                    cursor: onRowClick ? "pointer" : "default",
                    transition: "background 0.15s ease",
                    outline: "none",
                  }}
                >
                  {columns.map((col) => {
                    const raw = (row as Record<string, unknown>)[col.key];

                    return (
                      <td
                        key={col.key}
                        className={col.numeric ? "num" : undefined}
                        style={{
                          padding: "14px 16px",
                          color: "#334155",
                          fontSize: "13px",
                          textAlign: col.numeric ? "right" : "left",
                          borderBottom: "1px solid #f0f2f5",
                          whiteSpace: "nowrap",
                          borderLeft:
                            isSelected && col === columns[0]
                              ? "3px solid #2563eb"
                              : "3px solid transparent",
                        }}
                      >
                        {col.render
                          ? col.render(row)
                          : raw == null || raw === ""
                            ? "—"
                            : String(raw)}
                      </td>
                    );
                  })}
                </tr>
              );
            })
          ) : (
            <tr>
              <td
                className="empty"
                colSpan={columns.length}
                style={{
                  padding: "40px 16px",
                  textAlign: "center",
                  color: "#94a3b8",
                  fontSize: "13px",
                }}
              >
                {emptyText}
              </td>
            </tr>
          )}
          {totalsRow}
        </tbody>
      </table>

      {paged && (
        <div
          className="ops-pg"
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "flex-end",
            flexWrap: "wrap",
            gap: "12px",
            padding: "14px 16px",
            background: "#ffffff",
            borderTop: "1px solid #e8edf3",
            fontSize: "12px",
            color: "#64748b",
          }}
        >
          <span>Rows per page</span>

          <select
            aria-label="Rows per page"
            value={pageSize}
            onChange={(e) => {
              setPageSize(Number(e.target.value));
              setPage(0);
            }}
            style={{
              padding: "6px 10px",
              border: "1px solid #dce3eb",
              borderRadius: "6px",
              background: "#ffffff",
              color: "#334155",
              fontSize: "12px",
              outline: "none",
            }}
          >
            {[10, 25, 50].map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>

          <span style={{ fontWeight: 500, color: "#475569" }}>
            {sortedRows.length ? safePage * effectivePp + 1 : 0}–
            {Math.min(sortedRows.length, safePage * effectivePp + effectivePp)}{" "}
            of {sortedRows.length}
          </span>

          <button
            type="button"
            disabled={safePage === 0}
            aria-label="Previous page"
            onClick={() => setPage((p) => Math.max(0, p - 1))}
            style={{
              width: "30px",
              height: "30px",
              border: "1px solid #e2e8f0",
              borderRadius: "6px",
              background: "#ffffff",
              color: "#334155",
              fontSize: "19px",
              cursor: safePage === 0 ? "not-allowed" : "pointer",
              opacity: safePage === 0 ? 0.4 : 1,
            }}
          >
            ‹
          </button>

          <button
            type="button"
            disabled={safePage + 1 >= totalPages}
            aria-label="Next page"
            onClick={() => setPage((p) => p + 1)}
            style={{
              width: "30px",
              height: "30px",
              border: "1px solid #e2e8f0",
              borderRadius: "6px",
              background: "#ffffff",
              color: "#334155",
              fontSize: "19px",
              cursor:
                safePage + 1 >= totalPages ? "not-allowed" : "pointer",
              opacity: safePage + 1 >= totalPages ? 0.4 : 1,
            }}
          >
            ›
          </button>
        </div>
      )}
    </div>
  );
}

export default DataTable;
