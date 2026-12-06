import "server-only";
import { NextResponse } from "next/server";
import { z } from "zod";
import { service } from "./supabase/server";
export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}
export const json = (data: unknown, status = 200) =>
  NextResponse.json(data, { status, headers: { "Cache-Control": "no-store" } });
export function sameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  const expected = new URL(process.env.NEXT_PUBLIC_SITE_URL || request.url)
    .origin;
  if (origin && origin !== expected)
    throw new HttpError(403, "This request is not allowed.");
}
export async function body(request: Request) {
  const text = await request.text();
  if (text.length > 100000) throw new HttpError(413, "Request is too large.");
  try {
    const parsed: unknown = JSON.parse(text);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed))
      throw new HttpError(400, "Expected a JSON object.");
    return parsed as Record<string, unknown>;
  } catch {
    throw new HttpError(400, "Invalid request body.");
  }
}
export function failure(error: unknown) {
  if (error instanceof HttpError)
    return json({ error: error.message }, error.status);
  if (error instanceof z.ZodError)
    return json(
      {
        error: error.issues[0]?.message || "Please check your details.",
        fields: error.flatten(),
      },
      400,
    );
  console.error(
    "HERBIE request failed:",
    error instanceof Error ? error.message : "Unknown error",
  );
  return json(
    { error: "We could not complete that request. Please try again shortly." },
    500,
  );
}
export async function rateLimit(key: string, limit = 10, seconds = 60) {
  const { data, error } = await service().rpc("check_rate_limit", {
    p_key: key,
    p_limit: limit,
    p_seconds: seconds,
  });
  if (error) throw new HttpError(503, "Please try again shortly.");
  if (!data)
    throw new HttpError(
      429,
      "A few too many requests. Please wait a moment and try again.",
    );
}
