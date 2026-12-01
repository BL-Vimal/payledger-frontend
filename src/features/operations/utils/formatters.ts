const MON = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

export const ENGINE_NOW = new Date();

export function nn(arr: Array<number | null | undefined>): number[] {
  return arr.filter((x): x is number => x != null && !Number.isNaN(x));
}

export function mean(arr: Array<number | null | undefined>): number | null {
  const valid = nn(arr);
  return valid.length ? valid.reduce((x, y) => x + y, 0) / valid.length : null;
}

export function sum(arr: number[]): number {
  return arr.reduce((x, y) => x + y, 0);
}

export function pctOf(n: number, d: number): number {
  return d ? Math.round((n / d) * 100) : 0;
}

export function atDate(minutesAgo: number): Date {
  return new Date(ENGINE_NOW.getTime() - minutesAgo * 60000);
}

export function dayLab(daysAgo: number): string {
  const x = atDate(daysAgo * 1440);
  return `${x.getDate()} ${MON[x.getMonth()]}`;
}

export function when(minutesAgo: number): string {
  const x = atDate(minutesAgo);
  return `${x.getDate()} ${MON[x.getMonth()]}, ${String(x.getHours()).padStart(2, "0")}:${String(x.getMinutes()).padStart(2, "0")}`;
}

export function ago(minutesAgo: number): string {
  const m = Math.round(minutesAgo);
  if (m < 1) return "just now";
  if (m < 60) return `${m}m ago`;
  if (m < 1440) return `${Math.floor(m / 60)}h ago`;
  return `${Math.floor(m / 1440)}d ago`;
}

export function inr(paise: number): string {
  return (
    (paise < 0 ? "−" : "") +
    "₹" +
    (Math.abs(paise) / 100).toLocaleString("en-IN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })
  );
}

export function inr0(paise: number): string {
  return "₹" + Math.round(paise / 100).toLocaleString("en-IN");
}

export function mask(mobile: string): string {
  return `${mobile.slice(0, 2)}•••••${mobile.slice(-3)}`;
}

export function rupeesToPaise(val: string): number {
  return Math.round(parseFloat(val) * 100);
}

export function tok(name: string): string {
  if (typeof window === "undefined") return "";
  return getComputedStyle(document.documentElement)
    .getPropertyValue(name)
    .trim();
}
