import {
  formatWalletTimestamp,
  TRANSACTION_TYPE_LABELS,
  type StatementEntry,
  type StatementSummaryTotals,
  type WalletTransaction,
} from "../types/wallet.types";

function formatPlainInrForExport(paise: number): string {
  const isNeg = paise < 0;
  const abs = Math.abs(Math.trunc(paise));
  const rupees = Math.floor(abs / 100);
  const rem = String(abs % 100).padStart(2, "0");
  return `${isNeg ? "-" : ""}INR ${rupees.toLocaleString("en-IN")}.${rem}`;
}

function getExportCounterpartyName(tx: WalletTransaction): string {
  if (
    tx.type === "TOPUP" &&
    tx.counterpartyName.trim().toLowerCase().startsWith("razorpay")
  ) {
    return "Added from bank (test mode)";
  }
  return tx.counterpartyName;
}

function escapeCsvCell(val: string): string {
  if (val.includes(",") || val.includes('"') || val.includes("\n")) {
    return `"${val.replace(/"/g, '""')}"`;
  }
  return val;
}

export function buildStatementCsvContent({
  ownerName,
  walletId,
  fromDate,
  toDate,
  totals,
  entries,
}: {
  ownerName: string;
  walletId: string;
  fromDate: string;
  toDate: string;
  totals: StatementSummaryTotals;
  entries: StatementEntry[];
}): string {
  const lines: string[] = [
    ["PayLedger Account Statement", `${ownerName} (${walletId})`].map(escapeCsvCell).join(","),
    ["Period", `${fromDate} to ${toDate}`].map(escapeCsvCell).join(","),
    ["Opening Balance", formatPlainInrForExport(totals.openingBalancePaise)].map(escapeCsvCell).join(","),
    ["Total Credits (Money In)", formatPlainInrForExport(totals.totalCreditsPaise)].map(escapeCsvCell).join(","),
    ["Total Debits (Money Out)", formatPlainInrForExport(totals.totalDebitsPaise)].map(escapeCsvCell).join(","),
    ["Closing Balance", formatPlainInrForExport(totals.closingBalancePaise)].map(escapeCsvCell).join(","),
    "",
    [
      "Posted At",
      "Transaction ID",
      "Type",
      "Direction",
      "Counterparty",
      "Memo",
      "Journal ID",
      "Amount",
      "Running Balance",
    ].join(","),
  ];

  for (const { transaction: tx, runningBalancePaise } of entries) {
    const signedAmt =
      tx.direction === "CREDIT"
        ? `+${formatPlainInrForExport(tx.amountPaise)}`
        : `-${formatPlainInrForExport(tx.amountPaise)}`;
    lines.push(
      [
        formatWalletTimestamp(tx.createdAt),
        tx.id,
        TRANSACTION_TYPE_LABELS[tx.type],
        tx.direction,
        getExportCounterpartyName(tx),
        tx.note ?? "",
        tx.journalId ?? tx.journal?.id ?? "",
        signedAmt,
        formatPlainInrForExport(runningBalancePaise),
      ]
        .map(escapeCsvCell)
        .join(",")
    );
  }

  return lines.join("\r\n");
}

function escapePdfText(text: string): string {
  return text
    .replace(/[^\x20-\x7E]/g, " ")
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)");
}

function padRight(text: string, width: number): string {
  const clean = text.slice(0, width);
  return clean + " ".repeat(Math.max(0, width - clean.length));
}

/**
 * Builds a valid single/multi-page PDF-1.4 document natively in browser memory
 * without requiring third-party PDF packages.
 */
export function buildStatementPdfBlob({
  ownerName,
  walletId,
  fromDate,
  toDate,
  totals,
  entries,
}: {
  ownerName: string;
  walletId: string;
  fromDate: string;
  toDate: string;
  totals: StatementSummaryTotals;
  entries: StatementEntry[];
}): Blob {
  const headerLines: string[] = [
    "PAYLEDGER ACCOUNT STATEMENT",
    `Account Holder: ${ownerName}   Wallet ID: ${walletId} (INR)`,
    `Statement Period: ${fromDate} to ${toDate}`,
    "--------------------------------------------------------------------------------------",
    `Opening Balance : ${padRight(formatPlainInrForExport(totals.openingBalancePaise), 18)}  Total Credits : +${formatPlainInrForExport(totals.totalCreditsPaise)}`,
    `Total Debits    : ${padRight(formatPlainInrForExport(totals.totalDebitsPaise), 18)}  Closing Bal   :  ${formatPlainInrForExport(totals.closingBalancePaise)}`,
    "--------------------------------------------------------------------------------------",
    `${padRight("POSTED AT", 15)} ${padRight("TYPE", 9)} ${padRight("COUNTERPARTY", 24)} ${padRight("JOURNAL", 10)} ${padRight("AMOUNT", 13)} RUNNING BAL`,
    "--------------------------------------------------------------------------------------",
  ];

  const entryLines: string[] =
    entries.length === 0
      ? ["No ledger postings in this selected date range."]
      : entries.map(({ transaction: tx, runningBalancePaise }) => {
          const posted = padRight(formatWalletTimestamp(tx.createdAt), 15);
          const type = padRight(TRANSACTION_TYPE_LABELS[tx.type], 9);
          const party = padRight(getExportCounterpartyName(tx), 24);
          const journal = padRight(tx.journalId ?? tx.journal?.id ?? "-", 10);
          const amt = padRight(
            `${tx.direction === "CREDIT" ? "+" : "-"}${formatPlainInrForExport(tx.amountPaise)}`,
            13
          );
          const run = formatPlainInrForExport(runningBalancePaise);
          return `${posted} ${type} ${party} ${journal} ${amt} ${run}`;
        });

  const allLines = [...headerLines, ...entryLines];
  const linesPerPage = 44;
  const pageChunks: string[][] = [];
  for (let i = 0; i < allLines.length; i += linesPerPage) {
    pageChunks.push(allLines.slice(i, i + linesPerPage));
  }

  const objects: string[] = [];
  const pageCount = pageChunks.length;
  const fontObjId = 3 + pageCount * 2;

  objects.push("1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj");

  const kids = Array.from({ length: pageCount }, (_, i) => `${3 + i * 2} 0 R`).join(" ");
  objects.push(`2 0 obj\n<< /Type /Pages /Kids [${kids}] /Count ${pageCount} >>\nendobj`);

  for (let i = 0; i < pageCount; i += 1) {
    const pageObjId = 3 + i * 2;
    const contentObjId = pageObjId + 1;
    const chunk = pageChunks[i];

    const textOps = chunk
      .map((line, lineIdx) => {
        const y = 760 - lineIdx * 16;
        return `1 0 0 1 36 ${y} Tm (${escapePdfText(line)}) Tj`;
      })
      .join("\n");

    const streamContent = `BT\n/F1 8.5 Tf\n${textOps}\nET`;
    objects.push(
      `${pageObjId} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 ${fontObjId} 0 R >> >> /Contents ${contentObjId} 0 R >>\nendobj`
    );
    objects.push(
      `${contentObjId} 0 obj\n<< /Length ${streamContent.length} >>\nstream\n${streamContent}\nendstream\nendobj`
    );
  }

  objects.push(
    `${fontObjId} 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Courier >>\nendobj`
  );

  let pdf = "%PDF-1.4\n";
  const offsets: number[] = [0];
  for (const obj of objects) {
    offsets.push(pdf.length);
    pdf += `${obj}\n`;
  }

  const xrefOffset = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i <= objects.length; i += 1) {
    pdf += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;

  return new Blob([pdf], { type: "application/pdf" });
}

export async function computeSha256Hex(text: string): Promise<string> {
  if (typeof window !== "undefined" && window.crypto?.subtle) {
    const encoded = new TextEncoder().encode(text);
    const digest = await window.crypto.subtle.digest("SHA-256", encoded);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
  }
  let h = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16).padStart(64, "0");
}

export function triggerBlobDownload(blob: Blob, filename: string): void {
  if (typeof window === "undefined") return;
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
