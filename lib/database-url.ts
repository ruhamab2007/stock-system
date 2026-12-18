/**
 * Effective connection URL of one database (same convention as ronaldo-service).
 *
 * `<PREFIX>_DATABASE_URL` is a full mysql:// URL, or only the host. The parts
 * `<PREFIX>_DATABASE_{PORT,USERNAME,PASSWORD,DATABASE}` override the URL's own
 * parts, so a password never needs URL-encoding in the env file.
 * Returns undefined when `<PREFIX>_DATABASE_URL` is unset.
 */
export function resolveDatabaseUrl(
  env: Record<string, string | undefined>,
  prefix: string,
): string | undefined {
  const raw = env[`${prefix}_DATABASE_URL`]?.trim();
  if (!raw) return undefined;

  const part = (name: string) => env[`${prefix}_DATABASE_${name}`]?.trim();
  const port = part("PORT");
  const user = part("USERNAME");
  const password = env[`${prefix}_DATABASE_PASSWORD`];
  const database = part("DATABASE");
  if (!port && !user && password === undefined && !database) return raw;

  let url: URL;
  try {
    url = new URL(/^mysql:\/\//i.test(raw) ? raw : `mysql://${raw}`);
  } catch {
    throw new Error(`${prefix}_DATABASE_URL is invalid`);
  }
  if (port) url.port = port;
  if (user) url.username = encodeURIComponent(user);
  if (password !== undefined) url.password = encodeURIComponent(password);
  if (database) url.pathname = `/${encodeURIComponent(database)}`;
  return url.toString();
}
