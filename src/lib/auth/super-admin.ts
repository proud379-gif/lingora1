export const DEFAULT_SUPER_ADMIN_EMAILS = [
  "cookieploy78@gmail.com",
  "admin@lingora.app",
] as const;

export function getSuperAdminEmails(): string[] {
  const rawEnv =
    process.env.NEXT_PUBLIC_SUPER_ADMIN_EMAILS ||
    process.env.LINGORA_SUPER_ADMIN_EMAILS ||
    "";

  const envList = rawEnv
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);

  return Array.from(new Set([...DEFAULT_SUPER_ADMIN_EMAILS, ...envList]));
}

export function isSuperAdminEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  const normalized = email.trim().toLowerCase();
  if (!normalized) return false;
  return getSuperAdminEmails().includes(normalized);
}
