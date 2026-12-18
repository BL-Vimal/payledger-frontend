import { useEffect, useRef } from "react";
import {
  BarController,
  BarElement,
  CategoryScale,
  Chart,
  Legend,
  LinearScale,
  Tooltip,
} from "chart.js";
import { useTheme } from "../../../app/providers/ThemeContext";
import { dayLab, tok } from "../utils/formatters";
import type { OpsTxnRow } from "./opsTxnColumns";

Chart.register(
  BarController,
  BarElement,
  CategoryScale,
  LinearScale,
  Tooltip,
  Legend
);

const DAYS = Array.from({ length: 14 }, (_, i) => 13 - i);

function applyChartDefaults() {
  Chart.defaults.font.family = tok("--f-ui");
  Chart.defaults.font.size = 12;
  Chart.defaults.color = tok("--ink-2");
  Chart.defaults.borderColor = tok("--line");
  Chart.defaults.plugins.tooltip.backgroundColor = tok("--th");
  Chart.defaults.plugins.tooltip.titleColor = tok("--th-ink");
  Chart.defaults.plugins.tooltip.bodyColor = tok("--th-ink");
  Chart.defaults.plugins.tooltip.padding = 10;
  Chart.defaults.plugins.tooltip.cornerRadius = 6;
}

export function TransactionsByDayChart({
  version,
  transactions,
}: {
  version: number;
  transactions: OpsTxnRow[];
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const { theme } = useTheme();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    applyChartDefaults();

    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const types = ["Top-up", "P2P", "Merchant", "Refund"] as const;
    const vars = ["--c1", "--c2", "--c3", "--c4"] as const;

    const chartInstance = new Chart(canvas, {
      type: "bar",
      data: {
        labels: DAYS.map(dayLab),
        datasets: types.map((ty, i) => ({
          label: ty,
          backgroundColor: tok(vars[i]),
          maxBarThickness: 28,
          data: DAYS.map(
            (d) =>
              transactions.filter(
                (t) => t.type === ty && Math.floor(t.at / 1440) === d
              ).length
          ),
        })),
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: { duration: reduced ? 0 : 350 },
        plugins: {
          legend: {
            display: true,
            position: "bottom",
            labels: {
              usePointStyle: true,
              boxWidth: 8,
              boxHeight: 8,
              padding: 14,
            },
          },
        },
        scales: {
          x: {
            stacked: true,
            grid: { display: false },
            border: { color: tok("--line-2") },
            ticks: { autoSkip: true, maxRotation: 0 },
          },
          y: {
            beginAtZero: true,
            stacked: true,
            grid: { color: tok("--line") },
            border: { display: false },
          },
        },
      },
    });

    return () => {
      chartInstance.destroy();
    };
  }, [theme, version, transactions]);

  return (
    <div className="ops-chart">
      <canvas ref={canvasRef} role="img" aria-label="Transactions by day chart" />
    </div>
  );
}

export function FailuresByReasonChart({
  version,
  transactions,
}: {
  version: number;
  transactions: OpsTxnRow[];
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const { theme } = useTheme();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    applyChartDefaults();

    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const counts = new Map<string, number>();
    for (const t of transactions) {
      if (t.status === "Failed" && t.reason) {
        counts.set(t.reason, (counts.get(t.reason) ?? 0) + 1);
      }
    }
    const reasons = Array.from(counts.entries())
      .map(([k, n]) => ({ k, n }))
      .sort((a, b) => b.n - a.n);

    const chartInstance = new Chart(canvas, {
      type: "bar",
      data: {
        labels: reasons.map((x) => x.k),
        datasets: [
          {
            data: reasons.map((x) => x.n),
            backgroundColor: tok("--bad"),
            borderRadius: 3,
            maxBarThickness: 22,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        indexAxis: "y",
        animation: { duration: reduced ? 0 : 350 },
        plugins: {
          legend: { display: false },
        },
        scales: {
          x: {
            beginAtZero: true,
            grid: { color: tok("--line") },
            border: { display: false },
          },
          y: {
            grid: { display: false },
            border: { color: tok("--line-2") },
            ticks: { autoSkip: true, maxRotation: 0 },
          },
        },
      },
    });

    return () => {
      chartInstance.destroy();
    };
  }, [theme, version, transactions]);

  return (
    <div className="ops-chart">
      <canvas ref={canvasRef} role="img" aria-label="Failures by reason chart" />
    </div>
  );
}
