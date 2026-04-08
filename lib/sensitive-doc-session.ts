/**
 * Short-lived browser-session unlock after the owner re-enters their password.
 * Demo: sessionStorage + TTL. Production: step-up token from your auth server.
 */

const vaultKey = (ownerEmail: string) =>
  `medicare_sensitive_vault_until_${ownerEmail.trim().toLowerCase()}`;

const DEFAULT_TTL_MS = 5 * 60 * 1000;

export function isSensitiveVaultUnlocked(ownerEmail: string): boolean {
  if (typeof window === "undefined") return false;
  const raw = sessionStorage.getItem(vaultKey(ownerEmail));
  if (!raw) return false;
  const until = Number.parseInt(raw, 10);
  if (Number.isNaN(until) || Date.now() >= until) {
    sessionStorage.removeItem(vaultKey(ownerEmail));
    return false;
  }
  return true;
}

export function unlockSensitiveVault(
  ownerEmail: string,
  ttlMs: number = DEFAULT_TTL_MS
): void {
  sessionStorage.setItem(
    vaultKey(ownerEmail),
    String(Date.now() + ttlMs)
  );
}

export function lockSensitiveVault(ownerEmail: string): void {
  sessionStorage.removeItem(vaultKey(ownerEmail));
}
