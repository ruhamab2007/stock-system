import "server-only";

export class StockApiError extends Error {
  constructor(readonly code: string) {
    super("Stock service request failed");
  }
}

export async function stockRequest<Result>(operation: string, args: unknown[]): Promise<Result> {
  const url = process.env.STOCK_API_BASE_URL;
  const secret = process.env.STOCK_API_SECRET;
  if (!url || !secret) throw new Error("Stock service configuration is required");

  while (args.length && args.at(-1) === undefined) args.pop();
  const response = await fetch(`${url.replace(/\/+$/, "")}/operations/${operation}`, {
    method: "POST",
    cache: "no-store",
    redirect: "error",
    headers: {
      authorization: `Bearer ${secret}`,
      "content-type": "application/json",
    },
    body: JSON.stringify(args),
  });
  if (!response.ok) {
    const error = await response.json().catch(() => null) as { error?: string } | null;
    throw new StockApiError(error?.error ?? "STOCK_SERVICE_ERROR");
  }
  const body = await response.json() as { result: Result };
  return body.result;
}
