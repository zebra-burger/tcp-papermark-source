/**
 * Login allowlist.
 *
 * Sign-in is restricted to the comma-separated emails in the
 * ALLOWED_LOGIN_EMAILS env var. If the var is empty/unset, all emails are
 * allowed — this is intentional so a misconfiguration never locks everyone out.
 *
 * Adding emails is a runtime change: edit .env.production and restart the app
 * container (no rebuild needed).
 */
export function isAllowedLoginEmail(email: string | null | undefined): boolean {
  if (!email) return false;

  const raw = process.env.ALLOWED_LOGIN_EMAILS;
  if (!raw || raw.trim().length === 0) return true; // no allowlist configured

  const allowed = raw
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);

  if (allowed.length === 0) return true;

  return allowed.includes(email.trim().toLowerCase());
}
