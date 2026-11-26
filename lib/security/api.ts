import { NextResponse, type NextRequest } from "next/server";
import type { z } from "zod";
import { applyCorsHeaders, evaluateApiCors } from "@/lib/security/cors";
import {
  PUBLIC_ERROR_MESSAGES,
  createSafeErrorResponse,
} from "@/lib/security/logger";
import {
  createRateLimitHeaders,
  getClientIp,
  rateLimit,
} from "@/lib/security/rate-limit";
import { validateOutput } from "@/lib/security/validation";

export function jsonValidatedResponse<T>(
  schema: z.ZodType<T>,
  data: unknown,
  options?: {
    status?: number;
    headers?: HeadersInit;
    allowedOrigin?: string | null;
  }
): NextResponse {
  const safePayload = validateOutput(schema, data);
  const response = NextResponse.json(safePayload, {
    status: options?.status ?? 200,
    headers: options?.headers,
  });

  if (options?.allowedOrigin !== undefined) {
    applyCorsHeaders(response, options.allowedOrigin);
  }

  return response;
}

export async function withApiSecurity<T>(
  request: NextRequest,
  options: {
    context: string;
    outputSchema: z.ZodType<T>;
    rateLimitKey?: string;
    rateLimitMax?: number;
    rateLimitWindowMs?: number;
  },
  handler: () => Promise<{ data: unknown; status?: number }>
): Promise<NextResponse> {
  const cors = evaluateApiCors(request);
  if (!cors.allowed) {
    return cors.response;
  }

  if (cors.isPreflight) {
    const preflightResponse = new NextResponse(null, { status: 204 });
    return applyCorsHeaders(preflightResponse, cors.allowedOrigin);
  }

  const limitResult = await rateLimit({
    key: options.rateLimitKey ?? "api",
    identifier: getClientIp(request.headers),
    limit: options.rateLimitMax ?? 60,
    windowMs: options.rateLimitWindowMs ?? 60_000,
  });

  const rateHeaders = createRateLimitHeaders(limitResult);

  if (!limitResult.success) {
    const limitedResponse = NextResponse.json(
      { error: PUBLIC_ERROR_MESSAGES.RATE_LIMITED },
      { status: 429, headers: rateHeaders }
    );
    return applyCorsHeaders(limitedResponse, cors.allowedOrigin);
  }

  try {
    const result = await handler();
    return jsonValidatedResponse(options.outputSchema, result.data, {
      status: result.status ?? 200,
      headers: rateHeaders,
      allowedOrigin: cors.allowedOrigin,
    });
  } catch (error) {
    const errorResponse = createSafeErrorResponse(options.context, error, {
      status: 500,
      headers: rateHeaders,
    });
    return applyCorsHeaders(errorResponse, cors.allowedOrigin);
  }
}
