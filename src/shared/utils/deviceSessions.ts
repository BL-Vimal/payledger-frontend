import type { UserDeviceSession } from "../../features/wallet/types/wallet.types";

const STORAGE_BROWSER_ID_KEY = "payledger-browser-device-id";
const STORAGE_USER_DEVICES_PREFIX = "payledger-user-devices";

function getOrCreateBrowserId(): string {
  if (typeof window === "undefined") {
    return "DEV-SSR";
  }
  const existing = localStorage.getItem(STORAGE_BROWSER_ID_KEY);
  if (existing) {
    return existing;
  }
  const created = `DEV-${Math.floor(100000 + Math.random() * 900000)}`;
  localStorage.setItem(STORAGE_BROWSER_ID_KEY, created);
  return created;
}

export function detectBrowserDeviceLabel(): string {
  if (typeof navigator === "undefined") {
    return "Web browser";
  }
  const ua = navigator.userAgent;
  const browser = ua.includes("Edg/")
    ? "Edge"
    : ua.includes("OPR/") || ua.includes("Opera")
      ? "Opera"
      : ua.includes("Chrome/") && !ua.includes("Edg/")
        ? "Chrome"
        : ua.includes("Firefox/")
          ? "Firefox"
          : ua.includes("Safari/") && !ua.includes("Chrome/")
            ? "Safari"
            : "Browser";

  const os = ua.includes("Windows")
    ? "Windows"
    : ua.includes("Mac OS X") && !ua.includes("iPhone") && !ua.includes("iPad")
      ? "macOS"
      : ua.includes("Android")
        ? "Android"
        : ua.includes("iPhone") || ua.includes("iPad")
          ? "iOS"
          : ua.includes("Linux")
            ? "Linux"
            : "Desktop";

  return `${browser} on ${os}`;
}

export function getCurrentDeviceSessionKey(): string {
  return `${getOrCreateBrowserId()}::${detectBrowserDeviceLabel()}`;
}

function getUserDevicesStorageKey(userId: string): string {
  return `${STORAGE_USER_DEVICES_PREFIX}:${userId}`;
}

function readUserDeviceList(userId: string): UserDeviceSession[] {
  if (typeof window === "undefined") {
    return [];
  }
  const raw = localStorage.getItem(getUserDevicesStorageKey(userId));
  if (!raw) {
    return [];
  }
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as UserDeviceSession[]) : [];
  } catch {
    return [];
  }
}

function saveUserDeviceList(userId: string, devices: UserDeviceSession[]): void {
  if (typeof window !== "undefined") {
    localStorage.setItem(
      getUserDevicesStorageKey(userId),
      JSON.stringify(devices)
    );
  }
}

/**
 * Records or updates the active browser/OS device session whenever a user signs in
 * or accesses their Profile & Devices page.
 */
export function recordUserDeviceLogin(userId: string): UserDeviceSession[] {
  if (!userId) {
    return [];
  }
  const currentId = getCurrentDeviceSessionKey();
  const deviceName = detectBrowserDeviceLabel();
  const nowIso = new Date().toISOString();

  const existing = readUserDeviceList(userId);
  const match = existing.find((d) => d.id === currentId);
  const updatedEntry: UserDeviceSession = {
    id: currentId,
    deviceName,
    lastUsedAt: nowIso,
    signedInAt: match?.signedInAt ?? nowIso,
  };

  const nextList = [
    updatedEntry,
    ...existing.filter((d) => d.id !== currentId),
  ];
  saveUserDeviceList(userId, nextList);
  return nextList;
}

export function getUserDeviceSessions(userId: string): {
  currentDeviceId: string;
  devices: UserDeviceSession[];
} {
  const currentDeviceId = getCurrentDeviceSessionKey();
  const devices = recordUserDeviceLogin(userId);
  return { currentDeviceId, devices };
}

export function revokeUserDeviceSession(
  userId: string,
  deviceId: string
): { revokedCurrent: boolean; devices: UserDeviceSession[] } {
  const currentDeviceId = getCurrentDeviceSessionKey();
  const existing = readUserDeviceList(userId);
  const nextList = existing.filter((d) => d.id !== deviceId);
  saveUserDeviceList(userId, nextList);
  return {
    revokedCurrent: deviceId === currentDeviceId,
    devices: nextList,
  };
}

export function formatDeviceLastUsed(
  isoDate: string,
  isCurrent: boolean
): string {
  if (isCurrent) {
    return "now";
  }
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) {
    return isoDate;
  }
  const diffMins = Math.max(1, Math.floor((Date.now() - date.getTime()) / 60_000));
  if (diffMins < 60) {
    return `${diffMins}m ago`;
  }
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) {
    return `${diffHours}h ago`;
  }
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays <= 7) {
    return `${diffDays}d ago`;
  }
  return date.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}
