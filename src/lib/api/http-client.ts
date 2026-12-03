import type { ApiEnvelope } from "@/types";

export class ApiError extends Error {
  status: number;
  code?: string;
  constructor(status: number, message: string, code?: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
  }
}

const BASE = process.env.NEXT_PUBLIC_API_BASE_URL ?? "/api/v1";

/** Native-fetch wrapper. Unwraps the `{success,data,error}` envelope and throws ApiError on
 *  failure so TanStack Query handles error states uniformly. Used by the REST adapter. */
export async function request<T>(
  path: string,
  init?: RequestInit & { query?: Record<string, string | number | undefined> },
): Promise<T> {
  const url = new URL(`${BASE}${path}`, typeof window === "undefined" ? "http://localhost" : window.location.origin);
  if (init?.query) {
    for (const [k, v] of Object.entries(init.query)) {
      if (v != null && v !== "") url.searchParams.set(k, String(v));
    }
  }

  let res: Response;
  try {
    res = await fetch(url.toString().replace("http://localhost", ""), {
      ...init,
      headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) },
      credentials: "include",
    });
  } catch {
    throw new ApiError(0, "Network error — please check your connection.");
  }

  let body: ApiEnvelope<T> | null = null;
  try {
    body = (await res.json()) as ApiEnvelope<T>;
  } catch {
    /* non-JSON response */
  }

  if (!res.ok || !body?.success) {
    throw new ApiError(res.status, body?.error ?? `Request failed (${res.status}).`, body?.code);
  }
  return body.data as T;
}
