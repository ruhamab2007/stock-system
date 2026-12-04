type StaffIdentity = {
  staffId: string;
  displayName: string;
  departmentId: string;
};

const requestTimeoutMs = 5_000;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function identityConfiguration(): { endpoint: string; secret: string } {
  const endpoint = process.env.RONALDO_IDENTITY_API_URL;
  const secret = process.env.RONALDO_IDENTITY_API_SECRET;
  if (!endpoint || !secret || secret.length < 32) {
    throw new Error("Identity service configuration is incomplete.");
  }

  let url: URL;
  try {
    url = new URL(endpoint);
  } catch {
    throw new Error("Identity service configuration is invalid.");
  }

  const isLoopback =
    url.hostname === "localhost" ||
    url.hostname === "127.0.0.1" ||
    url.hostname === "[::1]";
  const isIsolatedEnvironment =
    process.env.NODE_ENV === "development" || process.env.NODE_ENV === "test";
  const permitsHttp =
    isIsolatedEnvironment && isLoopback && url.protocol === "http:";
  if (
    url.username ||
    url.password ||
    (url.protocol !== "https:" && !permitsHttp)
  ) {
    throw new Error("Identity service configuration is invalid.");
  }

  return { endpoint: url.toString(), secret };
}

function parseIdentity(value: unknown): StaffIdentity {
  if (!isRecord(value) || !isRecord(value.identity)) {
    throw new Error("Identity service returned an invalid response.");
  }

  const provider = value.provider;
  const allowsFake =
    process.env.NODE_ENV === "development" || process.env.NODE_ENV === "test";
  if (provider !== "central" && !(provider === "fake" && allowsFake)) {
    throw new Error("Identity service returned an invalid response.");
  }

  const { staffId, displayName, departmentId } = value.identity;
  if (
    typeof staffId !== "string" ||
    !/^\d{1,15}$/.test(staffId) ||
    Number(staffId) === 0 ||
    typeof displayName !== "string" ||
    !displayName.trim() ||
    typeof departmentId !== "string" ||
    !departmentId.trim()
  ) {
    throw new Error("Identity service returned an invalid response.");
  }

  return {
    staffId: staffId.trim(),
    displayName: displayName.trim(),
    departmentId: departmentId.trim(),
  };
}

export async function authenticateStaff(
  username: string,
  password: string,
  fetchImpl: typeof fetch = fetch,
): Promise<StaffIdentity | null> {
  const { endpoint, secret } = identityConfiguration();
  const response = await fetchImpl(endpoint, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${secret}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ username, password }),
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(requestTimeoutMs),
  });

  if (response.status === 401) return null;
  if (!response.ok) {
    throw new Error("Identity service is unavailable.");
  }

  let body: unknown;
  try {
    body = await response.json();
  } catch {
    throw new Error("Identity service returned an invalid response.");
  }

  return parseIdentity(body);
}
