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
    <div className="ops-tw">
      <table className={compact ? "ops-jt" : undefined}>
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
              >
                {col.label}
                {sortKey === col.key ? (sortAsc ? " ▲" : " ▼") : ""}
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
                >
                  {columns.map((col) => {
                    const raw = (row as Record<string, unknown>)[col.key];
                    return (
                      <td
                        key={col.key}
                        className={col.numeric ? "num" : undefined}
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
              <td className="empty" colSpan={columns.length}>
                {emptyText}
              </td>
            </tr>
          )}
          {totalsRow}
        </tbody>
      </table>

      {paged && (
        <div className="ops-pg">
          Rows per page{" "}
          <select
            aria-label="Rows per page"
            value={pageSize}
            onChange={(e) => {
              setPageSize(Number(e.target.value));
              setPage(0);
            }}
          >
            {[10, 25, 50].map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
          <span>
            {sortedRows.length ? safePage * effectivePp + 1 : 0}–
            {Math.min(sortedRows.length, safePage * effectivePp + effectivePp)}{" "}
            of {sortedRows.length}
          </span>
          <button
            type="button"
            disabled={safePage === 0}
            aria-label="Previous page"
            onClick={() => setPage((p) => Math.max(0, p - 1))}
          >
            ‹
          </button>
          <button
            type="button"
            disabled={safePage + 1 >= totalPages}
            aria-label="Next page"
            onClick={() => setPage((p) => p + 1)}
          >
            ›
          </button>
        </div>
      )}
    </div>
  );
}

export default DataTable;
