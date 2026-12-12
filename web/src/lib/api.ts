import { connection } from "next/server";
import { supabase } from "./supabase";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export async function api<T>(path: string, init: RequestInit & { auth?: boolean } = {}): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.auth !== false) {
    const { data } = await supabase.auth.getSession();
    if (data.session) headers.set("Authorization", `Bearer ${data.session.access_token}`);
  }
  if (init.body && !(init.body instanceof FormData)) headers.set("Content-Type", "application/json");

  let res: Response;
  try {
    res = await fetch(`${API_URL}/api${path}`, { ...init, headers });
  } catch {
    // Network error: the API isn't running, the URL is wrong, or CORS blocked it.
    console.error(`[api] Could not reach ${API_URL}. Is the API running (cd api && npm run dev)? Is ${window.location.origin} in CORS_ORIGINS?`);
    throw new ApiError(0, "Can't reach the server right now. Please check your connection and try again in a moment.");
  }
  if (res.status === 204) return undefined as T;
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status >= 500) console.error(`[api] ${path} failed with ${res.status}:`, body.error);
    throw new ApiError(res.status, res.status >= 500 ? "Something went wrong on our side. Please try again." : body.error ?? "Request failed");
  }
  return body as T;
}

// Server components: public data only, fetched at request time.
// connection() tells Next.js this is per-request data so it isn't prerendered.
export async function publicApi<T>(path: string): Promise<T | null> {
  await connection();
  try {
    const res = await fetch(`${API_URL}/api${path}`, { cache: "no-store" });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}
