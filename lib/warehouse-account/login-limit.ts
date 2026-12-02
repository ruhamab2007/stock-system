const windowMs = 60_000;
let resetAt = 0;
let total = 0;
const attempts = new Map<string, number>();

export function acceptLoginAttempt(login: string): boolean {
  const now = Date.now();
  if (now >= resetAt) {
    resetAt = now + windowMs;
    total = 0;
    attempts.clear();
  }

  const key = login.toLowerCase();
  const count = attempts.get(key) ?? 0;
  if (total >= 60 || count >= 8) return false;

  total++;
  attempts.set(key, count + 1);
  return true;
}
